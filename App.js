// App.js
import React, { useMemo } from 'react';
import { NavigationContainer, DefaultTheme as NavLight, DarkTheme as NavDark } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import BottomTabNavigator from './BottomTabNavigator';
import { FavoriteProvider } from './FavoriteContext';
import { ThemeProvider, useTheme } from './ThemeContext';

// Paper
import { Provider as PaperProvider, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

const RootStack = createStackNavigator();

function AppInner() {
  const { isDark } = useTheme();

  // Paper theme with fonts, spacing, etc.
  const paperTheme = useMemo(() => (isDark ? MD3DarkTheme : MD3LightTheme), [isDark]);

  // Navigation theme: start from default to keep expected shape
  const baseNav = isDark ? NavDark : NavLight;
  const navTheme = useMemo(
    () => ({
      ...baseNav,
      colors: {
        ...baseNav.colors,
        background: isDark ? '#000' : '#fff',
        card:       isDark ? '#111' : '#fafafa',
        text:       isDark ? '#fff' : '#111',
        border:     isDark ? '#222' : '#ddd',
        primary:    isDark ? '#6cf' : '#06f',
        notification: isDark ? '#6cf' : '#06f',
      },
    }),
    [isDark, baseNav]
  );

  return (
    <PaperProvider theme={paperTheme}>
      <NavigationContainer theme={navTheme}>
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          <RootStack.Screen name="MainTabs" component={BottomTabNavigator} />
        </RootStack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <FavoriteProvider>
        <AppInner />
      </FavoriteProvider>
    </ThemeProvider>
  );
}
