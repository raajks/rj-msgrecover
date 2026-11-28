# ProGuard / R8 Keep Rules for RJ MsgRecover Android App

# 1. Keep Android Native Notification Engine
-keep class com.rjmsgrecover.notification.** { *; }
-keep interface com.rjmsgrecover.notification.** { *; }
-keepclassmembers class com.rjmsgrecover.notification.** { *; }

# Keep NotificationListenerService implementations
-keep public class * extends android.service.notification.NotificationListenerService {
    public <init>();
    public void onNotificationPosted(android.service.notification.StatusBarNotification);
    public void onNotificationRemoved(android.service.notification.StatusBarNotification);
    public void onListenerConnected();
    public void onListenerDisconnected();
}

# Keep BroadcastReceivers and WorkManager Workers
-keep public class * extends android.content.BroadcastReceiver
-keep public class * extends androidx.work.Worker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-keep public class * extends androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}

# 2. Keep React Native Bridge Module & Packages
-keep class com.facebook.react.** { *; }
-keepclassmembers class * implements com.facebook.react.bridge.NativeModule {
    @com.facebook.react.bridge.ReactMethod *;
    @com.facebook.react.bridge.ReactMethodSync *;
}

# 3. Keep Expo Modules & SQLite
-keep class expo.modules.** { *; }
-keep class expo.modules.sqlite.** { *; }
-keep class expo.modules.crypto.** { *; }

# 4. Keep Security Keystore & Encryption Helpers
-keep class java.security.** { *; }
-keep class javax.crypto.** { *; }
-keep class android.security.keystore.** { *; }
