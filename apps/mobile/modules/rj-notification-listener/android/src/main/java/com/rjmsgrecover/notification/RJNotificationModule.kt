package com.rjmsgrecover.notification

import android.content.ComponentName
import android.content.Intent
import android.media.MediaScannerConnection
import android.os.Environment
import android.provider.Settings
import android.text.TextUtils
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File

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

    @ReactMethod
    fun getWhatsAppStatuses(promise: Promise) {
        try {
            val statusPaths = listOf(
                "/storage/emulated/0/Android/media/com.whatsapp/WhatsApp/Media/.Statuses",
                "/storage/emulated/0/WhatsApp/Media/.Statuses",
                "/storage/emulated/0/Android/media/com.whatsapp.w4b/WhatsApp Business/Media/.Statuses"
            )
            val result = Arguments.createArray()
            for (path in statusPaths) {
                val dir = File(path)
                if (dir.exists() && dir.isDirectory) {
                    val files = dir.listFiles { f ->
                        f.isFile && (f.extension.equals("jpg", true) || f.extension.equals("png", true) || f.extension.equals("mp4", true))
                    }
                    files?.sortedByDescending { it.lastModified() }?.forEach { file ->
                        val map = Arguments.createMap().apply {
                            putString("id", file.name)
                            putString("uri", "file://${file.absolutePath}")
                            putString("fileName", file.name)
                            putString("type", if (file.extension.equals("mp4", true)) "video" else "image")
                            putDouble("timestamp", file.lastModified().toDouble())
                            putDouble("size", file.length().toDouble())
                        }
                        result.pushMap(map)
                    }
                }
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("STATUS_ERROR", e.message)
        }
    }

    @ReactMethod
    fun saveStatusToGallery(filePath: String, promise: Promise) {
        try {
            val sourceFile = File(filePath.removePrefix("file://"))
            if (!sourceFile.exists()) {
                promise.reject("FILE_NOT_FOUND", "Source file does not exist")
                return
            }
            val downloadDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            val targetDir = File(downloadDir, "RJ_MsgRecover_Statuses")
            if (!targetDir.exists()) targetDir.mkdirs()
            val targetFile = File(targetDir, sourceFile.name)
            sourceFile.copyTo(targetFile, overwrite = true)

            MediaScannerConnection.scanFile(
                reactContext,
                arrayOf(targetFile.absolutePath),
                null,
                null
            )
            promise.resolve(targetFile.absolutePath)
        } catch (e: Exception) {
            promise.reject("SAVE_ERROR", e.message)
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
