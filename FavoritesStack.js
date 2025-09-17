// FavoritesStack.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import FavoritesScreen from './FavoritesScreen';
import BusStopDetailScreen from './BusStopDetailScreen';
import RouteDetailScreen from './RouteDetailScreen';
import SearchScreen from './SearchScreen';

const Stack = createStackNavigator();

export default function FavoritesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="FavoritesMain" component={FavoritesScreen} />
      <Stack.Screen name="BusStopDetails" component={BusStopDetailScreen} />
         <Stack.Screen name="RouteDetailScreen" component={RouteDetailScreen} />
         <Stack.Screen name="SearchScreen" component={SearchScreen} />
    </Stack.Navigator>
  );
}
