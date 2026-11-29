package com.rjmsgrecover.notification

import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import android.text.TextUtils
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

class RJNotificationModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "RJNotificationModule"

    override fun canOverrideExistingModule(): Boolean = true

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for React Native built-in NativeEventEmitter calls
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for React Native built-in NativeEventEmitter calls
    }

    init {
        // Register native event callback from service
        MsgRecoverNotificationListener.eventCallback = { event ->
            sendEventToJs("onNotificationCaptured", eventToWritableMap(event))
        }
    }

    @ReactMethod
    fun drainPendingEvents(promise: Promise) {
        try {
            val array = Arguments.createArray()
            synchronized(MsgRecoverNotificationListener.pendingQueue) {
                val iter = MsgRecoverNotificationListener.pendingQueue.iterator()
                while (iter.hasNext()) {
                    val pending = iter.next()
                    array.pushMap(eventToWritableMap(pending))
                    iter.remove()
                }
            }
            promise.resolve(array)
        } catch (e: Exception) {
            promise.reject("DRAIN_ERROR", e.message)
        }
    }

    @ReactMethod
    fun isPermissionGranted(promise: Promise) {
        try {
            val packageName = reactContext.packageName
            val flat = Settings.Secure.getString(
                reactContext.contentResolver,
                "enabled_notification_listeners"
            )
            val granted = !TextUtils.isEmpty(flat) && flat.contains(packageName)
            promise.resolve(granted)
        } catch (e: Exception) {
            promise.reject("PERMISSION_CHECK_ERROR", e.message)
        }
    }

    @ReactMethod
    fun isListenerConnected(promise: Promise) {
        promise.resolve(MsgRecoverNotificationListener.isConnected)
    }

    @ReactMethod
    fun openPermissionSettings(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SETTINGS_INTENT_ERROR", e.message)
        }
    }

    @ReactMethod
    fun getSupportedPackages(promise: Promise) {
        try {
            val array = Arguments.createArray()
            MsgRecoverNotificationListener.supportedPackages.forEach { array.pushString(it) }
            promise.resolve(array)
        } catch (e: Exception) {
            promise.reject("GET_PACKAGES_ERROR", e.message)
        }
    }

    @ReactMethod
    fun setSupportedPackages(packages: ReadableArray, promise: Promise) {
        try {
            val newSet = mutableSetOf<String>()
            for (i in 0 until packages.size()) {
                packages.getString(i)?.let { newSet.add(it) }
            }
            MsgRecoverNotificationListener.supportedPackages.clear()
            MsgRecoverNotificationListener.supportedPackages.addAll(newSet)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SET_PACKAGES_ERROR", e.message)
        }
    }

    private fun sendEventToJs(eventName: String, params: WritableMap) {
        try {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit(eventName, params)
        } catch (e: Exception) {
            // Context not active or JS not ready yet
        }
    }

    private fun eventToWritableMap(event: NormalizedNotificationEvent): WritableMap {
        return Arguments.createMap().apply {
            putString("eventId", event.eventId)
            putString("sourcePackage", event.sourcePackage)
            putString("sourceAppName", event.sourceAppName)
            putString("senderName", event.senderName)
            putString("conversationTitle", event.conversationTitle)
            putString("messageText", event.messageText)
            putString("messageType", event.messageType)
            putDouble("receivedAt", event.receivedAt.toDouble())
            putDouble("capturedAt", event.capturedAt.toDouble())
            putString("deletionStatus", event.deletionStatus)
            putBoolean("isGroupConversation", event.isGroupConversation)
            putString("captureCompleteness", event.captureCompleteness)
            putString("attachmentUri", event.attachmentUri)
            putString("attachmentMimeType", event.attachmentMimeType)
        }
    }
}
