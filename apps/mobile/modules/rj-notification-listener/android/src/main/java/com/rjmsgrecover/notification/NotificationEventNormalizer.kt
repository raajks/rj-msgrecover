package com.rjmsgrecover.notification

class NotificationEventNormalizer(
    private val deduplicationManager: DeduplicationManager,
    private val parser: NotificationParser
) {

    fun normalize(raw: RawNotificationData): List<NormalizedNotificationEvent> {
        val appName = parser.getAppName(raw.packageName)
        val now = System.currentTimeMillis()
        val normalizedEvents = mutableListOf<NormalizedNotificationEvent>()

        // 1. Skip pure group summaries that don't have individual message entries
        if (raw.isGroupSummary && raw.messages.isEmpty()) {
            return emptyList()
        }

        for (msg in raw.messages) {
            val sender = msg.sender ?: raw.title ?: "Unknown Sender"
            val text = msg.text

            // Check deduplication
            if (deduplicationManager.isDuplicate(raw.packageName, sender, text, msg.timestamp)) {
                continue
            }

            val completeness = when {
                !text.isNullOrBlank() && !sender.isBlank() -> "full"
                !text.isNullOrBlank() -> "partial_text"
                else -> "title_only"
            }

            val messageType = when {
                msg.dataUri != null || (msg.dataMimeType != null && msg.dataMimeType.startsWith("image/")) -> "media"
                else -> "text"
            }

            normalizedEvents.add(
                NormalizedNotificationEvent(
                    eventId = deduplicationManager.generateEventId(),
                    sourcePackage = raw.packageName,
                    sourceAppName = appName,
                    senderName = sender,
                    conversationTitle = raw.conversationTitle,
                    messageText = text,
                    messageType = messageType,
                    receivedAt = msg.timestamp,
                    capturedAt = now,
                    deletionStatus = "active",
                    isGroupConversation = raw.isGroupConversation,
                    captureCompleteness = completeness,
                    attachmentUri = msg.dataUri,
                    attachmentMimeType = msg.dataMimeType
                )
            )
        }

        return normalizedEvents
    }

    fun normalizeRemoval(
        sbnPackageName: String,
        reason: Int,
        postTime: Long
    ): NormalizedNotificationEvent {
        val appName = parser.getAppName(sbnPackageName)
        val now = System.currentTimeMillis()

        // Explicit distinction: Android removal != sender deletion
        val deletionStatus = when (reason) {
            1, // REASON_CLICK
            2, // REASON_CANCEL (User swipe/dismiss)
            3, // REASON_CANCEL_ALL
            8 -> // REASON_USER_STOPPED
                "notification_dismissed_by_user"
            else ->
                "notification_cancelled_by_system"
        }

        return NormalizedNotificationEvent(
            eventId = deduplicationManager.generateEventId(),
            sourcePackage = sbnPackageName,
            sourceAppName = appName,
            senderName = "System Event",
            conversationTitle = null,
            messageText = "Notification removed from shade (Reason: $reason)",
            messageType = "system",
            receivedAt = postTime,
            capturedAt = now,
            deletionStatus = deletionStatus,
            isGroupConversation = false,
            captureCompleteness = "metadata_only"
        )
    }
}
