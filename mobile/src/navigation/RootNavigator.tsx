import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabBar, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StickyMiniPlayer } from '../components/StickyMiniPlayer';
import { useUser } from '../context/UserContext';
import { AuthScreen } from '../screens/AuthScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LearnDetailScreen } from '../screens/LearnDetailScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { QuizScreen } from '../screens/QuizScreen';
import { SavedScreen } from '../screens/SavedScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SubjectDetailScreen } from '../screens/SubjectDetailScreen';
import { colors, flatStyle } from '../theme/tokens';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

const ROUTES_WITH_TAB_MINIPLAYER = new Set([
  'MainTabs',
  'Beranda',
  'Eksplorasi',
  'Tersimpan',
  'Pengaturan',
  'Onboarding',
]);

function openTopicFromMiniPlayer(topicId: string) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('LearnDetail', { topicId });
  }
}

const MainTabs: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        tabBar={(props) => (
          <View>
            <StickyMiniPlayer onOpenTopic={openTopicFromMiniPlayer} />
            <BottomTabBar {...props} />
          </View>
        )}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.accent.primary,
          tabBarInactiveTintColor: colors.text.muted,
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingTop: 6,
            paddingBottom: 8 + insets.bottom,
            backgroundColor: colors.bg.canvas,
            borderTopWidth: 1,
            borderTopColor: colors.border.default,
            ...flatStyle,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
          },
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
            if (route.name === 'Beranda') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Eksplorasi') {
              iconName = focused ? 'compass' : 'compass-outline';
            } else if (route.name === 'Tersimpan') {
              iconName = focused ? 'bookmark' : 'bookmark-outline';
            } else if (route.name === 'Pengaturan') {
              iconName = focused ? 'settings' : 'settings-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Beranda" component={HomeScreen} />
        <Tab.Screen name="Eksplorasi" component={ExploreScreen} />
        <Tab.Screen name="Tersimpan" component={SavedScreen} />
        <Tab.Screen name="Pengaturan" component={SettingsScreen} />
      </Tab.Navigator>
    </View>
  );
};

export const RootNavigator: React.FC = () => {
  const { profile, isReady } = useUser();
  const [activeRouteName, setActiveRouteName] = useState<string | undefined>(undefined);

  if (!isReady) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  const showStackMiniPlayer =
    Boolean(profile) &&
    Boolean(activeRouteName) &&
    !ROUTES_WITH_TAB_MINIPLAYER.has(activeRouteName as string);

  return (
    <View style={styles.root}>
      <NavigationContainer
        ref={navigationRef}
        onReady={() => setActiveRouteName(navigationRef.getCurrentRoute()?.name)}
        onStateChange={() => setActiveRouteName(navigationRef.getCurrentRoute()?.name)}
      >
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!profile ? (
            <>
              <Stack.Screen name="Onboarding" component={OnboardingScreen} />
              <Stack.Screen name="Auth" component={AuthScreen} />
            </>
          ) : (
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} />
              <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
              <Stack.Screen name="LearnDetail" component={LearnDetailScreen} />
              <Stack.Screen name="Quiz" component={QuizScreen} />
              <Stack.Screen name="EditProfile" component={EditProfileScreen} />
              <Stack.Screen name="Auth" component={AuthScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      {showStackMiniPlayer ? (
        <StickyMiniPlayer withBottomSafeArea onOpenTopic={openTopicFromMiniPlayer} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.canvas,
  },
  splash: {
    flex: 1,
    backgroundColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
