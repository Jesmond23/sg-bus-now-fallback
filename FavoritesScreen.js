import React, { useEffect, useState, useContext, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Animated, 
  Image,
  Platform,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FavoriteContext } from './FavoriteContext';

import DonationModal from './DonationModal';
const heartIcon = require('./assets/icons/hearts.png');

import * as Haptics from 'expo-haptics';

import { useTheme } from './ThemeContext';

import { fetchBusRoute } from './utils/fetchHelpers';

import AsyncStorage from '@react-native-async-storage/async-storage';

const safeParse = (s) => {
  try { return JSON.parse(s); } catch { return null; }
};

// Separate component for animated favorite card
function FavoriteItem({ item, onRemove, navigation, darkMode }) {
  const cardColor = darkMode ? '#1e1e1e' : '#f9f9f9';
  const textColor = darkMode ? '#eee' : '#222';

  const scale = useRef(new Animated.Value(1)).current;

  const handleRemove = () => {
    if (Platform.OS !== 'web') {
      try { Haptics.selectionAsync?.(); } catch {}
    }
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.2, duration: 100, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1,   duration: 100, useNativeDriver: true }),
    ]).start(() => onRemove(item.BusStopCode));
  };

  return (
    <TouchableOpacity
      testID={`fav-card-${item.BusStopCode}`}
      style={[styles.card, { backgroundColor: cardColor }]}
      onPress={() => navigation.navigate('BusStopDetails', { stop: item })}
    >
      <Text
        testID={`fav-text-${item.BusStopCode}`}
        style={[styles.title, { color: textColor }]}
      >
        📍 {item.Description} ({item.BusStopCode})
      </Text>

      <Animated.View style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          testID={`fav-remove-${item.BusStopCode}`}
          accessibilityRole="button"
          accessibilityLabel={`Remove favorite ${item.BusStopCode}`}
          onPress={handleRemove}
        >
          <Text style={{ fontSize: 22 }}>❤️</Text>
        </TouchableOpacity>
      </Animated.View>
    </TouchableOpacity>
  );
}


