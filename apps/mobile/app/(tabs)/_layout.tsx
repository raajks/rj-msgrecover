import { Tabs } from 'expo-router';
import React from 'react';
import { DarkThemeColors } from '../../src/theme/colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: DarkThemeColors.primaryAccent,
        tabBarInactiveTintColor: DarkThemeColors.secondaryText,
        tabBarStyle: {
          backgroundColor: DarkThemeColors.surface,
          borderTopColor: DarkThemeColors.cardBorder,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: DarkThemeColors.background,
        },
        headerTintColor: DarkThemeColors.primaryText,
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
        }}
      />
    </Tabs>
  );
}
