package com.rjmsgrecover.notification

import android.content.ComponentName
import android.content.Context
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log

class MsgRecoverNotificationListener : NotificationListenerService() {

    companion object {
        private const val TAG = "RJMsgRecoverListener"
        private const val PREFS = "rj_listener_prefs"
        private const val KEY_PACKAGES = "supported_packages"

        @Volatile
        var isConnected: Boolean = false
            private set

        val DEFAULT_PACKAGES = setOf(
            "com.whatsapp",
            "com.whatsapp.w4b",
            "org.telegram.messenger",
            "org.telegram.plus",
            "org.thunderdog.challegram",
            "com.facebook.orca",
            "com.facebook.mlite",
            "com.instagram.android",
            "com.snapchat.android",
            "com.google.android.apps.messaging",
            "com.samsung.android.messaging",
            "com.android.mms",
            "org.thoughtcrime.securesms",
            "com.truecaller",
            "com.discord",
            "com.viber.voip",
            "jp.naver.line.android",
            "com.imo.android.imoim",
            "com.sharechat.app",
            "com.facebook.katana",
            "com.linkedin.android",
            "com.twitter.android"
        )

        @Volatile
        private var cachedPackages: Set<String>? = null

        fun getSupportedPackages(context: Context): Set<String> {
            cachedPackages?.let { return it }
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val saved = prefs.getStringSet(KEY_PACKAGES, null)
            val result = saved?.toSet() ?: DEFAULT_PACKAGES
            cachedPackages = result
            return result
        }

        fun setSupportedPackages(context: Context, packages: Set<String>) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putStringSet(KEY_PACKAGES, HashSet(packages))
                .apply()
            cachedPackages = packages.toSet()
        }
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        isConnected = true
        Log.i(TAG, "Notification listener connected")
        MediaWatcher.get(applicationContext).start()
        // Pick up anything still sitting in the shade (e.g. after a reboot or app update).
        try {
            val supported = getSupportedPackages(applicationContext)
            activeNotifications?.forEach { sbn ->
                if (supported.contains(sbn.packageName)) CaptureProcessor.get(applicationContext).submit(sbn)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Could not read active notifications: ${e.message}")
        }
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        isConnected = false
        Log.w(TAG, "Notification listener disconnected, requesting rebind")
        try {
            requestRebind(ComponentName(this, MsgRecoverNotificationListener::class.java))
        } catch (e: Exception) {
            Log.w(TAG, "requestRebind failed: ${e.message}")
        }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        if (!getSupportedPackages(applicationContext).contains(sbn.packageName)) return
        CaptureProcessor.get(applicationContext).submit(sbn)
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        // A notification leaving the shade (opened, swiped, read on another device) is NOT a
        // sender deletion, so nothing is recorded. Stored messages are never removed here.
    }
}
