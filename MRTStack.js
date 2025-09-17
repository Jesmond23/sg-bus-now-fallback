import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import MRTScreen from './MRTScreen';
import MRTLineScreen from './MRTLineScreen';

const Stack= createStackNavigator();

export default function MRTStack(){
  return(
    <Stack.Navigator screenOptions={{headerShown:false}}>
<Stack.Screen name ='MRTMainPage' component ={MRTScreen}/>
<Stack.Screen name="MRTLineScreen" component ={MRTLineScreen}/>
    </Stack.Navigator>
  )
}