package com.rjmsgrecover.notification

import android.app.Notification
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

data class ParsedMessage(
    val sender: String?,
    val text: String?,
    val timestamp: Long,
    val fromUser: Boolean,
    val dataUri: Uri?,
    val dataMime: String?
)

data class ParsedNotification(
    val packageName: String,
    val appName: String,
    val postTime: Long,
    val title: String?,
    val conversationTitle: String?,
    val isGroup: Boolean,
    val usedMessagingStyle: Boolean,
    val largeIcon: Bitmap?,
    val picture: Bitmap?,
    val messages: List<ParsedMessage>
)

class NotificationParser(private val context: Context) {

    private val mediaRoot: File
        get() = File(context.filesDir, "saved_media").apply { if (!exists()) mkdirs() }

    fun parse(sbn: StatusBarNotification): ParsedNotification? {
        val n = sbn.notification ?: return null
        val extras = n.extras ?: return null

        // Ongoing calls, uploads, backups, alarms: not messages.
        if ((n.flags and Notification.FLAG_ONGOING_EVENT) != 0) return null
        if ((n.flags and Notification.FLAG_FOREGROUND_SERVICE) != 0) return null
        when (n.category) {
            Notification.CATEGORY_CALL,
            Notification.CATEGORY_PROGRESS,
            Notification.CATEGORY_SERVICE,
            Notification.CATEGORY_TRANSPORT,
            Notification.CATEGORY_SYSTEM,
            Notification.CATEGORY_ALARM,
            "missed_call" -> return null
        }

        val pkg = sbn.packageName
        val appName = getAppName(pkg)
        val title = MediaKinds.cleanTitle(extras.getCharSequence(Notification.EXTRA_TITLE)?.toString())
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()
        val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
        val conversationTitle =
            MediaKinds.cleanTitle(extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)?.toString())

