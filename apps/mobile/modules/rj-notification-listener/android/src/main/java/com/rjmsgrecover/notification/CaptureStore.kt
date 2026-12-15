package com.rjmsgrecover.notification

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.util.Log

/**
 * Durable native store for everything the listener captures.
 *
 * The notification listener runs even when the React Native UI is closed (or was never
 * opened since boot). Every captured message and media file is written here first, so
 * nothing is lost if JS is not running. The JS layer later drains rows that are not yet
 * imported, saves them into its own database and acknowledges them.
 */
class CaptureStore private constructor(context: Context) :
    SQLiteOpenHelper(context, DB_NAME, null, DB_VERSION) {

    companion object {
        private const val TAG = "RJCaptureStore"
        private const val DB_NAME = "rj_capture_store.db"
        private const val DB_VERSION = 1

        // Imported rows are kept this long for media linking and deletion lookups.
        private const val RETAIN_IMPORTED_MS = 3L * 24 * 60 * 60 * 1000

        @Volatile
        private var instance: CaptureStore? = null

        fun get(context: Context): CaptureStore =
            instance ?: synchronized(this) {
                instance ?: CaptureStore(context.applicationContext).also { instance = it }
            }

        /** Set by the React Native module; called whenever new rows are ready for import. */
        @Volatile
        var changeListener: (() -> Unit)? = null

        fun notifyChanged() {
            try {
                changeListener?.invoke()
            } catch (e: Exception) {
                Log.w(TAG, "change listener failed: ${e.message}")
            }
        }
    }

    data class EventRow(
        val id: String,
        val dedupKey: String?,
        val sourcePackage: String,
        val sourceAppName: String,
        val senderName: String,
        val conversationTitle: String?,
        val messageText: String?,
        val messageType: String,
        val receivedAt: Long,
        val capturedAt: Long,
        val isGroup: Boolean,
        val completeness: String,
        val mediaHint: String?,
        val docName: String?,
        val attachmentPath: String?,
        val attachmentMime: String?,
        val attachmentSize: Long,
        val avatarPath: String?,
        val deletedNotice: Boolean,
        val deletedTargetId: String?,
        val linkedMediaId: String?
    )

    data class MediaRow(
        val id: String,
        val sourcePath: String,
        val storedPath: String,
        val thumbPath: String?,
        val originalName: String,
        val mimeType: String,
        val category: String,
        val fileSize: Long,
        val sourcePackage: String,
        val sourceAppName: String,
        val capturedAt: Long,
        val linkedEventId: String?,
        // filled by a join when draining
        val senderName: String? = null,
        val conversationTitle: String? = null
    )

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE events (
              id TEXT PRIMARY KEY,
              dedup_key TEXT UNIQUE,
              source_package TEXT NOT NULL,
              source_app_name TEXT NOT NULL,
              sender_name TEXT NOT NULL,
              conversation_title TEXT,
              message_text TEXT,
              message_type TEXT NOT NULL,
              received_at INTEGER NOT NULL,
              captured_at INTEGER NOT NULL,
              is_group INTEGER NOT NULL DEFAULT 0,
              completeness TEXT NOT NULL,
              media_hint TEXT,
              doc_name TEXT,
              attachment_path TEXT,
              attachment_mime TEXT,
              attachment_size INTEGER NOT NULL DEFAULT 0,
              avatar_path TEXT,
              deleted_notice INTEGER NOT NULL DEFAULT 0,
              deleted_target_id TEXT,
              linked_media_id TEXT,
              imported INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX idx_ev_pkg_time ON events(source_package, captured_at)")
        db.execSQL("CREATE INDEX idx_ev_imported ON events(imported)")
        db.execSQL(
            """
            CREATE TABLE media (
              id TEXT PRIMARY KEY,
              source_path TEXT NOT NULL,
              stored_path TEXT NOT NULL,
              thumb_path TEXT,
              original_name TEXT NOT NULL,
              mime_type TEXT NOT NULL,
              category TEXT NOT NULL,
              file_size INTEGER NOT NULL,
              source_package TEXT NOT NULL,
              source_app_name TEXT NOT NULL,
              captured_at INTEGER NOT NULL,
              linked_event_id TEXT,
              imported INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX idx_media_pkg_time ON media(source_package, captured_at)")
        db.execSQL("CREATE INDEX idx_media_imported ON media(imported)")
        db.execSQL("CREATE TABLE known_files (path TEXT PRIMARY KEY, size INTEGER NOT NULL)")
        db.execSQL("CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // Version 1 is the first schema. Future migrations go here.
    }

    // ---------------------------------------------------------------- key/value

    fun getValue(key: String): String? {
        readableDatabase.rawQuery("SELECT v FROM kv WHERE k = ?", arrayOf(key)).use { c ->
            return if (c.moveToFirst()) c.getString(0) else null
        }
    }

    fun setValue(key: String, value: String) {
        val cv = ContentValues().apply {
            put("k", key)
            put("v", value)
        }
        writableDatabase.insertWithOnConflict("kv", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
    }

    // ---------------------------------------------------------------- events

    fun dedupKeyExists(key: String): Boolean {
        readableDatabase.rawQuery("SELECT 1 FROM events WHERE dedup_key = ? LIMIT 1", arrayOf(key)).use {
            return it.moveToFirst()
        }
    }

    /** Duplicate check for notifications that carry no per-message timestamp. */
    fun hasRecentDuplicate(pkg: String, sender: String, text: String?, sinceMs: Long): Boolean {
        val sql = "SELECT 1 FROM events WHERE source_package = ? AND sender_name = ? AND " +
            "IFNULL(message_text, '') = ? AND captured_at >= ? LIMIT 1"
        readableDatabase.rawQuery(sql, arrayOf(pkg, sender, text ?: "", sinceMs.toString())).use {
            return it.moveToFirst()
        }
    }

    /** Returns false if the row already existed (same id or same dedup key). */
    fun insertEvent(e: EventRow): Boolean {
        val cv = ContentValues().apply {
            put("id", e.id)
            if (e.dedupKey != null) put("dedup_key", e.dedupKey) else putNull("dedup_key")
            put("source_package", e.sourcePackage)
            put("source_app_name", e.sourceAppName)
            put("sender_name", e.senderName)
            put("conversation_title", e.conversationTitle)
            put("message_text", e.messageText)
            put("message_type", e.messageType)
            put("received_at", e.receivedAt)
            put("captured_at", e.capturedAt)
            put("is_group", if (e.isGroup) 1 else 0)
            put("completeness", e.completeness)
            put("media_hint", e.mediaHint)
            put("doc_name", e.docName)
            put("attachment_path", e.attachmentPath)
            put("attachment_mime", e.attachmentMime)
            put("attachment_size", e.attachmentSize)
            put("avatar_path", e.avatarPath)
            put("deleted_notice", if (e.deletedNotice) 1 else 0)
            put("deleted_target_id", e.deletedTargetId)
            put("linked_media_id", e.linkedMediaId)
            put("imported", 0)
        }
        val rowId = writableDatabase.insertWithOnConflict("events", null, cv, SQLiteDatabase.CONFLICT_IGNORE)
        return rowId != -1L
    }

    /**
     * Finds the message a "This message was deleted" notice refers to.
     * WhatsApp keeps the original timestamp on the replaced message, so try timestamp matching first.
     */
    fun findDeletedTarget(pkg: String, sender: String, conversation: String?, messageTs: Long, now: Long): String? {
        if (messageTs > 0) {
            val sql = "SELECT id FROM events WHERE source_package = ? AND sender_name = ? AND deleted_notice = 0 " +
                "AND ABS(received_at - ?) <= 5000 ORDER BY ABS(received_at - ?) ASC LIMIT 1"
            readableDatabase.rawQuery(sql, arrayOf(pkg, sender, messageTs.toString(), messageTs.toString())).use {
                if (it.moveToFirst()) return it.getString(0)
            }
            if (!conversation.isNullOrBlank()) {
                val convSql = "SELECT id FROM events WHERE source_package = ? AND IFNULL(conversation_title, '') = ? " +
                    "AND deleted_notice = 0 AND ABS(received_at - ?) <= 5000 ORDER BY ABS(received_at - ?) ASC LIMIT 1"
                readableDatabase.rawQuery(convSql, arrayOf(pkg, conversation, messageTs.toString(), messageTs.toString())).use {
                    if (it.moveToFirst()) return it.getString(0)
                }
            }
        }
        val since = now - 24L * 60 * 60 * 1000
        val sql = "SELECT id FROM events WHERE source_package = ? AND sender_name = ? AND deleted_notice = 0 " +
            "AND IFNULL(conversation_title, '') = ? AND captured_at >= ? ORDER BY received_at DESC, captured_at DESC LIMIT 1"
        readableDatabase.rawQuery(sql, arrayOf(pkg, sender, conversation ?: "", since.toString())).use {
            if (it.moveToFirst()) return it.getString(0)
        }
        val fallbackSql = "SELECT id FROM events WHERE source_package = ? AND deleted_notice = 0 " +
            "AND (sender_name = ? OR IFNULL(conversation_title, '') = ?) AND captured_at >= ? " +
            "ORDER BY received_at DESC, captured_at DESC LIMIT 1"
        readableDatabase.rawQuery(fallbackSql, arrayOf(pkg, sender, conversation ?: sender, since.toString())).use {
            return if (it.moveToFirst()) it.getString(0) else null
        }
    }

    fun getUnimportedEvents(limit: Int): List<EventRow> {
        val list = mutableListOf<EventRow>()
        val sql = "SELECT * FROM events WHERE imported = 0 ORDER BY received_at ASC, deleted_notice ASC, captured_at ASC LIMIT $limit"
        readableDatabase.rawQuery(sql, null).use { c ->
            while (c.moveToNext()) {
                list.add(
                    EventRow(
                        id = c.getString(c.getColumnIndexOrThrow("id")),
                        dedupKey = c.getString(c.getColumnIndexOrThrow("dedup_key")),
                        sourcePackage = c.getString(c.getColumnIndexOrThrow("source_package")),
                        sourceAppName = c.getString(c.getColumnIndexOrThrow("source_app_name")),
                        senderName = c.getString(c.getColumnIndexOrThrow("sender_name")),
                        conversationTitle = c.getString(c.getColumnIndexOrThrow("conversation_title")),
                        messageText = c.getString(c.getColumnIndexOrThrow("message_text")),
                        messageType = c.getString(c.getColumnIndexOrThrow("message_type")),
                        receivedAt = c.getLong(c.getColumnIndexOrThrow("received_at")),
                        capturedAt = c.getLong(c.getColumnIndexOrThrow("captured_at")),
                        isGroup = c.getInt(c.getColumnIndexOrThrow("is_group")) == 1,
                        completeness = c.getString(c.getColumnIndexOrThrow("completeness")),
                        mediaHint = c.getString(c.getColumnIndexOrThrow("media_hint")),
                        docName = c.getString(c.getColumnIndexOrThrow("doc_name")),
                        attachmentPath = c.getString(c.getColumnIndexOrThrow("attachment_path")),
                        attachmentMime = c.getString(c.getColumnIndexOrThrow("attachment_mime")),
                        attachmentSize = c.getLong(c.getColumnIndexOrThrow("attachment_size")),
                        avatarPath = c.getString(c.getColumnIndexOrThrow("avatar_path")),
                        deletedNotice = c.getInt(c.getColumnIndexOrThrow("deleted_notice")) == 1,
                        deletedTargetId = c.getString(c.getColumnIndexOrThrow("deleted_target_id")),
                        linkedMediaId = c.getString(c.getColumnIndexOrThrow("linked_media_id"))
                    )
                )
            }
        }
        return list
    }

    fun markEventsImported(ids: List<String>) = markImported("events", ids)

    // ---------------------------------------------------------------- media

    fun insertMedia(m: MediaRow) {
        val cv = ContentValues().apply {
            put("id", m.id)
            put("source_path", m.sourcePath)
            put("stored_path", m.storedPath)
            put("thumb_path", m.thumbPath)
            put("original_name", m.originalName)
            put("mime_type", m.mimeType)
            put("category", m.category)
            put("file_size", m.fileSize)
            put("source_package", m.sourcePackage)
            put("source_app_name", m.sourceAppName)
            put("captured_at", m.capturedAt)
            put("linked_event_id", m.linkedEventId)
            put("imported", 0)
        }
        writableDatabase.insertWithOnConflict("media", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
    }

    /**
     * A message notification said "📷 Photo" etc. but the file only lands on disk later.
     * Find the oldest such message (same app, matching kind) that still has no file.
     */
    fun findLinkableEvent(pkg: String, category: String, fileName: String, capturedAt: Long): String? {
        val sql = "SELECT id, media_hint, doc_name FROM events WHERE source_package = ? AND media_hint IS NOT NULL " +
            "AND linked_media_id IS NULL AND deleted_notice = 0 AND captured_at BETWEEN ? AND ? ORDER BY captured_at ASC"
        val from = capturedAt - 20L * 60 * 1000
        val to = capturedAt + 2L * 60 * 1000
        var firstMatch: String? = null
        readableDatabase.rawQuery(sql, arrayOf(pkg, from.toString(), to.toString())).use { c ->
            while (c.moveToNext()) {
                val hint = c.getString(1)
                if (!MediaKinds.hintMatchesCategory(hint, category)) continue
                val doc = c.getString(2)
                if (category == "document" && !doc.isNullOrBlank()) {
                    if (MediaKinds.sameDocName(doc, fileName)) return c.getString(0)
                    continue
                }
                if (firstMatch == null) firstMatch = c.getString(0)
            }
        }
        return firstMatch
    }

    /** Reverse direction: the file was captured before the notification arrived. */
    fun findLinkableMedia(pkg: String, hint: String, docName: String?, eventCapturedAt: Long): MediaRow? {
        val sql = "SELECT * FROM media WHERE source_package = ? AND linked_event_id IS NULL AND captured_at >= ? " +
            "ORDER BY captured_at ASC"
        val from = eventCapturedAt - 3L * 60 * 1000
        readableDatabase.rawQuery(sql, arrayOf(pkg, from.toString())).use { c ->
            while (c.moveToNext()) {
                val row = readMediaRow(c)
                if (!MediaKinds.hintMatchesCategory(hint, row.category)) continue
                if (hint == "document" && !docName.isNullOrBlank() && !MediaKinds.sameDocName(docName, row.originalName)) continue
                return row
            }
        }
        return null
    }

    fun getMedia(id: String): MediaRow? {
        readableDatabase.rawQuery("SELECT * FROM media WHERE id = ?", arrayOf(id)).use { c ->
            return if (c.moveToFirst()) readMediaRow(c) else null
        }
    }

    /** Links a captured file to a message. The media row is re-exported so JS learns the link. */
    fun link(mediaId: String, eventId: String) {
        val media = getMedia(mediaId) ?: return
        val db = writableDatabase
        db.beginTransaction()
        try {
            db.execSQL("UPDATE media SET linked_event_id = ?, imported = 0 WHERE id = ?", arrayOf(eventId, mediaId))
            db.execSQL(
                "UPDATE events SET linked_media_id = ?, attachment_path = ?, attachment_mime = ?, " +
                    "attachment_size = ?, message_type = 'media' WHERE id = ?",
                arrayOf<Any>(mediaId, media.storedPath, media.mimeType, media.fileSize, eventId)
            )
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun getUnimportedMedia(limit: Int): List<MediaRow> {
        val list = mutableListOf<MediaRow>()
        val sql = "SELECT m.*, e.sender_name AS ev_sender, e.conversation_title AS ev_conv FROM media m " +
            "LEFT JOIN events e ON e.id = m.linked_event_id WHERE m.imported = 0 ORDER BY m.captured_at ASC LIMIT $limit"
        readableDatabase.rawQuery(sql, null).use { c ->
            while (c.moveToNext()) {
                list.add(
                    readMediaRow(c).copy(
                        senderName = c.getString(c.getColumnIndexOrThrow("ev_sender")),
                        conversationTitle = c.getString(c.getColumnIndexOrThrow("ev_conv"))
                    )
                )
            }
        }
        return list
    }

    fun markMediaImported(ids: List<String>) = markImported("media", ids)

    private fun readMediaRow(c: android.database.Cursor) = MediaRow(
        id = c.getString(c.getColumnIndexOrThrow("id")),
        sourcePath = c.getString(c.getColumnIndexOrThrow("source_path")),
        storedPath = c.getString(c.getColumnIndexOrThrow("stored_path")),
        thumbPath = c.getString(c.getColumnIndexOrThrow("thumb_path")),
        originalName = c.getString(c.getColumnIndexOrThrow("original_name")),
        mimeType = c.getString(c.getColumnIndexOrThrow("mime_type")),
        category = c.getString(c.getColumnIndexOrThrow("category")),
        fileSize = c.getLong(c.getColumnIndexOrThrow("file_size")),
        sourcePackage = c.getString(c.getColumnIndexOrThrow("source_package")),
        sourceAppName = c.getString(c.getColumnIndexOrThrow("source_app_name")),
        capturedAt = c.getLong(c.getColumnIndexOrThrow("captured_at")),
        linkedEventId = c.getString(c.getColumnIndexOrThrow("linked_event_id"))
    )

    // ---------------------------------------------------------------- known files

    fun loadKnownFiles(): HashSet<String> {
        val set = HashSet<String>()
        readableDatabase.rawQuery("SELECT path, size FROM known_files", null).use { c ->
            while (c.moveToNext()) set.add(knownKey(c.getString(0), c.getLong(1)))
        }
        return set
    }

    fun addKnownFiles(entries: List<Pair<String, Long>>) {
        if (entries.isEmpty()) return
        val db = writableDatabase
        db.beginTransaction()
        try {
            val stmt = db.compileStatement("INSERT OR REPLACE INTO known_files (path, size) VALUES (?, ?)")
            for ((path, size) in entries) {
                stmt.clearBindings()
                stmt.bindString(1, path)
                stmt.bindLong(2, size)
                stmt.executeInsert()
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    // ---------------------------------------------------------------- stats / housekeeping

    fun countPending(): Pair<Int, Int> {
        var events = 0
        var media = 0
        readableDatabase.rawQuery("SELECT COUNT(*) FROM events WHERE imported = 0", null).use {
            if (it.moveToFirst()) events = it.getInt(0)
        }
        readableDatabase.rawQuery("SELECT COUNT(*) FROM media WHERE imported = 0", null).use {
            if (it.moveToFirst()) media = it.getInt(0)
        }
        return events to media
    }

    fun prune(now: Long) {
        val cutoff = (now - RETAIN_IMPORTED_MS).toString()
        try {
            writableDatabase.execSQL("DELETE FROM events WHERE imported = 1 AND captured_at < ?", arrayOf(cutoff))
            writableDatabase.execSQL("DELETE FROM media WHERE imported = 1 AND captured_at < ?", arrayOf(cutoff))
        } catch (e: Exception) {
            Log.w(TAG, "prune failed: ${e.message}")
        }
    }

    private fun markImported(table: String, ids: List<String>) {
        if (ids.isEmpty()) return
        val db = writableDatabase
        db.beginTransaction()
        try {
            val stmt = db.compileStatement("UPDATE $table SET imported = 1 WHERE id = ?")
            for (id in ids) {
                stmt.clearBindings()
                stmt.bindString(1, id)
                stmt.executeUpdateDelete()
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    private fun knownKey(path: String, size: Long) = "$size|$path"

    fun knownKeyFor(path: String, size: Long) = knownKey(path, size)
}