export default function FavoritesScreen({ navigation }) {
  const { favorites, removeFavorite } = useContext(FavoriteContext);

const { darkMode } = useTheme(); // Grab theme

  // Theme-based colors
  const backgroundColor = darkMode ? '#121212' : '#fff';
  const textColor = darkMode ? '#eee' : '#222';
  const cardColor = darkMode ? '#1e1e1e' : '#f9f9f9';

  const [busStops, setBusStops] = useState([]);
  const [favoriteDetails, setFavoriteDetails] = useState([]);

  
  
const [showDonation, setShowDonation] = useState(false);

const [hydratedCodes, setHydratedCodes] = useState([]);


const handleViewRoute = async (serviceNo, selectedStop = null) => {
  if (!busStops || busStops.length === 0) {
    Alert.alert("Loading", "Bus stops data is still loading. Please try again.");
    return;
  }

 const response = await fetch("https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_routes.json");
const allRoutes = await response.json();
const routeData = allRoutes.filter(r => r.ServiceNo === serviceNo);

  if (!routeData || routeData.length === 0) {
    Alert.alert("Route not found", `Could not find stops for Service ${serviceNo}`);
    return;
  }

  console.log(`Route ${serviceNo}: Found ${routeData.length} route entries`);

  // Get unique stops per direction
  const direction1Stops = routeData.filter(r => r.Direction === 1);
  const direction2Stops = routeData.filter(r => r.Direction === 2);

  console.log(`Direction 1: ${direction1Stops.length} entries, Direction 2: ${direction2Stops.length} entries`);

  // Pick the direction with more stops (or use selectedStop to decide)
  let selectedDirection = direction1Stops;
  
  if (selectedStop && selectedStop.BusStopCode) {
    // Check which direction contains the selected stop
    const inDir1 = direction1Stops.some(s => s.BusStopCode === selectedStop.BusStopCode);
    const inDir2 = direction2Stops.some(s => s.BusStopCode === selectedStop.BusStopCode);
    
    if (inDir2 && !inDir1) {
      selectedDirection = direction2Stops;
      console.log(`Using direction 2 (contains selected stop)`);
    } else {
      console.log(`Using direction 1 (contains selected stop or default)`);
    }
  } else {
    // Default to direction with more stops
    selectedDirection = direction1Stops.length >= direction2Stops.length ? direction1Stops : direction2Stops;
    console.log(`Using direction ${selectedDirection === direction1Stops ? '1' : '2'} (more stops)`);
  }

  //Remove duplicates by BusStopCode and keep the one with lowest StopSequence
  const uniqueStopsMap = new Map();
  selectedDirection.forEach(stop => {
    const existing = uniqueStopsMap.get(stop.BusStopCode);
    if (!existing || stop.StopSequence < existing.StopSequence) {
      uniqueStopsMap.set(stop.BusStopCode, stop);
    }
  });

  const sorted = Array.from(uniqueStopsMap.values())
    .sort((a, b) => a.StopSequence - b.StopSequence);

  console.log(`Deduplicated: ${selectedDirection.length} → ${sorted.length} unique stops`);

  // Create stopMap and enrich with stop info
  const stopMap = new Map(busStops.map(s => [s.BusStopCode, s]));

  const fullStops = sorted
    .map((r) => {
      const stopDetails = stopMap.get(r.BusStopCode);
      return {
        ...r,
        ...stopDetails,
      };
    })
    .filter((s) => s.Latitude && s.Longitude);

  console.log(`Final stops with coordinates: ${fullStops.length}`);

  if (fullStops.length === 0) {
    Alert.alert("No stops found", `No valid stops found for Service ${serviceNo}`);
    return;
  }

  navigation.navigate('RouteDetailScreen', {
    serviceNo,
    stops: fullStops,
    currentStopCode: fullStops[0]?.BusStopCode,
  });
};


  useEffect(() => {
    const fetchStops = async () => {
      try {
        const res = await fetch("https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_stops.json");
        const all = await res.json();
        setBusStops(all);
      } catch (err) {
        console.error("Failed to fetch bus stops:", err);
      }
    };
    fetchStops();
  }, []);

  useEffect(() => {
    const detailed = busStops.filter(stop => favorites.includes(stop.BusStopCode));
    setFavoriteDetails(detailed);
  }, [favorites, busStops]);

  const renderItem = ({ item }) => (
    <FavoriteItem item={item} onRemove={removeFavorite} navigation={navigation}
    darkMode={darkMode} />
  );

  useFocusEffect(
   React.useCallback(() => {
     // re-derive details on focus
     setFavoriteDetails(prev =>
       busStops.filter(stop => favorites.includes(stop.BusStopCode))
     );
   }, [favorites, busStops])
 );
useFocusEffect(
  React.useCallback(() => {
    let isActive = true;
    (async () => {
      try {
        // 1) Try common keys first
        const candidateKeys = [
          'favorites',
          'favoriteStops',
          '@favorites',
          '@favoriteStops',
          '@FavoriteContext:favorites',
        ];
        for (const k of candidateKeys) {
          const raw = await AsyncStorage.getItem(k);
          const parsed = raw ? safeParse(raw) : null;
          if (Array.isArray(parsed) && parsed.length) {
            if (isActive) setHydratedCodes(parsed);
            return;
          }
        }

        // 2) Fallback: scan all keys and pick the first "fav*" key that has an array
        const allKeys = (await AsyncStorage.getAllKeys?.()) || [];
        const favLike = allKeys.filter((k) => /fav/i.test(k));
        for (const k of favLike) {
          const raw = await AsyncStorage.getItem(k);
          const parsed = raw ? safeParse(raw) : null;
          if (Array.isArray(parsed) && parsed.length) {
            if (isActive) setHydratedCodes(parsed);
            return;
          }
        }

        // 3) Nothing found
        if (isActive) setHydratedCodes([]);
      } catch {
        if (isActive) setHydratedCodes([]);
      }
    })();
    return () => { isActive = false; };
  }, [])
)

const codes = (favorites && favorites.length > 0) ? favorites : hydratedCodes;

// Show something immediately using codes, then enrich once busStops arrive
const listData =
  favoriteDetails.length > 0
    ? favoriteDetails
    : codes.map((code) => ({
        BusStopCode: code,
        Description: code, // placeholder until busStops fetched
      }));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}
     testID="favorites-screen-loaded">

      {/* Custom Header */}
      <View style={[styles.header, { backgroundColor }]}>
        {/* Back Button */}
        <TouchableOpacity
          style={styles.leftButton}
          onPress={() => navigation.navigate('Home')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}  // <-- 🔥 Makes it more tappable
        >
          <View style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </View>
        </TouchableOpacity>

        {/* Centered Title */}
        <View style={styles.titleWrapper}>
          <Text style={styles.headerEmoji}>❤️</Text>
          <Text style={[styles.headerText, { color: textColor }]}>Favorites</Text>
        </View>

        {/* Right Buttons */}
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={() =>
              navigation.navigate('SearchScreen', {
                handleSelectStop: (stop) =>
                  navigation.navigate('BusStopDetails', { stop }),

                //Use shared route handler here
                handleSelectService: (serviceNo) => handleViewRoute(serviceNo),
              })
            }
          >
            <Ionicons name="search" size={20} color="black" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.circleButton, { marginLeft: 8 }]}
            onPress={() => setShowDonation(true)}
          >
            <Image source={heartIcon} style={{ width: 20, height: 20 }} />
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN CONTENT - Always render FlatList */}
     <View testID="fav-list">
        <FlatList
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) => item.BusStopCode}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: textColor }]}>
                No favorites yet
              </Text>
              <Text style={[styles.emptySubtext, { color: textColor }]}>
                Add some bus stops to your favorites from the home screen
              </Text>
            </View>
          )}
        />
      </View>

      {/* Donation Modal */}
      <DonationModal
        visible={showDonation}
        onClose={() => setShowDonation(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  leftButton: {
    padding: 8,
  },
  titleWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  headerText: {
    fontSize: 18,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    padding: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 20,
  },
});