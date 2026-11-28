package com.rjmsgrecover.notification

import java.io.Serializable

data class ExtractedMessage(
    val sender: String?,
    val text: String?,
    val timestamp: Long,
    val dataMimeType: String? = null,
    val dataUri: String? = null
) : Serializable

data class RawNotificationData(
    val packageName: String,
    val postTime: Long,
    val notificationId: Int,
    val tag: String?,
    val key: String,
    val title: String?,
    val text: String?,
    val subText: String?,
    val conversationTitle: String?,
    val isGroupConversation: Boolean,
    val isGroupSummary: Boolean,
    val messages: List<ExtractedMessage>
) : Serializable

data class NormalizedNotificationEvent(
    val eventId: String, // UUID for idempotency
    val sourcePackage: String,
    val sourceAppName: String,
    val senderName: String,
    val conversationTitle: String?,
    val messageText: String?,
    val messageType: String, // "text" | "media" | "system"
    val receivedAt: Long,
    val capturedAt: Long,
    val deletionStatus: String, // "active" | "notification_dismissed_by_user" | "notification_cancelled_by_system"
    val isGroupConversation: Boolean,
    val captureCompleteness: String, // "full" | "partial_text" | "title_only"
    val attachmentUri: String? = null,
    val attachmentMimeType: String? = null
) : Serializable
