import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'QRly', tabBarLabel: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="create" options={{ title: 'QR generator', tabBarLabel: 'Create', tabBarIcon: tabIcon('add-circle') }} />
      <Tabs.Screen name="library" options={{ title: 'My QR codes', tabBarLabel: 'Library', tabBarIcon: tabIcon('albums') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
