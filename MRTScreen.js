import React, {useState} from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MRT_LINE_META } from './constants/mrt_line_meta';
import stationData from './constants/interchange_mrt_stations.json';
import { Ionicons } from '@expo/vector-icons';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from './ThemeContext';


import DonationModal from './DonationModal';
const heartIcon = require('./assets/icons/hearts.png');

export default function MRTScreen() {

  const { darkMode } = useTheme();

  const backgroundColor = darkMode ? '#121212' : '#fff';
const textColor = darkMode ? '#eee' : '#000';
const headerBg = darkMode ? '#1a1a1a' : '#fff';
const borderColor = darkMode ? '#fff' : '#eee';

const heartIconDark = require('./assets/icons/hearts-modified.png');
const activeHeartIcon = darkMode ? heartIconDark : heartIcon;

  
const [showDonation, setShowDonation] = useState(false);

  const navigation = useNavigation();
  //Get all lines from metadata file
  const lines = Object.entries(MRT_LINE_META).map(([code,meta])=>({
    code,
    ...meta
  }));

return (
<SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
   <View style={[styles.header, { backgroundColor: headerBg, borderBottomColor: borderColor }]}>
  {/* Back button (left) */}
  <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.backButton}>
         <Ionicons name="arrow-back" size={24} color={textColor} />
  </TouchableOpacity>

  {/* Title (centered) */}
 <Text style={[styles.headerTitle, { color: textColor }]}>MRT / LRT Lines</Text>

  {/* Donate button (right) */}
  <TouchableOpacity onPress={() => setShowDonation(true)} style={styles.donateButton}>
    <Image source={heartIcon} style={{ width: 20, height: 20 }} />
  </TouchableOpacity>
</View>
    <FlatList
      data={lines}
      keyExtractor={(item) => item.code}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => (
        <TouchableOpacity
          onPress={() => navigation.navigate('MRTLineScreen', { lineCode: item.code,
            color: item.color,
            name: item.name, })}
           style={[
        styles.lineButton,
        {
          backgroundColor: item.color,
          borderColor: darkMode ? '#fff' : '#000', //white in dark mode, black in light
          borderWidth: 2,
        }
      ]}
        >
          <View style={[styles.lineDot, { backgroundColor: item.color }]} />
          <Text style={styles.lineText}>{item.name}</Text>
        </TouchableOpacity>
      )}
    />
      <DonationModal visible={showDonation} onClose={() => setShowDonation(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
     safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },

  lineButton: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  lineText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    color:'white'
  },
 header: {
  height: 64,
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: 'white',
  position: 'relative',
  borderBottomWidth: 1,
  borderBottomColor: '#eee',
},
headerTitle: {
  fontSize: 18,
  fontWeight: '600',
  textAlign: 'center',
},

backButton: {
  position: 'absolute',
  left: 16,
  top: 8,
  bottom: 8,
  justifyContent: 'center',
},

donateButton: {
  position: 'absolute',
  right: 16,
 top: 12,
  width: 40,
  height: 40,
  borderRadius: 20,
  backgroundColor: '#ffffff',
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 3,
  elevation: 3,
},
 
});
