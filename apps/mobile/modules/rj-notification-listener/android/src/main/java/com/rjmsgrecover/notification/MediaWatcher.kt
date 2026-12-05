package com.rjmsgrecover.notification

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.media.ThumbnailUtils
import android.os.Build
import android.os.Environment
import android.os.FileObserver
import android.os.Handler
import android.os.HandlerThread
import android.provider.MediaStore
import android.util.Log
import android.util.Size
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

/**
 * Copies media that chat apps save on shared storage (WhatsApp, WhatsApp Business, Telegram)
 * into this app's private storage the moment it appears. When the sender later deletes the
 * message "for everyone", the chat app removes its own file, but our copy stays.
 *
 * Requires "All files access" (Android 11+) or storage read permission (Android 10 and below).
 * Files that existed before the first successful scan are recorded as a baseline and not copied.
 */
class MediaWatcher private constructor(private val context: Context) {

    companion object {
        private const val TAG = "RJMediaWatcher"
        private const val PERIODIC_MS = 45_000L
        private const val STILL_WRITING_MS = 2_500L
        private const val KEY_BASELINE = "media_baseline_done"
        private const val KEY_LAST_SCAN = "media_last_scan"

        private val EXCLUDED_DIRS = setOf(
            "sent", "private", "whatsapp stickers", "whatsapp business stickers", "whatsapp profile photos",
            "whatsapp business profile photos", "wallpaper", "whatsapp backup excluded stickers",
            "whatsapp business backup excluded stickers", "bug report attachments", "whatsapp sticker packs",
            "databases", "backups", "telegram stickers"
        )

        @Volatile
        private var instance: MediaWatcher? = null

        fun get(context: Context): MediaWatcher =
            instance ?: synchronized(this) {
                instance ?: MediaWatcher(context.applicationContext).also { instance = it }
            }

        fun hasStorageAccess(context: Context): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Environment.isExternalStorageManager()
            } else {
                context.checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) ==
                    PackageManager.PERMISSION_GRANTED
            }
        }
    }

    private data class Root(val dir: File, val pkg: String, val appName: String)

    private val thread = HandlerThread("rj-media-watcher").apply { start() }
    private val handler = Handler(thread.looper)
    private val store = CaptureStore.get(context)
    private val observers = mutableListOf<FileObserver>()
    private var known: HashSet<String>? = null
    private var started = false
    private var scanCount = 0

    private val periodic = object : Runnable {
        override fun run() {
            scanSafely()
            handler.postDelayed(this, PERIODIC_MS)
        }
    }

    private val scanRunnable = Runnable { scanSafely() }

    fun start() {
        handler.post {
            if (started) return@post
            started = true
            handler.post(periodic)
        }
    }

    fun stop() {
        handler.post {
            started = false
            handler.removeCallbacks(periodic)
            observers.forEach { runCatching { it.stopWatching() } }
            observers.clear()
        }
    }

    /** Scan as soon as possible (coalesced). */
    fun requestScan(delayMs: Long = 0) {
        handler.postDelayed({ scanSafely() }, delayMs)
    }

    /** After a "📷 Photo" style notification: the download finishes some seconds later. */
    fun scheduleBurstScans() {
        for (d in longArrayOf(1_500, 5_000, 12_000, 30_000, 75_000, 180_000)) {
            handler.postDelayed({ scanSafely() }, d)
        }
    }

    private fun roots(): List<Root> {
        @Suppress("DEPRECATION")
        val ext = Environment.getExternalStorageDirectory()
        return listOf(
            Root(File(ext, "Android/media/com.whatsapp/WhatsApp/Media"), "com.whatsapp", "WhatsApp"),
            Root(File(ext, "WhatsApp/Media"), "com.whatsapp", "WhatsApp"),
            Root(File(ext, "Android/media/com.whatsapp.w4b/WhatsApp Business/Media"), "com.whatsapp.w4b", "WhatsApp Business"),
            Root(File(ext, "WhatsApp Business/Media"), "com.whatsapp.w4b", "WhatsApp Business"),
            Root(File(ext, "Android/media/org.telegram.messenger/Telegram"), "org.telegram.messenger", "Telegram"),
            Root(File(ext, "Telegram"), "org.telegram.messenger", "Telegram"),
            Root(File(ext, "Download/Telegram"), "org.telegram.messenger", "Telegram")
        )
    }

    private fun scanSafely() {
        try {
            scan()
        } catch (e: Exception) {
            Log.w(TAG, "scan failed: ${e.message}")
        }
    }

    private fun scan() {
        if (!hasStorageAccess(context)) return
        val knownSet = known ?: store.loadKnownFiles().also { known = it }
        val baselineDone = store.getValue(KEY_BASELINE) == "1"
        val now = System.currentTimeMillis()
        val lastScan = store.getValue(KEY_LAST_SCAN)?.toLongOrNull() ?: 0L
        scanCount++
        val fullScan = !baselineDone || scanCount % 20 == 1
        lastScanForWalk = if (fullScan) 0L else lastScan

        val newKnown = mutableListOf<Pair<String, Long>>()
        var captured = 0
        var stillWriting = false

        for (root in roots()) {
            if (!root.dir.isDirectory) continue
            ensureObserved(root.dir)
            walk(root.dir, 0) { file ->
                val size = file.length()
                if (size <= 0) return@walk
                val key = store.knownKeyFor(file.absolutePath, size)
                if (knownSet.contains(key)) return@walk
                if (!baselineDone) {
                    knownSet.add(key)
                    newKnown.add(file.absolutePath to size)
                    return@walk
                }
                val age = now - file.lastModified()
                if (age in 0 until STILL_WRITING_MS) {
                    stillWriting = true
                    return@walk
                }
                if (capture(file, root, now)) captured++
                knownSet.add(key)
                newKnown.add(file.absolutePath to size)
            }
        }

        store.addKnownFiles(newKnown)
        store.setValue(KEY_LAST_SCAN, now.toString())
        if (!baselineDone) {
            store.setValue(KEY_BASELINE, "1")
            Log.i(TAG, "Media baseline recorded: ${newKnown.size} existing files")
        }
        if (captured > 0) {
            Log.i(TAG, "Preserved $captured new media file(s)")
            CaptureStore.notifyChanged()
        }
        if (stillWriting) requestScan(3_000)
        if (scanCount % 100 == 1) store.prune(now)
    }

    // Folders deeper than the category level are only listed when they changed recently.
    private var lastScanForWalk: Long = 0L

    private fun walk(dir: File, depth: Int, onFile: (File) -> Unit) {
        val children = dir.listFiles() ?: return
        for (f in children) {
            val name = f.name
            if (name.startsWith(".")) continue
            if (f.isDirectory) {
                if (depth >= 3) continue
                if (name.lowercase() in EXCLUDED_DIRS) continue
                val recentlyChanged = f.lastModified() >= lastScanForWalk - 10 * 60_000L
                if (depth == 0 || lastScanForWalk == 0L || recentlyChanged) {
                    if (depth == 0) ensureObserved(f)
                    walk(f, depth + 1, onFile)
                }
            } else if (f.isFile) {
                if (MediaKinds.isTempFile(name)) continue
                if (name.equals("nomedia", true)) continue
                onFile(f)
            }
        }
    }

    private fun capture(src: File, root: Root, now: Long): Boolean {
        return try {
            val category = MediaKinds.categoryForFile(src)
            val folder = when (category) {
                "image" -> "images"
                "video" -> "videos"
                "voice", "audio" -> "audio"
                else -> "documents"
            }
            val destDir = File(File(context.filesDir, "saved_media"), folder).apply { if (!exists()) mkdirs() }
            var dest = File(destDir, src.name)
            if (dest.exists()) dest = File(destDir, "${now}_${src.name}")
            src.inputStream().use { input -> FileOutputStream(dest).use { out -> input.copyTo(out) } }
            if (dest.length() <= 0) {
                dest.delete()
                return false
            }

            val thumb = if (category == "video") makeVideoThumb(dest) else null
            val mime = MediaKinds.mimeFor(src.name, category)
            val id = "media-" + UUID.randomUUID().toString()
            store.insertMedia(
                CaptureStore.MediaRow(
                    id = id,
                    sourcePath = src.absolutePath,
                    storedPath = dest.absolutePath,
                    thumbPath = thumb,
                    originalName = src.name,
                    mimeType = mime,
                    category = category,
                    fileSize = dest.length(),
                    sourcePackage = root.pkg,
                    sourceAppName = root.appName,
                    capturedAt = now,
                    linkedEventId = null
                )
            )
            store.findLinkableEvent(root.pkg, category, src.name, now)?.let { eventId -> store.link(id, eventId) }
            true
        } catch (e: Exception) {
            Log.w(TAG, "Could not copy ${src.name}: ${e.message}")
            false
        }
    }

    private fun makeVideoThumb(video: File): String? {
        return try {
            val bmp: Bitmap? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ThumbnailUtils.createVideoThumbnail(video, Size(480, 480), null)
            } else {
                @Suppress("DEPRECATION")
                ThumbnailUtils.createVideoThumbnail(video.absolutePath, MediaStore.Images.Thumbnails.MINI_KIND)
            }
            if (bmp == null) return null
            val dir = File(File(context.filesDir, "saved_media"), "thumbs").apply { if (!exists()) mkdirs() }
            val out = File(dir, video.nameWithoutExtension + "_" + System.currentTimeMillis() + ".jpg")
            FileOutputStream(out).use { bmp.compress(Bitmap.CompressFormat.JPEG, 80, it) }
            out.absolutePath
        } catch (e: Exception) {
            null
        }
    }

    private val observedPaths = HashSet<String>()

    @Suppress("DEPRECATION")
    private fun ensureObserved(dir: File) {
        if (!started) return
        val path = dir.absolutePath
        if (!observedPaths.add(path)) return
        try {
            val mask = FileObserver.CLOSE_WRITE or FileObserver.MOVED_TO or FileObserver.CREATE
            val observer = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                object : FileObserver(dir, mask) {
                    override fun onEvent(event: Int, p: String?) = onFsEvent()
                }
            } else {
                object : FileObserver(path, mask) {
                    override fun onEvent(event: Int, p: String?) = onFsEvent()
                }
            }
            observer.startWatching()
            observers.add(observer)
        } catch (e: Exception) {
            Log.w(TAG, "Cannot observe $path: ${e.message}")
        }
    }

    private fun onFsEvent() {
        handler.removeCallbacks(scanRunnable)
        handler.postDelayed(scanRunnable, 3_000)
    }
}
