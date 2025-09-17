import React from 'react';
import { View, Text, ScrollView, StyleSheet,TouchableOpacity } from 'react-native';
import stationData from './constants/interchange_mrt_stations.json';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { useTheme } from './ThemeContext';


export default function MRTLineScreen({ route }) {

    const { darkMode } = useTheme();

  const backgroundColor = darkMode ? '#121212' : '#fff';
  const textColor = darkMode ? '#eee' : '#000';
  const borderColor = darkMode ? '#444' : '#ccc';
  const interchangeColor = darkMode ? '#bbb' : '#999';
  const verticalTrackColor = darkMode ? '#888' : '#ccc';
  const backColor = darkMode ? '#fff' : '#333';

  const { lineCode, color ,name } = route.params;


  const filteredStations = stationData.filter(station=> station.lines.some(l => l.code === lineCode));

const navigation = useNavigation();

  return (
   <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
  <Text style={[styles.backButtonText, { color: backColor }]}>← Back</Text>
</TouchableOpacity>
  <ScrollView contentContainerStyle={styles.container}>
    <Text style={[styles.header, { color }]}>{name}</Text>
 <View style={styles.verticalLine} />
    {filteredStations.map((station, index) => (
  <View key={index} style={styles.stationRow}>
    
    {/* Line behind the dot */}
    <View style={[styles.verticalTrack, { backgroundColor: verticalTrackColor }]} />

    {/* Color Circle (multi-line segments) */}
    <View style={styles.circleContainer}>
      {station.lines.map((l, idx) => (
        <View
          key={idx}
          style={{
            flex: 1,
            backgroundColor: l.color,
            borderTopLeftRadius: idx === 0 ? 6 : 0,
            borderBottomLeftRadius: idx === 0 ? 6 : 0,
            borderTopRightRadius: idx === station.lines.length - 1 ? 6 : 0,
            borderBottomRightRadius: idx === station.lines.length - 1 ? 6 : 0,
          }}
        />
      ))}
    </View>

    {/* Station Info */}
    <View style={styles.info}>
     <Text style={[styles.stationName, { color: textColor }]}>
                {station.name}
              </Text>
      <Text style={[styles.stationCode, { color: interchangeColor }]}>
        {station.lines.find(l => l.code === lineCode)?.code || station.codes?.[0]}
      </Text>
      {station.lines.length > 1 && (
        <Text style={[styles.interchange, { color: interchangeColor }]}>
          Interchange: {station.lines.map(l => l.code).join(', ')}
        </Text>
      )}
    </View>
  </View>
))}
  </ScrollView>
  </SafeAreaView>
);

}

const styles = StyleSheet.create({
   safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  container: {
    padding: 16,
  },
  header: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  stationRow: {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: 24,
  borderBottomWidth: 0.5,
  borderColor: '#ccc',
  paddingBottom: 8,
  paddingLeft: 24,
},

  info: {
    flex: 1,
  },
  stationName: {
    fontSize: 16,
    fontWeight: '600',
  },
  stationCode: {
    fontSize: 14,
    color: '#666',
  },

circleContainer: {
  width: 16,
  height: 16,
  borderRadius: 8,
  overflow: 'hidden',
  zIndex: 2,
  backgroundColor: 'white',
  marginRight: 12,
  position: 'absolute',
  left: 0,
  top: 0,
},
verticalTrack: {
  position: 'absolute',
  left: 7,
  top: -12,
  bottom: -12,
  width: 2,
  backgroundColor: '#ccc',
  zIndex: 0,
},
interchange: {
  fontSize: 12,
  color: '#999',
  marginTop: 2,
},
backButton: {
  marginTop: 8, 
  marginBottom: 12,
  paddingHorizontal: 12,
  paddingVertical: 6,
  alignSelf: 'flex-start',
},
backButtonText: {
  fontSize: 16,
  fontWeight: '500',
  color: '#333',
},
});

