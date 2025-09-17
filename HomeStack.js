import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from './HomeScreen';
import BusStopDetailScreen from './BusStopDetailScreen';
import RouteDetailScreen from './RouteDetailScreen';
import SearchScreen from './SearchScreen';



const Stack = createStackNavigator();

export default function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="BusStopDetails" component={BusStopDetailScreen} />
      <Stack.Screen name="RouteDetailScreen" component={RouteDetailScreen} />
      <Stack.Screen name="SearchScreen" component={SearchScreen} options={{
    headerShown: false,
    presentation: 'modal', //iOS-style modal slide
    animation: 'slide_from_bottom'}}/>

    </Stack.Navigator>
  );
}
