import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from './lib/AuthContext';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import CalendarScreen from './screens/CalendarScreen';
import MapScreen from './screens/MapScreen';
import GroupsScreen from './screens/GroupsScreen';
import DealsScreen from './screens/DealsScreen';
import ProfileScreen from './screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#34cfeb',
        tabBarInactiveTintColor: '#1F4E79',
        tabBarStyle: { backgroundColor: '#fff' },
        headerStyle: { backgroundColor: '#1F4E79' },
        headerTintColor: '#fff',
      }}
    >
      <Tab.Screen name="Calendar" component={CalendarScreen} options={{ title: 'Atlas' }} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Groups" component={GroupsScreen} />
      <Tab.Screen name="Deals" component={DealsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1F4E79" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#1F4E79' }, headerTintColor: '#fff' }}>
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Atlas' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Sign up' }} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
});
