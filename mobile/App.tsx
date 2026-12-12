import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AudioProvider } from './src/context/AudioContext';
import { UserProvider } from './src/context/UserContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <UserProvider>
        <AudioProvider>
          <StatusBar style="dark" backgroundColor="#FFFFFF" />
          <RootNavigator />
        </AudioProvider>
      </UserProvider>
    </SafeAreaProvider>
  );
}
