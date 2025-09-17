import React, { useState, useEffect, useContext, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet, Animated,
    KeyboardAvoidingView,
    Keyboard,
     TouchableWithoutFeedback, Platform,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { FavoriteContext } from './FavoriteContext';



export default function SearchScreen({ route }){

 


  const navigation = useNavigation();
  const [query, setQuery] = useState('');
  const [results, setResults]= useState([]);
  const {handleSelectStop, handleSelectService} = route.params;

  const [allStops, setAllStops] = useState([]);
  const [allRoutes, setAllRoutes] = useState([]);

  useEffect(()=>{
    const loadData = async()=>{
      const stopRes = await fetch("https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_stops.json");
      const stops = await stopRes.json();
      setAllStops(stops);

       const routeRes = await fetch("https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_routes.json");
      const routes = await routeRes.json();
      setAllRoutes(routes);
    };

    loadData();
  },[]);

  useEffect(()=>{
    if(query.length<2){
      setResults([]);
      return;
    }

    const lower= query.toLowerCase();

    const matchedStops = allStops.filter(stop=> stop.Description.toLowerCase().includes(lower)||stop.BusStopCode.includes(lower));

    const matchedServices = Array.from(new Set(
      allRoutes
      .filter(r=>r.ServiceNo.includes(query))
      .map(r=>r.ServiceNo)
    )).map(svc=>({ ServiceNo: svc, type:'service'}))

  const groupedResults = [];

  if(matchedServices.length>0){
    groupedResults.push({type:'header', label:'🚌 Bus Services'});
    groupedResults.push(...matchedServices);
  }

   if (matchedStops.length > 0) {
    groupedResults.push({ type: 'header', label: '📍 Bus Stops' });
    groupedResults.push(...matchedStops);
  }

      setResults(groupedResults);;
  },[query, allStops, allRoutes]);


  const handleSelect=(item)=>{
    navigation.goBack();

    if(item.type==='service'){
      handleSelectService(item.ServiceNo);
    }else{
      handleSelectStop(item);
    }
  };

  return(
    <KeyboardAvoidingView
  style={{ flex: 1 }}
  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
>
<TouchableWithoutFeedback onPress={Keyboard.dismiss}>
    <SafeAreaView style={styles.safeArea}>
    <View style={styles.searchBar}>
    <Ionicons name="arrow-back" size={24} onPress={()=>navigation.goBack()}/>
     <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search bus stop or service..."
          style={styles.input}
          autoFocus
        />
        </View>

        <FlatList
        data={results}
        keyExtractor={(item, index) =>
  item.type === 'header'
    ? `header-${item.label}-${index}`
    : item.BusStopCode
      ? `stop-${item.BusStopCode}-${index}`
      : `svc-${item.ServiceNo}-${index}`
}
      renderItem={({ item }) => {
  if (item.type === 'header') {
    return (
      <Text style={styles.sectionHeader}>
        {item.label}
      </Text>
    );
  }

  return (
    <TouchableOpacity style={styles.resultItem} onPress={() => handleSelect(item)}>
      <Text style={styles.resultText}>
        {item.type === 'service'
          ? `View Route for Service ${item.ServiceNo}`
          : `${item.Description} (${item.BusStopCode})`}
      </Text>
    </TouchableOpacity>
  );
}}
        keyboardShouldPersistTaps='handled'
        />
        </SafeAreaView>
        </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
  );
}

const styles= StyleSheet.create({
  safeArea:{
    flex:1,
    backgroundColor:'white',
  },

  searchBar:{
    flexDirection:'row',
    padding:12,
    alignItems:'center',
    borderBottomWidth:1,
    borderColor:'#ddd',
    paddingTop:40,
  },
  input:{
    flex:1,
    fontSize:16,
    marginLeft:8,
  },
  resultItem: {
  padding: 14,
  marginHorizontal: 12,
  marginVertical: 6,
  borderRadius: 10,
  backgroundColor: '#f5f5f5',
  elevation: 1, // Android shadow
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.1,
  shadowRadius: 2,
},

resultText: {
  fontSize: 16,
  fontWeight: '500',
  color: '#333',
},
sectionHeader:{
  fontSize:18,
  fontWeight:'boldest'
}

});