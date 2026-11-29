package com.rjmsgrecover.notification

import android.app.Notification
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Icon
import android.os.Build
import android.os.Bundle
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
            bitmap.compress(Bitmap.CompressFormat.JPEG, 90, fos)
            fos.flush()
            fos.close()
            file.absolutePath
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

    fun parse(sbn: StatusBarNotification): RawNotificationData? {
        val notification = sbn.notification ?: return null
        val extras = notification.extras ?: return null

        val isGroupSummary = (notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0

        // Extract attached image / photo from WhatsApp, Telegram, Instagram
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

        val extractedMessages = mutableListOf<ExtractedMessage>()

        // 1. Attempt extracting modern Android MessagingStyle notifications
        val messagingStyle = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(notification)
        if (messagingStyle != null) {
            val messages = messagingStyle.messages
            for (msg in messages) {
                val person = msg.person?.name?.toString() ?: msg.sender?.toString()
                val msgText = msg.text?.toString()
                val msgTime = msg.timestamp
                val uri = msg.dataUri?.toString() ?: attachedImageUri
                val mimeType = msg.dataMimeType ?: attachedMimeType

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

        // 2. Fallback to basic notification text if no MessagingStyle messages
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