        val style = try {
            NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n)
        } catch (e: Exception) {
            null
        }

        // Skip pure app-level group summaries ("WhatsApp: 3 messages from 2 chats"),
        // while keeping single chat notifications that mistakenly carry FLAG_GROUP_SUMMARY.
        if ((n.flags and Notification.FLAG_GROUP_SUMMARY) != 0 && style == null) {
            val summaryBody = bigText ?: text
            if (title == null || title.equals(appName, ignoreCase = true) || MediaKinds.isNoise(summaryBody)) {
                return null
            }
        }

        val messages = mutableListOf<ParsedMessage>()
        var usedMessagingStyle = false
        var isGroup = extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION, false)

        if (style != null && style.messages.isNotEmpty()) {
            usedMessagingStyle = true
            if (style.isGroupConversation) isGroup = true
            val userName = style.user.name?.toString()
            for (msg in style.messages) {
                val person = msg.person
                val personName = person?.name?.toString()
                val isExplicitYou = userName != null && personName == userName &&
                    (person?.key == null || person.key == style.user.key)
                val fromUser = isExplicitYou || (person == null && style.messages.size > 1)
                val msgText = msg.text?.toString()
                if (msgText.isNullOrBlank() && msg.dataUri == null) continue
                messages.add(
                    ParsedMessage(
                        sender = if (fromUser) "You" else personName,
                        text = msgText,
                        timestamp = msg.timestamp,
                        fromUser = fromUser,
                        dataUri = msg.dataUri,
                        dataMime = msg.dataMimeType
                    )
                )
            }
        }

        if (messages.isEmpty()) {
            val body = bigText ?: text
            if (!body.isNullOrBlank() && !MediaKinds.isNoise(body)) {
                messages.add(
                    ParsedMessage(
                        sender = title,
                        text = body,
                        timestamp = sbn.postTime,
                        fromUser = false,
                        dataUri = null,
                        dataMime = null
                    )
                )
            } else {
                // InboxStyle fallback (e.g. "2 new messages" with individual lines in EXTRA_TEXT_LINES)
                val lines = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
                if (lines != null && lines.isNotEmpty()) {
                    for (rawLine in lines) {
                        val line = rawLine?.toString()?.trim()?.ifBlank { null } ?: continue
                        val colon = line.indexOf(": ")
                        if (colon in 1..40 && title != null && title.equals(appName, ignoreCase = true)) {
                            messages.add(
                                ParsedMessage(
                                    sender = line.substring(0, colon).trim(),
                                    text = line.substring(colon + 2).trim(),
                                    timestamp = sbn.postTime,
                                    fromUser = false,
                                    dataUri = null,
                                    dataMime = null
                                )
                            )
                        } else {
                            messages.add(
                                ParsedMessage(
                                    sender = title,
                                    text = line,
                                    timestamp = sbn.postTime,
                                    fromUser = false,
                                    dataUri = null,
                                    dataMime = null
                                )
                            )
                        }
                    }
                } else if (!body.isNullOrBlank()) {
                    messages.add(
                        ParsedMessage(
                            sender = title,
                            text = body,
                            timestamp = sbn.postTime,
                            fromUser = false,
                            dataUri = null,
                            dataMime = null
                        )
                    )
                }
            }
        }

        val picture = extractPicture(extras, n)
        if (messages.isEmpty() && picture != null) {
            messages.add(ParsedMessage(title, text, sbn.postTime, false, null, null))
        }
        if (messages.isEmpty()) return null

        return ParsedNotification(
            packageName = pkg,
            appName = getAppName(pkg),
            postTime = sbn.postTime,
            title = title,
            conversationTitle = conversationTitle,
            isGroup = isGroup || (conversationTitle != null && conversationTitle != title),
            usedMessagingStyle = usedMessagingStyle,
            largeIcon = bitmapFrom(extras.get(Notification.EXTRA_LARGE_ICON)) ?: bitmapFrom(n.getLargeIcon()),
            picture = picture,
            messages = messages
        )
    }

    // ------------------------------------------------------------ bitmaps & files

    @Suppress("DEPRECATION")
    private fun extractPicture(extras: Bundle, notification: Notification): Bitmap? {
        var bmp = bitmapFrom(extras.get(Notification.EXTRA_PICTURE))
        if (bmp == null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            bmp = bitmapFrom(extras.get(Notification.EXTRA_PICTURE_ICON))
        }
        if (bmp == null) {
            bmp = bitmapFrom(extras.get("android.largeIcon.big"))
        }
        if (bmp == null) {
            bmp = try {
                val wearable = extras.getBundle("android.wearable.EXTENSIONS")
                bitmapFrom(wearable?.get("background"))
            } catch (e: Exception) {
                null
            }
        }
        return bmp
    }

    private fun toSoftwareBitmap(bmp: Bitmap): Bitmap {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && bmp.config == Bitmap.Config.HARDWARE) {
            bmp.copy(Bitmap.Config.ARGB_8888, false)?.let { return it }
            val w = if (bmp.width > 0) bmp.width else 128
            val h = if (bmp.height > 0) bmp.height else 128
            val soft = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            Canvas(soft).drawBitmap(bmp, 0f, 0f, null)
            return soft
        }
        return bmp
    }

    private fun bitmapFrom(obj: Any?): Bitmap? {
        return try {
            val raw = when (obj) {
                null -> null
                is Bitmap -> obj
                is Icon -> drawableToBitmap(obj.loadDrawable(context))
                is BitmapDrawable -> obj.bitmap
                else -> null
            }
            raw?.let { toSoftwareBitmap(it) }
        } catch (e: Exception) {
            null
        }
    }

    private fun drawableToBitmap(d: Drawable?): Bitmap? {
        if (d == null) return null
        if (d is BitmapDrawable && d.bitmap != null) return toSoftwareBitmap(d.bitmap)
        val w = if (d.intrinsicWidth > 0) d.intrinsicWidth else 128
        val h = if (d.intrinsicHeight > 0) d.intrinsicHeight else 128
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)
        d.setBounds(0, 0, w, h)
        d.draw(canvas)
        return bmp
    }

    /** Saves a big picture attached to a notification (Instagram/Telegram previews). */
    fun saveBitmap(bitmap: Bitmap): File? {
        return try {
            val soft = toSoftwareBitmap(bitmap)
            val dir = File(mediaRoot, "images").apply { if (!exists()) mkdirs() }
            val file = File(dir, "notif_${System.currentTimeMillis()}_${(1000..9999).random()}.jpg")
            FileOutputStream(file).use { soft.compress(Bitmap.CompressFormat.JPEG, 92, it) }
            if (file.length() > 0) file else null
        } catch (e: Exception) {
            null
        }
    }

    /**
     * Saves the contact / group picture once per day per chat. This is only the avatar,
     * never treated as a message photo.
     */
    fun saveAvatar(bitmap: Bitmap, pkg: String, chatKey: String): String? {
        return try {
            val soft = toSoftwareBitmap(bitmap)
            val dir = File(mediaRoot, "avatars").apply { if (!exists()) mkdirs() }
            val file = File(dir, "${sha1("$pkg|$chatKey")}.png")
            val dayMs = 24L * 60 * 60 * 1000
            if (!file.exists() || System.currentTimeMillis() - file.lastModified() > dayMs) {
                FileOutputStream(file).use { soft.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
            if (file.exists() && file.length() > 0) file.absolutePath else null
        } catch (e: Exception) {
            null
        }
    }

    /** Copies an inline MessagingStyle attachment (content:// uri) into private storage. */
    fun copyUriToFile(uri: Uri, mimeType: String?): File? {
        return try {
            val folder = when (MediaKinds.categoryForName("x", mimeType)) {
                "image" -> "images"
                "video" -> "videos"
                "audio" -> "audio"
                else -> "documents"
            }
            val dir = File(mediaRoot, folder).apply { if (!exists()) mkdirs() }
            val ext = MediaKinds.extensionForMime(mimeType)
            val file = File(dir, "inline_${System.currentTimeMillis()}_${(1000..9999).random()}.$ext")
            val input = context.contentResolver.openInputStream(uri) ?: return null
            input.use { inp -> FileOutputStream(file).use { out -> inp.copyTo(out) } }
            if (file.length() > 0) file else {
                file.delete()
                null
            }
        } catch (e: Exception) {
            // Many apps do not grant read access to listeners; the media watcher covers those.
            null
        }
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

    private fun sha1(s: String): String {
        val bytes = MessageDigest.getInstance("SHA-1").digest(s.toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
