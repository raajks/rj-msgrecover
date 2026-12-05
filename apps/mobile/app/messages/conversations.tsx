import React from 'react';
import { Redirect } from 'expo-router';

/** The real conversation list lives in the Messages tab. */
export default function ConversationsScreen() {
  return <Redirect href="/(tabs)/messages" />;
}
