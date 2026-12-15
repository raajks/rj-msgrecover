package com.rjmsgrecover.notification

import android.webkit.MimeTypeMap
import java.io.File

/**
 * Text and file classification helpers shared by the parser, the media watcher and the store.
 *
 * Categories: image, video, audio, voice, document.
 * A "media hint" is what a notification text says was sent (e.g. "📷 Photo" -> image).
 */
object MediaKinds {

    private val IMAGE_EXT = setOf("jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "bmp")
    private val VIDEO_EXT = setOf("mp4", "3gp", "mkv", "webm", "mov", "avi", "m4v")
    private val AUDIO_EXT = setOf("mp3", "aac", "m4a", "ogg", "wav", "opus", "flac", "amr")
    private val TEMP_EXT = setOf("tmp", "part", "crdownload", "pending", "download", "temp")

    fun extensionOf(name: String): String = name.substringAfterLast('.', "").lowercase()

    fun isTempFile(name: String): Boolean = extensionOf(name) in TEMP_EXT

    fun categoryForFile(file: File): String {
        val folder = file.parentFile?.let { (it.parentFile?.name ?: "") + "/" + it.name }?.lowercase() ?: ""
        val ext = extensionOf(file.name)
        return when {
            folder.contains("voice notes") || folder.contains("voice") -> "voice"
            folder.contains("animated gifs") -> "video"
            folder.contains("documents") || folder.contains("telegram documents") -> "document"
            folder.contains("images") -> if (ext in VIDEO_EXT) "video" else "image"
            folder.contains("video") -> "video"
            folder.contains("audio") -> "audio"
            else -> categoryForName(file.name, null)
        }
    }

    fun categoryForName(name: String, mime: String?): String {
        val m = mime?.lowercase() ?: ""
        val ext = extensionOf(name)
        return when {
            m.startsWith("image/") || ext in IMAGE_EXT -> "image"
            m.startsWith("video/") || ext in VIDEO_EXT -> "video"
            m.startsWith("audio/") || ext in AUDIO_EXT -> "audio"
            else -> "document"
        }
    }

    fun mimeFor(name: String, category: String): String {
        val ext = extensionOf(name)
        val fromMap = if (ext.isNotEmpty()) MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) else null
        if (!fromMap.isNullOrBlank()) return fromMap
        return when {
            ext == "opus" -> "audio/ogg"
            category == "image" -> "image/jpeg"
            category == "video" -> "video/mp4"
            category == "audio" || category == "voice" -> "audio/mpeg"
            else -> "application/octet-stream"
        }
    }

