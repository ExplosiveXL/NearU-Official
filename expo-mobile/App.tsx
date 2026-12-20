import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NearUProvider } from './src/context/NearUContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <NearUProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </NearUProvider>
    </SafeAreaProvider>
  );
}
