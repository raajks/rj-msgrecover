package com.rjmsgrecover.notification

import android.app.Notification
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat
import java.io.File
import java.io.FileOutputStream

class NotificationParser(private val context: Context) {

    private fun saveBitmap(bitmap: Bitmap, packageName: String): String? {
        return try {
            val mediaDir = File(context.filesDir, "saved_media")
            if (!mediaDir.exists()) mediaDir.mkdirs()
            val file = File(mediaDir, "img_${System.currentTimeMillis()}_${(1000..9999).random()}.jpg")
            val fos = FileOutputStream(file)
            bitmap.compress(Bitmap.CompressFormat.JPEG, 92, fos)
            fos.flush()
            fos.close()
            file.absolutePath
        } catch (e: Exception) {
            null
        }
    }

    private fun copyUriToFile(uri: Uri, mimeType: String?): String? {
        return try {
            val mediaDir = File(context.filesDir, "saved_media")
            if (!mediaDir.exists()) mediaDir.mkdirs()
            val ext = when {
                mimeType?.contains("image") == true -> "jpg"
                mimeType?.contains("video") == true -> "mp4"
                mimeType?.contains("pdf") == true -> "pdf"
                else -> "jpg"
            }
            val file = File(mediaDir, "media_${System.currentTimeMillis()}_${(1000..9999).random()}.$ext")
            context.contentResolver.openInputStream(uri)?.use { input ->
                FileOutputStream(file).use { output ->
                    input.copyTo(output)
                }
            }
            if (file.exists() && file.length() > 0) file.absolutePath else null
        } catch (e: Exception) {
            null
        }
    }

