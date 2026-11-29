package com.rjmsgrecover.notification

import android.app.Notification
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat

class NotificationParser(private val context: Context) {

    fun parse(sbn: StatusBarNotification): RawNotificationData? {
        val notification = sbn.notification ?: return null
        val extras = notification.extras ?: return null

        val isGroupSummary = (notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0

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
                val uri = msg.dataUri?.toString()
                val mimeType = msg.dataMimeType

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
            if (!resolvedText.isNullOrBlank() || !title.isNullOrBlank()) {
                extractedMessages.add(
                    ExtractedMessage(
                        sender = title,
                        text = resolvedText,
                        timestamp = sbn.postTime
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
