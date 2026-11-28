const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withNotificationListener(config) {
  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults.manifest;

    // Ensure application node exists
    if (!androidManifest.application || !androidManifest.application[0]) {
      return config;
    }

    const application = androidManifest.application[0];
    application.service = application.service || [];

    const serviceName = 'com.rjmsgrecover.notification.MsgRecoverNotificationListener';
    const exists = application.service.some(
      (s) => s.$ && s.$['android:name'] === serviceName
    );

    if (!exists) {
      application.service.push({
        $: {
          'android:name': serviceName,
          'android:label': 'RJ MsgRecover Notification Listener',
          'android:permission': 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name': 'android.service.notification.NotificationListenerService',
                },
              },
            ],
          },
        ],
      });
    }

    return config;
  });
};