    private fun extractBitmap(obj: Any?): Bitmap? {
        if (obj == null) return null
        if (obj is Bitmap) return obj
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && obj is Icon) {
            return try {
                val drawable = obj.loadDrawable(context)
                if (drawable is BitmapDrawable) {
                    drawable.bitmap
                } else null
            } catch (e: Exception) {
                null
            }
        }
        return null
    }

    private fun findRecentWhatsAppMedia(): String? {
        return try {
            val mediaDirs = listOf(
                "/storage/emulated/0/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Images",
                "/storage/emulated/0/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Video",
                "/storage/emulated/0/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Documents",
                "/storage/emulated/0/Android/media/com.whatsapp.w4b/WhatsApp Business/Media/WhatsApp Business Images",
                "/storage/emulated/0/WhatsApp/Media/WhatsApp Images"
            )
            val now = System.currentTimeMillis()
            for (path in mediaDirs) {
                val dir = File(path)
                if (dir.exists() && dir.isDirectory) {
                    val recentFiles = dir.listFiles { f ->
                        f.isFile && !f.name.startsWith(".") && (now - f.lastModified()) < 120_000 // Last 2 mins
                    }
                    if (!recentFiles.isNullOrEmpty()) {
                        val newest = recentFiles.maxByOrNull { it.lastModified() }
                        if (newest != null && newest.length() > 0) {
                            val mediaDir = File(context.filesDir, "saved_media")
                            if (!mediaDir.exists()) mediaDir.mkdirs()
                            val dest = File(mediaDir, "wa_${System.currentTimeMillis()}_${newest.name}")
                            newest.copyTo(dest, overwrite = true)
                            return dest.absolutePath
                        }
                    }
                }
            }
            null
        } catch (e: Exception) {
            null
        }
    }

    fun parse(sbn: StatusBarNotification): RawNotificationData? {
        val notification = sbn.notification ?: return null
        val extras = notification.extras ?: return null

        val isGroupSummary = (notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0

        // 1. Extract attached image / photo from extras
        var attachedImageUri: String? = null
        var attachedMimeType: String? = null
        try {
            var pictureBitmap: Bitmap? = extractBitmap(extras.get(Notification.EXTRA_PICTURE))
                ?: extractBitmap(extras.getParcelable(Notification.EXTRA_PICTURE))

            if (pictureBitmap == null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                pictureBitmap = extractBitmap(extras.get(Notification.EXTRA_PICTURE_ICON))
            }

            if (pictureBitmap == null) {
                val largeIconBmp = extractBitmap(extras.get(Notification.EXTRA_LARGE_ICON))
                if (largeIconBmp != null && (largeIconBmp.width >= 120 || largeIconBmp.height >= 120)) {
                    pictureBitmap = largeIconBmp
                }
            }

            if (pictureBitmap != null) {
                val savedPath = saveBitmap(pictureBitmap, sbn.packageName)
                if (savedPath != null) {
                    attachedImageUri = "file://$savedPath"
                    attachedMimeType = "image/jpeg"
                }
            }
        } catch (e: Exception) {
            // Safe fallback
        }

        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()
        val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
        val subText = extras.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString()
        val conversationTitle = extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)?.toString()

        val isGroupConversation = extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION, false) ||
                !conversationTitle.isNullOrBlank()

        val combinedText = "${bigText ?: text ?: ""} ${title ?: ""}"
        val looksLikeMedia = combinedText.contains("photo", ignoreCase = true) ||
                combinedText.contains("image", ignoreCase = true) ||
                combinedText.contains("video", ignoreCase = true) ||
                combinedText.contains("document", ignoreCase = true) ||
                combinedText.contains("फोटो") ||
                combinedText.contains("📷") ||
                combinedText.contains("🎥") ||
                combinedText.contains("📄")

        // If notification looks like a photo/media and no bitmap extracted yet, check recent WhatsApp storage
        if (attachedImageUri == null && looksLikeMedia && sbn.packageName.contains("whatsapp")) {
            val diskPath = findRecentWhatsAppMedia()
            if (diskPath != null) {
                attachedImageUri = "file://$diskPath"
                attachedMimeType = if (diskPath.endsWith(".mp4", true)) "video/mp4" else "image/jpeg"
            }
        }

        val extractedMessages = mutableListOf<ExtractedMessage>()

        // 2. Extract modern Android MessagingStyle notifications
        val messagingStyle = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(notification)
        if (messagingStyle != null) {
            val messages = messagingStyle.messages
            for (msg in messages) {
                val person = msg.person?.name?.toString() ?: msg.sender?.toString()
                val msgText = msg.text?.toString()
                val msgTime = msg.timestamp
                var uri = attachedImageUri
                var mimeType = msg.dataMimeType ?: attachedMimeType

                if (msg.dataUri != null) {
                    val saved = copyUriToFile(msg.dataUri!!, msg.dataMimeType)
                    if (saved != null) {
                        uri = "file://$saved"
                        mimeType = msg.dataMimeType ?: "image/jpeg"
                    }
                }

                if (!msgText.isNullOrBlank() || uri != null) {
                    extractedMessages.add(
                        ExtractedMessage(
                            sender = person,
                            text = msgText,
                            timestamp = if (msgTime > 0) msgTime else sbn.postTime,
                            dataMimeType = mimeType,
                            dataUri = uri
                        )
                    )
                }
            }
        }

        // 3. Fallback to basic notification text
        if (extractedMessages.isEmpty()) {
            val resolvedText = bigText ?: text
            if (!resolvedText.isNullOrBlank() || !title.isNullOrBlank() || attachedImageUri != null) {
                extractedMessages.add(
                    ExtractedMessage(
                        sender = title,
                        text = resolvedText,
                        timestamp = sbn.postTime,
                        dataMimeType = attachedMimeType,
                        dataUri = attachedImageUri
                    )
                )
            }
        }

        return RawNotificationData(
            packageName = sbn.packageName,
            postTime = sbn.postTime,
            notificationId = sbn.id,
            tag = sbn.tag,
            key = sbn.key,
            title = title,
            text = bigText ?: text,
            subText = subText,
            conversationTitle = conversationTitle,
            isGroupConversation = isGroupConversation,
            isGroupSummary = isGroupSummary,
            messages = extractedMessages
        )
    }

    fun getAppName(packageName: String): String {
        return try {
            val pm: PackageManager = context.packageManager
            val appInfo = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(appInfo).toString()
        } catch (e: Exception) {
            when (packageName) {
                "com.whatsapp" -> "WhatsApp"
                "com.whatsapp.w4b" -> "WhatsApp Business"
                "org.telegram.messenger" -> "Telegram"
                "com.facebook.orca" -> "Messenger"
                "com.instagram.android" -> "Instagram"
                "com.google.android.apps.messaging" -> "Messages"
                "com.samsung.android.messaging" -> "Samsung Messages"
                "org.thoughtcrime.securesms" -> "Signal"
                "com.snapchat.android" -> "Snapchat"
                "com.truecaller" -> "Truecaller"
                "com.discord" -> "Discord"
                else -> packageName
            }
        }
    }
}