    fun extensionForMime(mime: String?): String {
        if (mime.isNullOrBlank()) return "bin"
        val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime)
        if (!ext.isNullOrBlank()) return ext
        return when {
            mime.startsWith("image/") -> "jpg"
            mime.startsWith("video/") -> "mp4"
            mime.startsWith("audio/") -> "m4a"
            mime.contains("pdf") -> "pdf"
            else -> "bin"
        }
    }

    fun hintMatchesCategory(hint: String?, category: String): Boolean = when (hint) {
        null -> false
        "image" -> category == "image"
        "video" -> category == "video"
        "reel" -> category == "video" || category == "image"
        "snap" -> category == "image" || category == "video"
        "voice" -> category == "voice" || category == "audio"
        "audio" -> category == "audio" || category == "voice"
        "document" -> category == "document"
        // generic "sent an attachment"
        "attachment" -> true
        else -> false
    }

    fun sameDocName(a: String, b: String): Boolean {
        fun norm(s: String) = s.trim().lowercase().replace(Regex("\\s+"), " ")
        val na = norm(a)
        val nb = norm(b)
        return na == nb || nb.endsWith(na) || na.endsWith(nb) ||
            norm(a.substringBeforeLast('.')) == norm(b.substringBeforeLast('.'))
    }

    // ------------------------------------------------------------ notification text

    private val DOC_NAME_REGEX = Regex("([^\\s/\\\\]+\\.[A-Za-z0-9]{1,6})")

    private val EXACT_IMAGE = setOf("photo", "image", "picture", "फ़ोटो", "फोटो", "तस्वीर", "sticker")
    private val EXACT_VIDEO = setOf("video", "gif", "वीडियो")
    private val EXACT_VOICE = setOf("voice message", "voice note", "वॉइस मैसेज", "ध्वनि संदेश")
    private val EXACT_AUDIO = setOf("audio", "ऑडियो")
    private val EXACT_DOC = setOf("document", "file", "दस्तावेज़", "डॉक्यूमेंट")

    /** Returns (hint, documentName) for a notification line, or (null, null) for plain text. */
    fun detectMediaHint(text: String?): Pair<String?, String?> {
        if (text.isNullOrBlank()) return null to null
        val t = text.trim()
        val lower = t.lowercase()
        // strip a trailing duration or count, e.g. "Voice message (0:12)"
        val bare = lower.replace(Regex("\\s*\\(\\d+:\\d+\\)$"), "").trim()

        when {
            t.startsWith("📷") || t.startsWith("🖼") -> return "image" to null
            t.startsWith("🎥") || t.startsWith("📹") || t.startsWith("👾") -> return "video" to null
            t.startsWith("🎤") || t.startsWith("🎙") -> return "voice" to null
            t.startsWith("🎵") || t.startsWith("🎧") || t.startsWith("🎶") -> return "audio" to null
            t.startsWith("📄") || t.startsWith("📃") || t.startsWith("📎") || t.startsWith("📑") -> {
                val name = DOC_NAME_REGEX.find(t)?.value
                return "document" to name
            }
        }

        if (bare in EXACT_IMAGE) return "image" to null
        if (bare in EXACT_VIDEO) return "video" to null
        if (bare in EXACT_VOICE) return "voice" to null
        if (bare in EXACT_AUDIO) return "audio" to null
        if (bare in EXACT_DOC) return "document" to null

        // Multi-item WhatsApp style: "2 photos", "3 videos"
        if (Regex("^\\d+\\s+photos?$").matches(bare)) return "image" to null
        if (Regex("^\\d+\\s+videos?$").matches(bare)) return "video" to null

        // Instagram reel / post / story URLs or share messages
        if (lower.contains("instagram.com/reel") || lower.contains("instagram.com/reels")) return "reel" to null
        if (Regex("\\b(sent|shared)\\b.*\\breel\\b").containsMatchIn(lower)) return "reel" to null
        if (Regex("\\b(sent|shared)\\b.*\\b(post|story|clip)\\b").containsMatchIn(lower)) return "reel" to null
        if (lower.contains("mentioned you in") && lower.contains("story")) return "reel" to null
        if (lower.contains("replied to your story")) return "reel" to null

        // Snapchat snaps
        if (Regex("\\b(sent|new)\\b.*\\bsnap\\b").containsMatchIn(lower) || bare == "snap") return "snap" to null

        // Instagram / Messenger / Snapchat / WhatsApp generic style: "sent you a photo", "shared a photo"
        val sent = Regex("(sent|shared) (you )?(a |an )?(new )?(photo|picture|image|snap|video|voice message|voice clip|audio|file|document|attachment|reel|post|story|gif)")
            .find(lower)
        if (sent != null) {
            return when (sent.groupValues[5]) {
                "photo", "picture", "image" -> "image"
                "snap" -> "snap"
                "reel", "post", "story" -> "reel"
                "video", "gif" -> "video"
                "voice message", "voice clip" -> "voice"
                "audio" -> "audio"
                "file", "document" -> "document"
                else -> "attachment"
            } to null
        }
        return null to null
    }

    private val DELETED_REGEX = Regex(
        "(this message was deleted|message was deleted|message deleted|this message was removed|" +
            "msg was deleted|deleted this message|deleted a message|unsent a message|removed a message|" +
            "यह (मैसेज|संदेश).*(डिलीट|हटा)|मैसेज डिलीट कर दिया गया)",
        RegexOption.IGNORE_CASE
    )

    fun isDeletedNotice(text: String?): Boolean = !text.isNullOrBlank() && DELETED_REGEX.containsMatchIn(text)

    private val NOISE_REGEXES = listOf(
        Regex("^\\d+ new messages?$", RegexOption.IGNORE_CASE),
        Regex("^\\d+ messages? from \\d+ chats?$", RegexOption.IGNORE_CASE),
        Regex("^\\d+ (unread|new) (messages?|chats?)", RegexOption.IGNORE_CASE),
        Regex("checking for new messages", RegexOption.IGNORE_CASE),
        Regex("whatsapp web is currently active", RegexOption.IGNORE_CASE),
        Regex("backup in progress|preparing backup|restoring media", RegexOption.IGNORE_CASE),
        Regex("\\bis typing\\b|^typing(\\.\\.\\.|…)?$", RegexOption.IGNORE_CASE),
        Regex("^(incoming|ongoing|missed) (voice|video) call", RegexOption.IGNORE_CASE),
        Regex("^(calling|ringing)(\\.\\.\\.|…)?$", RegexOption.IGNORE_CASE),
        Regex("^waiting for this message", RegexOption.IGNORE_CASE)
    )

    fun isNoise(text: String?): Boolean {
        if (text.isNullOrBlank()) return false
        val t = text.trim()
        return NOISE_REGEXES.any { it.containsMatchIn(t) }
    }

    /** "Rahul (3 messages)" -> "Rahul" ; "Family: 2 new messages" -> "Family" */
    fun cleanTitle(title: String?): String? {
        if (title.isNullOrBlank()) return null
        var t = title.trim()
        t = t.replace(Regex("\\s*\\(\\d+\\s+[^)]*\\)$"), "")
        t = t.replace(Regex("\\s*[:\\-]\\s*\\d+\\s+new messages?$", RegexOption.IGNORE_CASE), "")
        return t.trim().ifBlank { null }
    }
}
