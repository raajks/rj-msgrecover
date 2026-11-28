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
     * Checks if a notification message has already been processed within a deduplication window
     */
    fun isDuplicate(packageName: String, sender: String?, text: String?, timestamp: Long): Boolean {
        val fingerprint = computeFingerprint(packageName, sender ?: "", text ?: "", timestamp)
        val now = System.currentTimeMillis()

        synchronized(cache) {
            val lastSeen = cache[fingerprint]
            // If seen within the last 15 seconds, treat as duplicate notification update
            if (lastSeen != null && (now - lastSeen) < 15_000) {
                return true
            }
            cache[fingerprint] = now
            return false
        }
    }

    fun generateEventId(): String {
        return UUID.randomUUID().toString()
    }

    private fun computeFingerprint(pkg: String, sender: String, text: String, time: Long): String {
        // Round timestamp to 3-second buckets to handle slight notification update jitter
        val timeBucket = time / 3000
        val raw = "$pkg:$sender:$text:$timeBucket"
        val bytes = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
