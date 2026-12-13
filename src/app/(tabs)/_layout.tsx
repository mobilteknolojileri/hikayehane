import { Tabs } from 'expo-router/tabs';

import { FloatingTabBar } from '@/shared/ui';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="library" />
      <Tabs.Screen name="tell" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
