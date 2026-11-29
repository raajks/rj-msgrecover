package com.rjmsgrecover.notification

import java.security.MessageDigest
import java.util.Collections
import java.util.LinkedHashMap
import java.util.UUID

class DeduplicationManager(private val maxEntries: Int = 500) {

    // Thread-safe LRU cache storing recent fingerprints and their timestamps
    private val cache = Collections.synchronizedMap(
        object : LinkedHashMap<String, Long>(maxEntries, 0.75f, true) {
            override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Long>?): Boolean {
                return size > maxEntries
            }
        }
    )

    /**
     * Checks if a notification message has already been processed within a 60-second deduplication window
     */
    fun isDuplicate(packageName: String, sender: String?, text: String?, timestamp: Long): Boolean {
        if (text.isNullOrBlank() && sender.isNullOrBlank()) return true
        val fingerprint = computeFingerprint(packageName, sender ?: "", text ?: "")
        val now = System.currentTimeMillis()

        synchronized(cache) {
            val lastSeen = cache[fingerprint]
            // If the exact same message from the same sender and app was processed within 60 seconds, treat as duplicate
            if (lastSeen != null && (now - lastSeen) < 60_000) {
                return true
            }
            cache[fingerprint] = now
            return false
        }
    }

    fun generateEventId(): String {
        return UUID.randomUUID().toString()
    }

    private fun computeFingerprint(pkg: String, sender: String, text: String): String {
        val cleanSender = sender.trim().lowercase()
        val cleanText = text.trim()
        val raw = "$pkg:$cleanSender:$cleanText"
        val bytes = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
