import React, { useEffect, useRef, useState} from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Animated, Image} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from './ThemeContext';

import DonationModal from './DonationModal';
import heartIcon from './assets/icons/hearts.png';

const RouteDetailScreen = ({ route, navigation }) => {

  const [donationVisible, setDonationVisible] = useState(false);

  const { darkMode } = useTheme();

  const backgroundColor = darkMode ? '#121212' : '#fff';
const textColor = darkMode ? '#eee' : '#222';
const borderColor = darkMode ? '#444' : '#eee';
const currentStopColor = darkMode ? '#2c2230' : '#f0f8ff';

  const { stops, serviceNo, currentStopCode = null } = route.params;

  const slideAnim = useRef(new Animated.Value(30)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const renderItem = ({ item, index }) => {
    const isFirst = index === 0;
    const isLast = index === stops.length - 1;
    const isCurrent = item.BusStopCode === currentStopCode;
const BusDot = () => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.5,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.busDot,
        {
          transform: [{ scale: pulseAnim }],
          backgroundColor: 'red',
        },
      ]}
    />
  );
};


    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('BusStopDetails', { stop: item })}
        style={styles.rowContainer}
      >
        {/* Timeline */}
        <View style={styles.timelineColumn}>
     {isCurrent ? (
  <BusDot />
) : (
  <View
    style={[
      styles.circle,
      isFirst ? styles.firstStop : isLast ? styles.lastStop : styles.middleStop,
    ]}
  />
)}

          {!isLast && <View style={styles.verticalLine} />}
        </View>

        {/* Stop Info */}
      <View style={[styles.detailsColumn, {
  borderBottomColor: borderColor,
  backgroundColor: isCurrent ? currentStopColor : 'transparent',
}]}>
  <Text style={[styles.stopName, { color: textColor }]}>
    {index + 1}. {item.Description}
  </Text>
  <Text style={[styles.stopCode, { color: darkMode ? '#aaa' : '#666' }]}>
    {item.BusStopCode} • {item.RoadName}
  </Text>
</View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <Animated.View style={{ transform: [{ translateY: slideAnim }], opacity: opacityAnim }}>
  <View style={styles.header}>
  <TouchableOpacity onPress={() => navigation.goBack()} style={styles.leftButton}>
    <Text style={[styles.backButtonText, { color: textColor }]}>← Back</Text>
  </TouchableOpacity>

  <View style={styles.titleWrapper}>
    <Text style={[styles.title, { color: textColor }]}>🚌 Route {serviceNo}</Text>
  </View>

  <TouchableOpacity
    style={styles.circleButton}
    onPress={() => setDonationVisible(true)}
  >
    <Image
      source={heartIcon}
      style={{ width: 20, height: 20, tintColor: '#000' }}
      resizeMode="contain"
    />
  </TouchableOpacity>
</View>

   <Text style={{ textAlign: 'center', color: textColor }}>
  Current Stop: {
    stops.find(s => s.BusStopCode === currentStopCode)?.Description || currentStopCode
  }
</Text>
        <FlatList
          data={stops}
          keyExtractor={(item, index) => `${item.BusStopCode}-${index}`}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      </Animated.View>

      <DonationModal visible={donationVisible} onClose={() => setDonationVisible(false)} />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  rowContainer: {
    flexDirection: 'row',
    paddingVertical: 12,
  },
  timelineColumn: {
    width: 30,
    alignItems: 'center',
  },
  circle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 2,
  },
  busDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'red',
    marginTop: 2,
  },
  firstStop: {
    backgroundColor: 'green',
  },
  lastStop: {
    backgroundColor: 'purple',
  },
  middleStop: {
    backgroundColor: 'gray',
  },
  verticalLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#ccc',
    marginTop: 2,
  },
  detailsColumn: {
    flex: 1,
    paddingLeft: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  stopName: {
    fontSize: 16,
    fontWeight: '600',
  },
  stopCode: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },

backButtonText: {
  fontSize: 14,
  fontWeight: '500',
  color: '#333',
},
header: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 10,
},

leftButton: {
  width: 50,
  justifyContent: 'center',
},

titleWrapper: {
  flex: 1,
  alignItems: 'center',
},

circleButton: {
  width: 40,
  height: 40,
  borderRadius: 20,
  backgroundColor: '#fff',
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.1,
  shadowRadius: 2,
  elevation: 3,
},

});

export default RouteDetailScreen;

