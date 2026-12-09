package com.rjmsgrecover.notification

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.media.MediaScannerConnection
import android.media.ThumbnailUtils
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.util.Size
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileOutputStream

class RJNotificationModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val EVENT_STORE_CHANGED = "onCaptureStoreChanged"
        private const val DRAIN_LIMIT = 300
        private const val DOWNLOAD_FOLDER = "RJ MsgRecover"
    }

    private val store = CaptureStore.get(reactContext)

    init {
        CaptureStore.changeListener = {
            try {
                if (reactContext.hasActiveReactInstance()) {
                    reactContext
                        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                        ?.emit(EVENT_STORE_CHANGED, null)
                }
            } catch (e: Exception) {
                // JS not ready; data stays in the store and is drained on next app start.
            }
        }
    }

    override fun getName(): String = "RJNotificationModule"

    override fun canOverrideExistingModule(): Boolean = true

    @ReactMethod
    fun addListener(eventName: String) {
        // Required by NativeEventEmitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required by NativeEventEmitter
    }

    // ------------------------------------------------------------ capture data

    @ReactMethod
    fun drainPendingEvents(promise: Promise) {
        try {
            val array = Arguments.createArray()
            for (e in store.getUnimportedEvents(DRAIN_LIMIT)) {
                array.pushMap(Arguments.createMap().apply {
                    putString("eventId", e.id)
                    putString("sourcePackage", e.sourcePackage)
                    putString("sourceAppName", e.sourceAppName)
                    putString("senderName", e.senderName)
                    putString("conversationTitle", e.conversationTitle)
                    putString("messageText", e.messageText)
                    putString("messageType", e.messageType)
                    putDouble("receivedAt", e.receivedAt.toDouble())
                    putDouble("capturedAt", e.capturedAt.toDouble())
                    putString("deletionStatus", if (e.deletedNotice) "deletion_notice" else "active")
                    putBoolean("isGroupConversation", e.isGroup)
                    putString("captureCompleteness", e.completeness)
                    putString("mediaHint", e.mediaHint)
                    putString("attachmentName", e.docName)
                    putString("attachmentUri", e.attachmentPath?.let { fileUri(it) })
                    putString("attachmentMimeType", e.attachmentMime)
                    putDouble("attachmentSize", e.attachmentSize.toDouble())
                    putString("senderAvatarUri", e.avatarPath?.let { fileUri(it) })
                    putString("deletedTargetId", e.deletedTargetId)
                    putString("linkedMediaId", e.linkedMediaId)
                })
            }
            promise.resolve(array)
        } catch (e: Exception) {
            promise.reject("DRAIN_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun ackEvents(ids: ReadableArray, promise: Promise) {
        try {
            store.markEventsImported(toStringList(ids))
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ACK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun drainCapturedMedia(promise: Promise) {
        try {
            val array = Arguments.createArray()
            for (m in store.getUnimportedMedia(DRAIN_LIMIT)) {
                array.pushMap(Arguments.createMap().apply {
                    putString("mediaId", m.id)
                    putString("fileUri", fileUri(m.storedPath))
                    putString("thumbnailUri", m.thumbPath?.let { fileUri(it) })
                    putString("originalName", m.originalName)
                    putString("mimeType", m.mimeType)
                    putString("category", m.category)
                    putDouble("fileSize", m.fileSize.toDouble())
                    putString("sourcePackage", m.sourcePackage)
                    putString("sourceAppName", m.sourceAppName)
                    putDouble("capturedAt", m.capturedAt.toDouble())
                    putString("linkedEventId", m.linkedEventId)
                    putString("senderName", m.senderName)
                    putString("conversationTitle", m.conversationTitle)
                })
            }
            promise.resolve(array)
        } catch (e: Exception) {
            promise.reject("DRAIN_MEDIA_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun ackMedia(ids: ReadableArray, promise: Promise) {
        try {
            store.markMediaImported(toStringList(ids))
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ACK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun scanMediaNow(promise: Promise) {
        MediaWatcher.get(reactContext).requestScan(0)
        promise.resolve(true)
    }

    @ReactMethod
    fun getCaptureHealth(promise: Promise) {
        try {
            val (events, media) = store.countPending()
            promise.resolve(Arguments.createMap().apply {
                putBoolean("notificationAccess", isNotificationAccessGranted())
                putBoolean("listenerConnected", MsgRecoverNotificationListener.isConnected)
                putBoolean("storageAccess", MediaWatcher.hasStorageAccess(reactContext))
                putBoolean("batteryUnrestricted", isIgnoringBattery())
                putInt("pendingEvents", events)
                putInt("pendingMedia", media)
            })
        } catch (e: Exception) {
            promise.reject("HEALTH_ERROR", e.message, e)
        }
    }

    // ------------------------------------------------------------ permissions

    private fun isNotificationAccessGranted(): Boolean {
        val flat = Settings.Secure.getString(reactContext.contentResolver, "enabled_notification_listeners")
        return !flat.isNullOrEmpty() && flat.contains(reactContext.packageName)
    }

    private fun isIgnoringBattery(): Boolean {
        val pm = reactContext.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return true
        return pm.isIgnoringBatteryOptimizations(reactContext.packageName)
    }

    @ReactMethod
    fun isPermissionGranted(promise: Promise) {
        try {
            promise.resolve(isNotificationAccessGranted())
        } catch (e: Exception) {
            promise.reject("PERMISSION_CHECK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun isListenerConnected(promise: Promise) {
        promise.resolve(MsgRecoverNotificationListener.isConnected)
    }

    /** Some phones (MIUI, ColorOS...) silently unbind listeners; ask Android to bind again. */
    @ReactMethod
    fun ensureListenerBound(promise: Promise) {
        try {
            if (isNotificationAccessGranted() && !MsgRecoverNotificationListener.isConnected) {
                NotificationListenerService.requestRebind(
                    ComponentName(reactContext, MsgRecoverNotificationListener::class.java)
                )
            }
            if (MediaWatcher.hasMediaReadAccess(reactContext)) MediaWatcher.get(reactContext).start()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun openPermissionSettings(promise: Promise) {
        startSettings(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS), promise)
    }

    @ReactMethod
    fun hasStorageAccess(promise: Promise) {
        promise.resolve(MediaWatcher.hasStorageAccess(reactContext))
    }

    @ReactMethod
    fun openStorageAccessSettings(promise: Promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val specific = Intent(
                Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                Uri.parse("package:${reactContext.packageName}")
            )
            try {
                specific.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(specific)
                promise.resolve(true)
            } catch (e: Exception) {
                startSettings(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION), promise)
            }
        } else {
            // Android 10 and below use the runtime READ_EXTERNAL_STORAGE permission (asked from JS).
            openAppDetails(promise)
        }
    }

    @ReactMethod
    fun isBatteryOptimizationIgnored(promise: Promise) {
        promise.resolve(isIgnoringBattery())
    }

    @ReactMethod
    fun openBatteryOptimizationSettings(promise: Promise) {
        val intent = Intent(
            Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
            Uri.parse("package:${reactContext.packageName}")
        )
        try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            startSettings(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), promise)
        }
    }

    @ReactMethod
    fun openAppDetails(promise: Promise) {
        startSettings(
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${reactContext.packageName}")),
            promise
        )
    }

    private fun startSettings(intent: Intent, promise: Promise) {
        try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SETTINGS_INTENT_ERROR", e.message, e)
        }
    }

    // ------------------------------------------------------------ supported apps

    @ReactMethod
    fun getSupportedPackages(promise: Promise) {
        val array = Arguments.createArray()
        MsgRecoverNotificationListener.getSupportedPackages(reactContext).sorted().forEach { array.pushString(it) }
        promise.resolve(array)
    }

    @ReactMethod
    fun setSupportedPackages(packages: ReadableArray, promise: Promise) {
        try {
            MsgRecoverNotificationListener.setSupportedPackages(reactContext, toStringList(packages).toSet())
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SET_PACKAGES_ERROR", e.message, e)
        }
    }

    // ------------------------------------------------------------ files

    @ReactMethod
    fun openFile(path: String, mimeType: String?, promise: Promise) {
        try {
            val file = toFile(path)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "File not found")
                return
            }
            val uri = providerUri(file)
            val mime = mimeType?.ifBlank { null } ?: MediaKinds.mimeFor(file.name, MediaKinds.categoryForName(file.name, null))
            val view = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, mime)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            val chooser = Intent.createChooser(view, "Open with").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            reactContext.startActivity(chooser)
            promise.resolve(true)
        } catch (e: ActivityNotFoundException) {
            promise.reject("NO_APP", "No app on this phone can open this file type")
        } catch (e: Exception) {
            promise.reject("OPEN_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun shareFile(path: String, mimeType: String?, promise: Promise) {
        try {
            val file = toFile(path)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "File not found")
                return
            }
            val uri = providerUri(file)
            val mime = mimeType?.ifBlank { null } ?: MediaKinds.mimeFor(file.name, MediaKinds.categoryForName(file.name, null))
            val send = Intent(Intent.ACTION_SEND).apply {
                type = mime
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            val chooser = Intent.createChooser(send, "Share").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            reactContext.startActivity(chooser)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SHARE_ERROR", e.message, e)
        }
    }

    /**
     * Copies a preserved file to public storage: photos to Pictures/RJ MsgRecover (visible in
     * Gallery), videos to Movies/RJ MsgRecover, everything else to Download/RJ MsgRecover.
     * Resolves with a human readable location.
     */
    @ReactMethod
    fun saveToDownloads(path: String, displayName: String?, mimeType: String?, promise: Promise) {
        try {
            val file = toFile(path)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "File not found")
                return
            }
            val name = displayName?.ifBlank { null } ?: file.name
            val category = MediaKinds.categoryForName(name, mimeType)
            val mime = mimeType?.ifBlank { null } ?: MediaKinds.mimeFor(name, category)
            promise.resolve(copyToPublic(file, name, mime, category))
        } catch (e: Exception) {
            promise.reject("SAVE_ERROR", e.message, e)
        }
    }

    private fun copyToPublic(file: File, name: String, mime: String, category: String): String {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val (collection, baseDir) = when (category) {
                "image" -> MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_PICTURES
                "video" -> MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_MOVIES
                else -> MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_DOWNLOADS
            }
            val relative = "$baseDir/$DOWNLOAD_FOLDER"
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, mime)
                put(MediaStore.MediaColumns.RELATIVE_PATH, relative)
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val resolver = reactContext.contentResolver
            val uri = resolver.insert(collection, values) ?: throw IllegalStateException("Could not create file in $relative")
            try {
                resolver.openOutputStream(uri)?.use { out -> file.inputStream().use { it.copyTo(out) } }
                    ?: throw IllegalStateException("Could not write file")
                values.clear()
                values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
            } catch (e: Exception) {
                resolver.delete(uri, null, null)
                throw e
            }
            return "$relative/$name"
        } else {
            @Suppress("DEPRECATION")
            val baseDir = when (category) {
                "image" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
                "video" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES)
                else -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            }
            val dir = File(baseDir, DOWNLOAD_FOLDER).apply { if (!exists()) mkdirs() }
            var target = File(dir, name)
            if (target.exists()) target = File(dir, "${System.currentTimeMillis()}_$name")
            file.inputStream().use { input -> FileOutputStream(target).use { input.copyTo(it) } }
            MediaScannerConnection.scanFile(reactContext, arrayOf(target.absolutePath), arrayOf(mime), null)
            return target.absolutePath
        }
    }

    @ReactMethod
    fun playVideoInApp(path: String, title: String?, promise: Promise) {
        try {
            val file = toFile(path)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "Video file not found")
                return
            }
            val intent = Intent(reactContext, MediaPlayerActivity::class.java).apply {
                putExtra(MediaPlayerActivity.EXTRA_PATH, path)
                putExtra(MediaPlayerActivity.EXTRA_TITLE, title ?: file.name)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("PLAY_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openExternalApp(packageName: String, deepLinkUrl: String?, promise: Promise) {
        try {
            if (!deepLinkUrl.isNullOrBlank()) {
                try {
                    val uriIntent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLinkUrl)).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    reactContext.startActivity(uriIntent)
                    promise.resolve(true)
                    return
                } catch (_: Exception) {
                    // Fall back to package launch below
                }
            }
            val launch = reactContext.packageManager.getLaunchIntentForPackage(packageName)
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(launch)
                promise.resolve(true)
            } else {
                promise.reject("APP_NOT_FOUND", "App not installed")
            }
        } catch (e: Exception) {
            promise.reject("OPEN_APP_ERROR", e.message, e)
        }
    }

    // ------------------------------------------------------------ WhatsApp status

    private fun statusThumbUri(video: File): String? {
        return try {
            val dir = File(File(reactContext.filesDir, "saved_media"), "status_thumbs").apply { if (!exists()) mkdirs() }
            val out = File(dir, "${video.name}_${video.length()}.jpg")
            if (!out.exists()) {
                val bmp: Bitmap? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ThumbnailUtils.createVideoThumbnail(video, Size(360, 360), null)
                } else {
                    @Suppress("DEPRECATION")
                    ThumbnailUtils.createVideoThumbnail(video.absolutePath, MediaStore.Images.Thumbnails.MINI_KIND)
                }
                if (bmp != null) {
                    FileOutputStream(out).use { bmp.compress(Bitmap.CompressFormat.JPEG, 75, it) }
                }
            }
            if (out.exists() && out.length() > 0) fileUri(out.absolutePath) else null
        } catch (_: Exception) {
            null
        }
    }

    @ReactMethod
    fun getWhatsAppStatuses(promise: Promise) {
        try {
            @Suppress("DEPRECATION")
            val ext = Environment.getExternalStorageDirectory()
            val statusDirs = listOf(
                File(ext, "Android/media/com.whatsapp/WhatsApp/Media/.Statuses"),
                File(ext, "WhatsApp/Media/.Statuses"),
                File(ext, "Android/media/com.whatsapp.w4b/WhatsApp Business/Media/.Statuses"),
                File(ext, "WhatsApp Business/Media/.Statuses")
            )
            val result = Arguments.createArray()
            for (dir in statusDirs) {
                if (!dir.isDirectory) continue
                val files = dir.listFiles { f ->
                    f.isFile && MediaKinds.extensionOf(f.name) in setOf("jpg", "jpeg", "png", "webp", "mp4", "3gp")
                } ?: continue
                files.sortedByDescending { it.lastModified() }.forEach { file ->
                    val isVideo = MediaKinds.categoryForName(file.name, null) == "video"
                    result.pushMap(Arguments.createMap().apply {
                        putString("id", file.absolutePath)
                        putString("uri", fileUri(file.absolutePath))
                        putString("thumbnailUri", if (isVideo) statusThumbUri(file) else null)
                        putString("fileName", file.name)
                        putString("type", if (isVideo) "video" else "image")
                        putDouble("timestamp", file.lastModified().toDouble())
                        putDouble("size", file.length().toDouble())
                    })
                }
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("STATUS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun saveStatusToGallery(filePath: String, promise: Promise) {
        try {
            val file = toFile(filePath)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "Status file no longer exists")
                return
            }
            val category = MediaKinds.categoryForName(file.name, null)
            promise.resolve(copyToPublic(file, file.name, MediaKinds.mimeFor(file.name, category), category))
        } catch (e: Exception) {
            promise.reject("SAVE_ERROR", e.message, e)
        }
    }

    // ------------------------------------------------------------ helpers

    private fun toFile(path: String): File {
        val clean = if (path.startsWith("file://")) Uri.parse(path).path ?: path.removePrefix("file://") else path
        return File(clean)
    }

    private fun fileUri(path: String): String = Uri.fromFile(File(path)).toString()

    private fun providerUri(file: File): Uri =
        FileProvider.getUriForFile(reactContext, "${reactContext.packageName}.rjfileprovider", file)

    private fun toStringList(arr: ReadableArray): List<String> {
        val list = ArrayList<String>(arr.size())
        for (i in 0 until arr.size()) arr.getString(i)?.let { list.add(it) }
        return list
    }
}
