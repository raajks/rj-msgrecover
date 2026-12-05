package com.rjmsgrecover.notification

import android.content.Context
import android.service.notification.StatusBarNotification
import android.util.Log
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Turns posted notifications into stored message events.
 * All work runs on one background thread so the app's main thread never blocks.
 */
class CaptureProcessor private constructor(private val context: Context) {

    companion object {
        private const val TAG = "RJCaptureProcessor"
        private const val NO_TIMESTAMP_DEDUP_WINDOW_MS = 10L * 60 * 1000

        @Volatile
        private var instance: CaptureProcessor? = null

        fun get(context: Context): CaptureProcessor =
            instance ?: synchronized(this) {
                instance ?: CaptureProcessor(context.applicationContext).also { instance = it }
            }
    }

    private val executor = Executors.newSingleThreadExecutor { r -> Thread(r, "rj-capture").apply { isDaemon = true } }
    private val parser = NotificationParser(context)
    private val store = CaptureStore.get(context)

    fun submit(sbn: StatusBarNotification) {
        executor.execute {
            try {
                process(sbn)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to process notification from ${sbn.packageName}: ${e.message}")
            }
        }
    }

    private fun process(sbn: StatusBarNotification) {
        val parsed = parser.parse(sbn) ?: return
        val now = System.currentTimeMillis()
        val pkg = parsed.packageName
        val chatName = parsed.conversationTitle ?: parsed.title ?: parsed.appName
        val avatarPath = parsed.largeIcon?.let { parser.saveAvatar(it, pkg, chatName) }

        var inserted = 0
        var sawMediaHint = false
        val lastIndex = parsed.messages.lastIndex

        for ((index, m) in parsed.messages.withIndex()) {
            val text = m.text?.trim()?.ifBlank { null }
            val hasPicture = index == lastIndex && parsed.picture != null
            if (text == null && m.dataUri == null && !hasPicture) continue
            if (m.dataUri == null && MediaKinds.isNoise(text)) continue

            val sender = when {
                m.fromUser -> "You"
                !m.sender.isNullOrBlank() -> m.sender
                else -> parsed.title ?: parsed.appName
            }

            val dedupKey = if (parsed.usedMessagingStyle && m.timestamp > 0) {
                "$pkg|$chatName|$sender|${m.timestamp}|${text ?: ""}|${m.dataUri ?: ""}"
            } else null

            if (dedupKey != null) {
                if (store.dedupKeyExists(dedupKey)) continue
            } else if (store.hasRecentDuplicate(pkg, sender, text, now - NO_TIMESTAMP_DEDUP_WINDOW_MS)) {
                continue
            }

            val deletedNotice = MediaKinds.isDeletedNotice(text)
            var (hint, docName) = if (deletedNotice) (null to null) else MediaKinds.detectMediaHint(text)

            // Inline attachment (MessagingStyle image preview) or big picture.
            var attachmentPath: String? = null
            var attachmentMime: String? = null
            var attachmentSize = 0L
            if (m.dataUri != null) {
                parser.copyUriToFile(m.dataUri, m.dataMime)?.let {
                    attachmentPath = it.absolutePath
                    attachmentMime = m.dataMime ?: MediaKinds.mimeFor(it.name, MediaKinds.categoryForName(it.name, null))
                    attachmentSize = it.length()
                }
                if (hint == null) hint = MediaKinds.categoryForName("x", m.dataMime).let { if (it == "document") "attachment" else it }
            }
            if (attachmentPath == null && hasPicture) {
                parser.saveBitmap(parsed.picture!!)?.let {
                    attachmentPath = it.absolutePath
                    attachmentMime = "image/jpeg"
                    attachmentSize = it.length()
                }
                if (hint == null) hint = "image"
            }

            val receivedAt = if (m.timestamp > 0) m.timestamp else parsed.postTime
            val deletedTarget = if (deletedNotice) {
                store.findDeletedTarget(pkg, sender, chatName, m.timestamp, now)
            } else null

            val completeness = when {
                text != null && sender.isNotBlank() -> "full"
                text != null -> "partial_text"
                attachmentPath != null -> "full"
                else -> "title_only"
            }

            val id = UUID.randomUUID().toString()
            val row = CaptureStore.EventRow(
                id = id,
                dedupKey = dedupKey,
                sourcePackage = pkg,
                sourceAppName = parsed.appName,
                senderName = sender,
                conversationTitle = chatName,
                messageText = text,
                messageType = if (hint != null || attachmentPath != null) "media" else "text",
                receivedAt = receivedAt,
                capturedAt = now,
                isGroup = parsed.isGroup,
                completeness = completeness,
                mediaHint = hint,
                docName = docName,
                attachmentPath = attachmentPath,
                attachmentMime = attachmentMime,
                attachmentSize = attachmentSize,
                avatarPath = if (m.fromUser) null else avatarPath,
                deletedNotice = deletedNotice,
                deletedTargetId = deletedTarget,
                linkedMediaId = null
            )

            if (!store.insertEvent(row)) continue
            inserted++

            if (hint != null && !m.fromUser) {
                sawMediaHint = true
                // The real file may already have been saved by the media watcher.
                store.findLinkableMedia(pkg, hint, docName, now)?.let { media -> store.link(media.id, id) }
            }
        }

        if (inserted > 0) {
            Log.d(TAG, "Stored $inserted message(s) from ${parsed.appName}")
            CaptureStore.notifyChanged()
        }
        if (sawMediaHint) {
            // The file usually lands on disk a few seconds after the notification.
            MediaWatcher.get(context).scheduleBurstScans()
        }
    }
}
