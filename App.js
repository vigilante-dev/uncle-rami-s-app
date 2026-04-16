import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './screens/HomeScreen';
import KukuHouseScreen from './screens/KukuHouseScreen';
import InflamableHouseScreen from './screens/InflamableHouseScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#1B4F72' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold', fontSize: 18 },
          contentStyle: { backgroundColor: '#EAF2FF' },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: "Uncle Rami's Properties", headerShown: false }}
        />
        <Stack.Screen
          name="KukuHouse"
          component={KukuHouseScreen}
          options={{ title: 'KUKU House' }}
        />
        <Stack.Screen
          name="InflamableHouse"
          component={InflamableHouseScreen}
          options={{ title: 'Inflamable House' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
