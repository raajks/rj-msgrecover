import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';
import { NotificationService } from '../src/services/NotificationService';

function RootNavigator() {
  const { colors, isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.background} />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.primaryText,
          headerTitleStyle: {
            fontWeight: '700',
          },
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/permission-setup" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/supported-apps" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="messages/[id]" options={{ title: 'Message Details' }} />
        <Stack.Screen name="messages/conversations" options={{ title: 'Conversations' }} />
        <Stack.Screen name="media/images" options={{ title: 'Images Archive' }} />
        <Stack.Screen name="media/videos" options={{ title: 'Videos Archive' }} />
        <Stack.Screen name="media/documents" options={{ title: 'Documents Archive' }} />
        <Stack.Screen name="media/audio" options={{ title: 'Audio Archive' }} />
        <Stack.Screen name="search/index" options={{ title: 'Search Archive' }} />
        <Stack.Screen name="settings/storage" options={{ title: 'Storage Management' }} />
        <Stack.Screen name="settings/devices" options={{ title: 'Device Authorization' }} />
        <Stack.Screen name="settings/privacy" options={{ title: 'Privacy & Security' }} />
        <Stack.Screen name="settings/account" options={{ title: 'Account Settings' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    // Initialize notification listener service on app startup
    NotificationService.init();
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
