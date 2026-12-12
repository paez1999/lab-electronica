import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RoleProvider } from '../context/RoleContext';

export default function RootLayout() {
  return (
    <RoleProvider>
      <SafeAreaView style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }} />
      </SafeAreaView>
    </RoleProvider>
  );
}
