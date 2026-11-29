package com.rjmsgrecover.notification

import android.service.notification.NotificationListenerService
import android.service.notification.NotificationListenerService.RankingMap
import android.service.notification.StatusBarNotification
import android.util.Log
import java.util.Collections

class MsgRecoverNotificationListener : NotificationListenerService() {

    companion object {
        private const val TAG = "RJMsgRecoverListener"

        @Volatile
        var isConnected: Boolean = false
            private set

        // User-configurable supported packages
        val supportedPackages: MutableSet<String> = Collections.synchronizedSet(
            mutableSetOf(
                "com.whatsapp",
                "com.whatsapp.w4b",
                "org.telegram.messenger",
                "com.facebook.orca",
                "com.instagram.android",
                "com.google.android.apps.messaging",
                "com.samsung.android.messaging",
                "org.thoughtcrime.securesms",
                "com.snapchat.android",
                "com.truecaller",
                "com.discord"
            )
        )

        val pendingQueue: MutableList<NormalizedNotificationEvent> = Collections.synchronizedList(mutableListOf())

        var eventCallback: ((NormalizedNotificationEvent) -> Unit)? = null
    }

    private lateinit var parser: NotificationParser
    private lateinit var deduplicator: DeduplicationManager
    private lateinit var normalizer: NotificationEventNormalizer

    override fun onCreate() {
        super.onCreate()
        parser = NotificationParser(applicationContext)
        deduplicator = DeduplicationManager(500)
        normalizer = NotificationEventNormalizer(deduplicator, parser)
        Log.i(TAG, "RJ MsgRecover NotificationListenerService created")
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        isConnected = true
        Log.i(TAG, "Notification listener connected successfully")
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        isConnected = false
        Log.w(TAG, "Notification listener disconnected")
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return

        val pkg = sbn.packageName
        if (!supportedPackages.contains(pkg)) {
            return
        }

        try {
            val raw = parser.parse(sbn) ?: return
            val normalizedEvents = normalizer.normalize(raw)

            for (event in normalizedEvents) {
                Log.d(TAG, "Legitimate notification captured: [${event.sourceAppName}] from ${event.senderName}")
                val cb = eventCallback
                if (cb != null) {
                    cb.invoke(event)
                } else {
                    synchronized(pendingQueue) {
                        if (pendingQueue.size > 200) pendingQueue.removeAt(0)
                        pendingQueue.add(event)
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error parsing notification from $pkg: ${e.message}")
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?, rankingMap: RankingMap?, reason: Int) {
        super.onNotificationRemoved(sbn, rankingMap, reason)
        if (sbn == null) return

        val pkg = sbn.packageName
        if (!supportedPackages.contains(pkg)) {
            return
        }

        try {
            val removalEvent = normalizer.normalizeRemoval(pkg, reason, sbn.postTime)
            Log.d(TAG, "Notification removed: [${removalEvent.sourceAppName}] status=${removalEvent.deletionStatus}")
            val cb = eventCallback
            if (cb != null) {
                cb.invoke(removalEvent)
            } else {
                synchronized(pendingQueue) {
                    if (pendingQueue.size > 200) pendingQueue.removeAt(0)
                    pendingQueue.add(removalEvent)
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error handling removal from $pkg: ${e.message}")
        }
    }
}
