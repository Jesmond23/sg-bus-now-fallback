
import {
  Text,
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Image, Button, TouchableOpacity, Animated, Modal, Dimensions
} from 'react-native';
import React, { useState, useEffect, useRef, memo, useContext, useCallback } from 'react';
import { PanResponder } from 'react-native';
import { findNodeHandle } from 'react-native';

import {useTheme} from './ThemeContext';

import {
  scheduleBusReminder,
  cancelBusReminder,
  resyncRemindersForStop,
  hasReminder,
} from './Notifications';


import DonationModal from './DonationModal';
const heartIcon = require('./assets/icons/hearts.png');
//Favorites persist across different page
import { FavoriteContext } from './FavoriteContext';

import { useFocusEffect } from '@react-navigation/native';

import LTA_API_Key from './apikey';
import * as Location from 'expo-location';

//Pin points bus stop and buses and bus route

import MapView, { Marker, Polyline, Callout as RNMCallout, AnimatedRegion, PROVIDER_GOOGLE } from 'react-native-maps';


//Unit Test
const isJest = !!process.env.JEST_WORKER_ID;

const Callout =
  isJest || Platform.OS === 'web'
    ? React.forwardRef((props, ref) => <View ref={ref} {...props}>{props.children}</View>)
    : (RNMCallout || MapView.Callout || View);

import { WebView } from 'react-native-webview';
import { Picker } from '@react-native-picker/picker';

//Save state of pin point display
import AsyncStorage from '@react-native-async-storage/async-storage';

//Search bar
import Autocomplete from 'react-native-autocomplete-input';

import { SafeAreaView } from 'react-native-safe-area-context';

import { Platform, StatusBar } from 'react-native';

//Bus icon
import SingleDeckIcon from './assets/icons/single_deck.png';
import DoubleDeckIcon from './assets/icons/double_deck.png';
import BendyBusIcon from './assets/icons/bendy_bus.png';

//Navigation
import { useNavigation } from '@react-navigation/native';

import { Ionicons } from '@expo/vector-icons';

import * as Haptics from 'expo-haptics';

//Animation for loading
import { Video } from 'expo-av';

import { LayoutAnimation, UIManager} from 'react-native';


import { AppState } from 'react-native';



function usePolling(fn, ms) {
  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;
      let appState = AppState.currentState;

      const sub = AppState.addEventListener('change', (s) => {
        appState = s;
      });

      (async () => { if (mounted) await fn(); })();

      const id = setInterval(async () => {
        if (!mounted) return;
        if (appState !== 'active') return;
        await fn();
      }, ms);

      return () => {
        mounted = false;
        clearInterval(id);
        // New removal pattern:
        sub?.remove?.();
      };
    }, [fn, ms])
  );
}


import Constants from 'expo-constants';
const isExpoGo = Constants.appOwnership === 'expo';


// iOS in EAS build / Dev Client => Google
const providerProps = Platform.OS === 'android' 
  ? { provider: PROVIDER_GOOGLE }
  : {}; // Use Apple Maps on iOS (including Expo Go)

  
  if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
  
  /* Bus marker for Leaflet*/
  const busPng = require('./assets/bus2.png');

const ROW_HEIGHT = 80;



// const ROUTES_JSON_URL = 'https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/routes.json';
const GEOJSON_URL = 'https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/routes.json';


let cachedRouteGeoJSON = null;

//After loading the GeoJSON to see all available routes
const loadRouteGeoJSON = async () => {
  if (!cachedRouteGeoJSON) {
    const response = await fetch(GEOJSON_URL);
    const data = await response.json();
    
    // Get all unique service numbers
    const availableRoutes = [...new Set(data.features?.map(f => f.properties.ServiceNo))].sort();
    console.log("Available routes in GeoJSON:", availableRoutes);
    
    cachedRouteGeoJSON = data;
    console.log("Loaded GeoJSON:", data.features?.length);
  }
  return cachedRouteGeoJSON;
};



//Border color for individual cards to indicate capacity for bus serivce
const getBorderColor = (load) => {
  switch (load) {
    case 'SEA':
      return 'green'; // Seats Available
    case 'SDA':
      return 'orange'; // Standing Available
    case 'LSD':
      return 'red'; // Limited Standing / Crowded
    default:
      return 'gray'; // Unknown
  }
};


//Show load meter of bus services
const getLoadWidth = (load) => {
    switch (load) {
      case 'SEA': return '25%';
      case 'SDA': return '60%';
      case 'LSD': return '100%';
      default: return '0%';
    }
  };
  

//Convert time into readable format
const getMinutesFromNow = (timestamp) => {
  if (!timestamp) return 0; 
  const arrival = new Date(timestamp).getTime();
  const now = Date.now();
  const diffInMs = arrival - now;
  const diffInMin = Math.max(0, Math.floor(diffInMs / 60000));
  return diffInMin;
};



//Display the routes of bus services in view route
const RouteStopsDisplay = ({ stops,
  selectedStop,
  onSelectStop,
  flatListRef,
  filteredStops,
  filteredServices,
  handleSelectService,
  textColor,
   darkMode  }) => {
  if (!stops || stops.length === 0) {
    return (
      <View style={[styles.routeContainer, { backgroundColor: darkMode ? '#2d1e25' : 'white' }]}>

        <Text style={[styles.noRouteText, { color : textColor }]}>No route data available</Text>
      </View>
    );
  }

  return (
 <View style={[styles.routeContainer, { backgroundColor: darkMode ? '#2d1e25' : 'white' }]}>
 <View style={{
    backgroundColor: darkMode ? '#3a2e33' : '#f0f0f0',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10
  }}>
    <Text style={[styles.routeHeader, { color : textColor }]}>
      Route to: {stops.length}. {stops[stops.length - 1]?.Description || 'Destination Unknown'} (Direction {stops[0]?.Direction})
    </Text>
    <Text style={[styles.routeSubHeader, { color : textColor }]}>
      {stops.length} stops
    </Text>
    </View>

    <FlatList
     ref={flatListRef}
     data={
  (filteredStops.length > 0 || filteredServices.length > 0)
    ? [
        ...filteredStops,
        ...filteredServices.map(svc => ({ type: 'service', ServiceNo: svc }))
      ]
    : stops
}
      keyExtractor={(item, index) =>
        item.BusStopCode ? `${item.BusStopCode}-${index}` : `svc-${item.ServiceNo}-${index}`
      }
      renderItem={({ item, index }) => {
        if (item.type === 'service') {
          return (
            <TouchableOpacity
              onPress={() => handleSelectService(item.ServiceNo)}
              style={styles.stopItem}
            >
              <Text style={[styles.stopName, { color : textColor }]}>🚌 View Route for Service {item.ServiceNo}</Text>
            </TouchableOpacity>
          );
        }

        const isCurrent = item.BusStopCode === selectedStop?.BusStopCode;
        const hasCoords = item.Latitude && item.Longitude;
        
        // Use array index + 1 for stop numbering
        const stopNumber = index + 1;

        return (
          <TouchableOpacity
           onPress={() => hasCoords && onSelectStop(item)}
              style={[
    styles.stopItem, // Static base layout (e.g., padding, radius)

    {
      backgroundColor: darkMode ? '#1c1c1e' : '#fff',
      borderColor: darkMode ? '#333' : '#ddd',
      borderWidth: 1,
      borderBottomColor: darkMode ? '#333' : '#eee',
    },

    isCurrent && {
      backgroundColor: darkMode ? '#4b4453' : '#e3f2fd',
      borderLeftWidth: 4,
      borderLeftColor: darkMode ? '#b388ff' : '#2196f3',
    },

    !hasCoords && styles.disabledStop,
  ]}
          >
            <View style={styles.stopInfo}>
              <Text style={[styles.stopNumber, { color : textColor }]}>{stopNumber}</Text>
              <View style={styles.stopDetails}>
                <Text style={[styles.stopName, isCurrent && styles.currentStopText, { color: textColor }]}>
                  {item.Description}
                </Text>
                <Text style={[styles.stopCode, {color: textColor } ]}>
                  {item.BusStopCode} • {item.RoadName}
                </Text>
              </View>
            </View>
            {isCurrent && <Text style={styles.currentIndicator}>📍</Text>}
            {!hasCoords && <Text style={[styles.noLocationIcon, { color : textColor }]}>❌</Text>}
          </TouchableOpacity>
        );
      }}
    getItemLayout={(_, index) => ({
  length: ROW_HEIGHT,
  offset: ROW_HEIGHT * index,
  index,
})}

      showsVerticalScrollIndicator={true}
      style={styles.routeList}
    />
  </View>
);
}



//Fetch bus route
const LTA_JSON_URL = "https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_routes.json";

let cachedRoutes = null;

const ROUTES_JSON_URL = 'https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_routes.json';

const fetchBusRoute = async (serviceNo) => {
  try {
    if (!cachedRoutes) {
      const response = await fetch(ROUTES_JSON_URL);
      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Expected array in route data file");
      }

      cachedRoutes = data;
      console.log("Cached bus routes loaded:", cachedRoutes.length);
    }

    const matchingRoutes = cachedRoutes
      .filter(r => r.ServiceNo === serviceNo)
      .sort((a, b) => a.StopSequence - b.StopSequence);

    console.log(`Found ${matchingRoutes.length} stops for route ${serviceNo}`);
    return matchingRoutes;
  } catch (err) {
    console.error("Failed to fetch cached route for", serviceNo, err);
    return [];
  }
};

async function fetchWithRetry(url, options = {}, retries = 2, backoffMs = 600) {
  try {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const serverDate = res.headers?.get?.('Date');
    const serverNow = serverDate ? Date.parse(serverDate) : Date.now();
    const json = await res.json();
    return { json, serverNow };
  } catch (e) {
    if (retries <= 0) throw e;
    await new Promise(r => setTimeout(r, backoffMs));
    return fetchWithRetry(url, options, retries - 1, backoffMs * 2);
  }
}


//Nearby stop pin icon
import pinOffIcon from './assets/pin-off.png';
import pinOnIcon from './assets/pin-on.png';



export default function HomeScreen() {
  const [busArrival, setBusArrival] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nearestStop, setNearestStop] = useState(null);
  const [showBusMarker, setShowBusMarker] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [busStops, setBusStops] = useState([]);
  const [selectedStop, setSelectedStop] = useState(null);
  const [nearbyStops, setNearbyStops] = useState([]);

const [showDonation, setShowDonation] = useState(false);
//Show bus stops where map is currently
const [mapRegion, setMapRegion] = useState(null);

const [shouldScrollToSelectedStop, setShouldScrollToSelectedStop] = useState(false);
const [flatListReady, setFlatListReady] = useState(false);


//Detail screen with mock/real data
const goToDetails = (stop) => {
  navigation.navigate('BusStopDetails', {
    stop,
    preview: { useMockData, mockMode, mockCenter }, // pass all preview flags
  });
};


const busMarkerRef = useRef(null);

//Last location reference for go to my location
const locSubRef = useRef(null);

// start on focus, stop on blur
useFocusEffect(
  React.useCallback(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      // use last known instantly (no lag)
      const last = await Location.getLastKnownPositionAsync();
      if (last?.coords) {
        setUserLocation({ latitude: last.coords.latitude, longitude: last.coords.longitude });
      }

      // keep GPS warm with a low-cost watcher
      locSubRef.current?.remove?.();
      locSubRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced, // good battery vs. speed
          timeInterval: 10000,                  // every ~10s
          distanceInterval: 25,                 // or when moved ~25m
          mayShowUserSettingsDialog: true,
        },
        ({ coords }) => {
          setUserLocation({ latitude: coords.latitude, longitude: coords.longitude });
        }
      );
    })();

    return () => locSubRef.current?.remove?.();
  }, [])
);


//Alert for bus arrival
const [activeReminders, setActiveReminders] = useState({}); 

const keyFor = (stopCode, serviceNo, slot) => `${stopCode}::${serviceNo}::${slot}`;

//Fetch arrival 30 seconds
const arrivalCacheRef = useRef({});
const lastReqIdRef = useRef(0);
const currentAbortRef = useRef(null);

useEffect(() => {
  (async () => {
    if (!selectedStop?.BusStopCode || !Array.isArray(busArrival)) return;
    const map = {};
    for (const svc of busArrival) {
      for (const slot of [1, 2, 3]) {
        const k = keyFor(selectedStop.BusStopCode, svc.ServiceNo, slot);
        map[k] = await hasReminder({ stopCode: selectedStop.BusStopCode, serviceNo: svc.ServiceNo, slot });
      }
    }
    setActiveReminders(map);
  })();
}, [selectedStop?.BusStopCode, busArrival]);



//Display bus service card for upcoming arrivals
const BusServiceCard =  memo(({ service, parentStop, onSelect, onViewRoute, textColor, expandedCardColor, serviceHeaderColor, serviceTextColor, darkMode }) => (
  <View style={[styles.busCardGroup, { backgroundColor : expandedCardColor }]}>
 <TouchableOpacity onPress={() => onViewRoute(service.ServiceNo)}>
<View style={[styles.serviceHeader, { backgroundColor: serviceHeaderColor }]}>
  <Text style={[styles.serviceNo, { color: serviceTextColor }]}> Service {service.ServiceNo}</Text>
  <Text style={[styles.serviceLink, { color: serviceTextColor }]}>View Route</Text>
</View>
</TouchableOpacity>
    <View style={styles.arrivalRow}>
   {renderBusArrival({
    bus: service.NextBus,
    label: '1st',
    stopDesc: parentStop.Description,
    stopCode: parentStop.BusStopCode,
    serviceNo: service.ServiceNo,
    slot: 1,
    onPress: () => onSelect({ ...service.NextBus, ServiceNo: service.ServiceNo }),
    textColor,
    darkMode,
  })}
 {renderBusArrival({
    bus: service.NextBus2,
    label: '2nd',
    stopCode: parentStop.BusStopCode,
    stopDesc: parentStop.Description,
    serviceNo: service.ServiceNo,
    slot: 2,
    onPress: () => onSelect({ ...service.NextBus2, ServiceNo: service.ServiceNo }),
    textColor,
    darkMode,
  })}
 {renderBusArrival({
    bus: service.NextBus3,
    label: '3rd',
    stopCode: parentStop.BusStopCode,
    stopDesc: parentStop.Description,
    serviceNo: service.ServiceNo,
    slot: 3,
    onPress: () => onSelect({ ...service.NextBus3, ServiceNo: service.ServiceNo }),
    textColor,
    darkMode,
  })}

    </View>
  </View>
), (prev, next) => {
  const s1 = prev.service;
  const s2 = next.service;

  return (
    s1.ServiceNo === s2.ServiceNo &&
    s1.NextBus?.EstimatedArrival === s2.NextBus?.EstimatedArrival &&
    s1.NextBus2?.EstimatedArrival === s2.NextBus2?.EstimatedArrival &&
    s1.NextBus3?.EstimatedArrival === s2.NextBus3?.EstimatedArrival
  );
});

  const isInSingapore = (lat, lng) => {
    return lat >= 1.16 && lat <= 1.47 && lng >= 103.6 && lng <= 104.0;
  };

const BusIcon = ({ type, load }) => {
  const icon =
    type === 'SD' ? SingleDeckIcon :
    type === 'DD' ? DoubleDeckIcon :
    type === 'BD' ? BendyBusIcon :
    null;

  

  if (!icon) return null;

  return (
    <View style={{ 

      padding: 4, 
      alignItems: 'center', 
      justifyContent: 'center',
      marginVertical: 4,
    }}>
      <Image source={icon} style={{ width: 40, height: 40, resizeMode: 'contain' }} />
    </View>
  );
};


const renderBusArrival = ({
  bus,
  label = '',
  stopCode,
  stopDesc,
  serviceNo,
  slot,
  onPress,             
  textColor = 'black',
  darkMode = false,
}) => {
  if (!bus) return null;

  const loadColor = getBorderColor(bus.Load);
 const k = keyFor(stopCode, serviceNo, slot);

  return (
    <TouchableOpacity onPress={onPress} disabled={!onPress}>
      <View
        style={[
          styles.busSegment,
          {
            borderColor: loadColor,
            backgroundColor: darkMode ? '#2a2326' : 'white',
          },
        ]}
      >
        <Text style={[styles.timeLabel, { color: textColor }]}>{label}</Text>

        <BusIcon type={bus.Type} load={bus.Load} />

        <Text style={[styles.timing, { color: textColor }]}>
          {getMinutesFromNow(bus.EstimatedArrival)} min
        </Text>

        {/* Reminder toggle — now uses stop/service context, no 'item'/'service' leakage */}
        <Ionicons
    name={activeReminders[k] ? 'notifications' : 'notifications-outline'}
    size={20}
    color={activeReminders[k] ? 'gold' : textColor}
    onPress={async () => {
      const etaISO = bus.EstimatedArrival;
      const leadMinutes = 5;
      if (activeReminders[k]) {
       await cancelBusReminder({ stopCode, serviceNo, slot });
        setActiveReminders(prev => { const next = { ...prev }; delete next[k]; return next; });
      } else {
        try {
         await scheduleBusReminder({ stopCode, stopDesc, serviceNo, slot, etaISO, leadMinutes });
          setActiveReminders(prev => ({ ...prev, [k]: true }));
        } catch (e) {
          alert(e.message || 'Unable to schedule notification');
        }
      }
    }}
  />

        {/* capacity bar */}
        <View
          style={{
            width: '60%',
            height: 6,
            backgroundColor: '#ccc',
            borderRadius: 4,
            marginTop: 2,
            marginBottom: 4,
            alignSelf: 'center',
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: getLoadWidth(bus.Load),
              height: '100%',
              backgroundColor: loadColor,
              borderRadius: 4,
            }}
          />
        </View>

        {bus.Feature === 'WAB' && <Text style={[styles.access, { color: textColor }]}>♿</Text>}
      </View>
    </TouchableOpacity>
  );
};


// keep track of "current" zoom
const currentZoomRef = useRef(15);


const fitRouteNextRef = useRef(false);

// Build "live bus" markers from the current arrivals at the selected stop
function getBusPositionsFromArrivals(arrivals) {
  if (!Array.isArray(arrivals)) return [];
  const out = [];
  const now = Date.now();

  const pushIfValid = (svc, slot, b) => {
    const lat = parseFloat(b?.Latitude);
    const lng = parseFloat(b?.Longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    out.push({
      id: `${svc.ServiceNo}-${slot}`,      // stable per service+slot which matches per slot reminder
      service: svc.ServiceNo,
      slot,                                // 1|2|3
      lat, lng,
      heading: Number(b?.Bearing) || 0,    // Bearing is often present, ok if 0
      ts: now,
    });
  };

  for (const svc of arrivals) {
    if (svc?.NextBus)  pushIfValid(svc, 1, svc.NextBus);
    if (svc?.NextBus2) pushIfValid(svc, 2, svc.NextBus2);
    if (svc?.NextBus3) pushIfValid(svc, 3, svc.NextBus3);
  }
  return out;
}



const [buses, setBuses] = useState([]);
useEffect(() => {
  setBuses(getBusPositionsFromArrivals(busArrival));
}, [busArrival]);

// Separate 30s polling hook to get bus marker position
const fetchBusPositions = useCallback(async () => {
  setBuses(getBusPositionsFromArrivals(busArrival));
}, [busArrival]);

usePolling(fetchBusPositions, 30000); 


//Theme 
const { darkMode } = useTheme();
const backgroundColor = darkMode ? 'black' : 'white';
const textColor = darkMode ? 'white' : 'black';


const expandedCardColor = darkMode ? '#2d1e25' : '#f5f5f5';
const serviceHeaderColor = darkMode ? '#3a3a3a' : '#e6f0ff';

const serviceTextColor = darkMode ? '#ccc' : 'black';


// helper to resync (safe no-op if Notifications file isn’t wired yet)
async function safeResync({ stop, services }) {
  try {
    await resyncRemindersForStop({
      stopCode: stop.BusStopCode,
      stopDesc: stop.Description,
      services,
    });
  } catch (e) {
    // non-fatal
  }
}


const stopRefs = useRef({});
const scrollToStop = (stop) => {
  if (!stop) return;

  // 1) Pixel-perfect offset using measured layout
  const measured = nearbyRowLayouts.current[stop.BusStopCode];
  if (measured && nearbyListRef.current?.scrollToOffset) {
    const HEADER_OFFSET = 0; // raise if you keep any sticky header above the list
    const target = Math.max(0, measured.y - HEADER_OFFSET);
    nearbyListRef.current.scrollToOffset({ offset: target, animated: true });

    setHighlightedStopCode(stop.BusStopCode);
    setTimeout(() => setHighlightedStopCode(null), 1500);
    setShouldScrollToSelectedStop(false);
    return;
  }

  //Fallback to index-based (for first render before onLayout fires)
  const index = nearbyStops.findIndex(s => s.BusStopCode === stop.BusStopCode);
  if (index >= 0) {
    // prime scroll roughly near the row to encourage measurement
    const approx = Math.max(0, index - 1) * NEARBY_ROW_HEIGHT;
    if (nearbyListRef.current?.scrollToOffset) {
      nearbyListRef.current.scrollToOffset({ offset: approx, animated: true });
    }

    setTimeout(() => {
      if (nearbyListRef.current?.scrollToIndex) {
        nearbyListRef.current.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0, 
        });
      }
      // try Pixel-perfect again after the list relayouts
      setTimeout(() => {
        const again = nearbyRowLayouts.current[stop.BusStopCode];
        if (again && nearbyListRef.current?.scrollToOffset) {
          const HEADER_OFFSET = 0;
          nearbyListRef.current.scrollToOffset({
            offset: Math.max(0, again.y - HEADER_OFFSET),
            animated: true,
          });
        }
      }, 120);
    }, 80);

    setHighlightedStopCode(stop.BusStopCode);
    setTimeout(() => setHighlightedStopCode(null), 1500);
    setShouldScrollToSelectedStop(false);
  }
};


const [initialLoading, setInitialLoading] = useState(true); // ← new


const [highlightedStopCode, setHighlightedStopCode] = useState(null);

//Initialize app loading and load all bus stops with optimization reduce delay
useEffect(() => {
  const initApp = async () => {
    const MIN_LOAD_DURATION = 2000;
    const start = Date.now();
    let fatalError = null;

    try {
const allStops = await fetchAllBusStops();
await initializeLocation(allStops); 
    } catch (err) {
      console.warn("Initialization failed:", err.message);
      fatalError = err.message;
    }

    const elapsed = Date.now() - start;
    const waitTime = Math.max(0, MIN_LOAD_DURATION - elapsed);

    setTimeout(() => {
      if (fatalError) setError(fatalError);
      setInitialLoading(false);
    }, waitTime);
  };

  initApp();
}, []);


//Get user location
useEffect(() => {
  if (userLocation && !mapRegion) {
    setMapRegion({
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      latitudeDelta: 0.005,  // default zoomed in
      longitudeDelta: 0.005,
    });
  }
}, [userLocation]);

//Animate route view
  const screenHeight = Dimensions.get('window').height;
const slideAnim = useRef(new Animated.Value(screenHeight)).current;

//Swipe gesture to close route view
const panResponder = useRef(
  PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) => {
      return gestureState.dy > 10; // begin pan on downward gesture
    },
    onPanResponderMove: (_, gestureState) => {
      if (gestureState.dy > 0) {
        slideAnim.setValue(screenHeight * 0.6 + gestureState.dy);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dy > 100) {
        closeRouteView(); // Swipe-down close logic
      } else {
        Animated.spring(slideAnim, {
          toValue: screenHeight * 0.4,
          useNativeDriver: false,
        }).start();
      }
    },
  })
).current;


const closeRouteView = () => {
  Animated.timing(slideAnim, {
    toValue: screenHeight,
    duration: 300,
    useNativeDriver: false,
  }).start(() => {
    setViewingRoute(false);
    setRouteStops([]);
    setRouteCoords([]);
    setViewingService(null);

    setSelectedStop(null); // Reset selected stop

    setTimeout(() => {
      setShouldScrollToSelectedStop(false); // skip scroll trigger
    }, 200);
  });
};


//Scroll to selected stop in nearby stop list
useEffect(() => {
  if (
    shouldScrollToSelectedStop &&
    flatListReady &&
    selectedStop &&
    nearbyListRef.current
  ) {
    const index = nearbyStops.findIndex(
      (s) => s.BusStopCode === selectedStop.BusStopCode
    );

    if (index !== -1 && index < nearbyStops.length) {
      handleSelectStop(selectedStop); // Expand first

      setTimeout(() => {
        nearbyListRef.current?.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0,
        });

        setHighlightedStopCode(selectedStop.BusStopCode);
        setTimeout(() => setHighlightedStopCode(null), 1500);

        setShouldScrollToSelectedStop(false);
        setFlatListReady(false);
      }, 300);
    }
  }
}, [shouldScrollToSelectedStop, flatListReady, nearbyStops, selectedStop]);



const fadeAnim = useRef(new Animated.Value(0)).current;

useEffect(() => {
  if (loading) {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  } else {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }
}, [loading]);


//Search for bus routes from cache to optimize app and reduce relay
useEffect(() => {
  const preloadRoutes = async () => {
    if (!cachedRoutes) {
    try {
  const raw = await AsyncStorage.getItem('cachedRoutes');
  const cachedRoutes = raw ? JSON.parse(raw) : [];
  console.log(
    "Preloaded cachedRoutes:",
    Array.isArray(cachedRoutes) ? cachedRoutes.length : 0
  );
} catch (err) {
  console.error("Failed to preload cachedRoutes:", err);
}
    }
  };

  preloadRoutes();
}, []);


  // Initialize busLocation as null, will be set dynamically
const [busLocations, setBusLocations] = useState({});


  // Nearby bus stops from current location
  const getNearbyBusStops = (lat, lng, allStops, radius = 1000) => {
    return allStops.filter((stop) => {
      const dist = getDistance(lat, lng, stop.Latitude, stop.Longitude);
      return dist <= radius;
    });
  };

  //Nearby bus stops
  const [showNearbyPins, setShowNearbyPins] = useState(false);

//Bus routes and bus stops
  const [routeStops, setRouteStops] = useState([]);
const [viewingRoute, setViewingRoute] = useState(false);

const [routeCoords, setRouteCoords] = useState([]);


//Favourite button
const [favoriteStops, setFavoriteStops] = useState([]);


const [lastUpdated, setLastUpdated] = useState(null);

//Favorites persist across different pages
const { favorites, toggleFavorite } = useContext(FavoriteContext);


//Expansion Animation and heart bounce
const nearbyListRef = useRef(null);

const nearbyRowLayouts = useRef({});
const NEARBY_ROW_HEIGHT = 80; // collapsed height guess for fallbacks

const scaleAnims = useRef({});

useFocusEffect(
  useCallback(() => {
    const loadFavorites = async () => {
      const stored = JSON.parse(await AsyncStorage.getItem('favorites')) || [];
      setFavoriteStops(stored);
    };
    loadFavorites();
  }, []) // no need to depend on favorites — this ensures it always runs on focus
);


//Fetch bus arrival for multiple stops
const [multiStopArrivals, setMultiStopArrivals] = useState({});

const [expandedStopCode, setExpandedStopCode] = useState(null);


const [viewingService, setViewingService] = useState(null);


const [filteredServices, setFilteredServices] = useState([]);

const [filteredStops, setFilteredStops] = useState([]);

//Fetch bus arrivals for nearby stop list
const fetchArrivalsForNearbyStops = async (stops) => {
  if (!stops || stops.length === 0) return;

  // Mock nearby so nearby stop lists populate without hitting the network
   if (useMockData) {
    const makeMock = () => ([
      {
        ServiceNo: "190",
        Operator: "SMRT",
        NextBus: {
          EstimatedArrival: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
          Type: "DD", Load: "SDA", Feature: "WAB",
          Latitude: "1.3812", Longitude: "103.7649",
        },
        NextBus2: {
          EstimatedArrival: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
          Type: "SD", Load: "SEA", Feature: "",
        },
        NextBus3: {
          EstimatedArrival: new Date(Date.now() + 17 * 60 * 1000).toISOString(),
          Type: "BD", Load: "LSD", Feature: "WAB",
        },
      },
      {
        ServiceNo: "960",
        Operator: "SMRT",
        NextBus: {
          EstimatedArrival: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          Type: "SD", Load: "SDA", Feature: "",
          Latitude: "1.3402", Longitude: "103.7421",
        },
        NextBus2: {
          EstimatedArrival: new Date(Date.now() + 12 * 60 * 1000).toISOString(),
          Type: "DD", Load: "SEA", Feature: "WAB",
        },
        NextBus3: {
          EstimatedArrival: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
          Type: "BD", Load: "LSD", Feature: "",
        },
      },
    ]);

    const arrivalMap = {};
    stops.slice(0, 15).forEach((stop) => {
      arrivalMap[stop.BusStopCode] = makeMock();
    });

    setMultiStopArrivals((prev) => ({ ...prev, ...arrivalMap }));
    return; //stop here in mock mode
  }

  // Real API path
  const fetchPromises = stops.slice(0, 15).map(async (stop) => {
    try {
      const res = await fetch(
        `https://datamall2.mytransport.sg/ltaodataservice/v3/BusArrival?BusStopCode=${stop.BusStopCode}`,
        { headers: { AccountKey: LTA_API_Key, accept: 'application/json' } }
      );
      const data = await res.json();
      return { code: stop.BusStopCode, data: data.Services || [] };
    } catch (err) {
      console.warn(`Failed for ${stop.BusStopCode}`, err);
      return { code: stop.BusStopCode, data: [] };
    }
  });

  const results = await Promise.all(fetchPromises);
  const arrivalMapReal = {};
  results.forEach(({ code, data }) => { arrivalMapReal[code] = data; });
  setMultiStopArrivals((prev) => ({ ...prev, ...arrivalMapReal }));
};


//Fetch bus arrivals for nearby stops in parts to optimize loading of app
useEffect(() => {
  if (nearbyStops.length > 0) {
    // Fetch 5 first
    fetchArrivalsForNearbyStops(nearbyStops.slice(0, 5));

    // Defer rest after a short delay
    setTimeout(() => {
      fetchArrivalsForNearbyStops(nearbyStops.slice(5, 15));
    }, 300); // small delay
  }
}, [nearbyStops]);

const navigation = useNavigation();

const markerRefs = useRef({});

//Handle viewing route of selected bus
// View route and draw curved line if GeoJSON available
const handleViewRoute = async (serviceNo) => {
  console.log("🧭 Viewing route for:", serviceNo);
  setViewingRoute(true);
  setShowNearbyPins(false);

  // Use the cached fetchBusRoute
  const fetchedStops = await fetchBusRoute(serviceNo);
  console.log(" Raw route stops:", fetchedStops.length, "stops");

  if (!fetchedStops || fetchedStops.length === 0) {
    setRouteStops([]);
    setRouteCoords([]);
    return;
  }

  // Group by direction
  const grouped = {};
  for (let r of fetchedStops) {
    const key = `${r.Direction}-${r.OriginCode}-${r.DestinationCode}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(r);
  }

  // Debug: Show what routes is found
  console.log("Grouped routes:", Object.keys(grouped));
  for (const [key, stops] of Object.entries(grouped)) {
    console.log(`  Route ${key}: ${stops.length} stops`);
  }

  let bestRoute = null;
  let maxStops = 0;
  for (const [key, stops] of Object.entries(grouped)) {
    if (stops.length > maxStops) {
      maxStops = stops.length;
      bestRoute = stops;
    }
  }

  // Try to find route with selected stop
  if (selectedStop && selectedStop.BusStopCode) {
    for (const [key, stops] of Object.entries(grouped)) {
      if (stops.some(s => s.BusStopCode === selectedStop.BusStopCode)) {
        bestRoute = stops;
        console.log(`Using route with selected stop: ${key}`);
        break;
      }
    }
  }

  if (!bestRoute) {
    console.log("No suitable route found");
    setRouteStops([]);
    setRouteCoords([]);
    return;
  }

  const sortedRoute = bestRoute.sort((a, b) => a.StopSequence - b.StopSequence);
  
  // Load GeoJSON
const routeGeo = await loadRouteGeoJSON();


  console.log("Searching for GeoJSON feature:", {
    serviceNo,
    direction: bestRoute[0]?.Direction,
    totalFeatures: routeGeo?.features?.length || 0,
  });

  // Optimized stop mapping
  const stopMap = new Map(busStops.map(s => [s.BusStopCode, s]));
  const validStops = sortedRoute
    .map((r) => {
      const stop = stopMap.get(r.BusStopCode);
      if (!stop) return null;
      return {
        ...r,
        Latitude: stop.Latitude,
        Longitude: stop.Longitude,
        Description: stop.Description || r.BusStopCode,
        RoadName: stop.RoadName || '',
      };
    })
    .filter(Boolean);

  console.log(`Setting ${validStops.length} valid stops for route ${serviceNo}`);
  setRouteStops(validStops);

  // Find matching GeoJSON feature
const dir = bestRoute[0]?.Direction;
const origin = bestRoute[0]?.OriginCode;
const destination = bestRoute[0]?.DestinationCode;

console.log("Matching against GeoJSON using:", {
  serviceNo,
  direction: dir,
  origin,
  destination,
});


// Check what direction is the bus service
console.log("Target direction:", dir, typeof dir);

const routeFeatures = routeGeo?.features?.filter(f => f.properties.ServiceNo === serviceNo);
console.log(`Route ${serviceNo} features found:`, routeFeatures?.length);


let geoFeature = null;
if (routeFeatures && routeFeatures.length > 0) {
  // First try to find exact direction match
  geoFeature = routeFeatures.find(f => f.properties.Direction == dir);
  
  if (!geoFeature) {
    console.log(`No Direction ${dir} found, using available direction`);
    
    // If no exact direction match, choose the pattern with most coordinates
    geoFeature = routeFeatures.reduce((best, current) => {
      const currentLength = current.geometry?.coordinates?.length || 0;
      const bestLength = best?.geometry?.coordinates?.length || 0;
      return currentLength > bestLength ? current : best;
    }, null);
    
    console.log(`Using Direction ${geoFeature?.properties.Direction}, Pattern ${geoFeature?.properties.pattern} with ${geoFeature?.geometry?.coordinates?.length} coordinates`);
  } else {
    console.log(`Found exact Direction ${dir} match`);
  }
}

if (geoFeature && geoFeature.geometry?.coordinates) {
  let curvedCoords = geoFeature.geometry.coordinates.map(([lng, lat]) => ({
    latitude: lat,
    longitude: lng,
  }));
  
  // If using opposite direction data, reverse the coordinates
  if (geoFeature.properties.Direction != dir) {
    curvedCoords = curvedCoords.reverse();
    console.log("Reversed route coordinates for opposite direction");
  }
  
  console.log("Using GeoJSON curved route:", curvedCoords.length, "points");
  setRouteCoords(curvedCoords);
 if (useLeafletFallback) {
    // If the route is already on the map, instantly fit it again:
    if (routeCoords.length > 1) {
      webviewRef.current?.postMessage(JSON.stringify({ cmd: 'fitRoute' }));
    } else {
      // first time: let the effect auto-fit via fitRouteNextRef
      fitRouteNextRef.current = true;
    }
  } else {
    // React Native Maps path unchanged
    if (routeCoords.length > 1) {
      mapRef.current?.fitToCoordinates(routeCoords, {
        edgePadding: { top: 80, right: 50, bottom: 80, left: 50 },
        animated: true,
      });
    }
  }
} else {
  // fallback to straight line routes
  const fallbackCoords = validStops.map(s => ({
    latitude: +s.Latitude, longitude: +s.Longitude,
  }));
  setRouteCoords(fallbackCoords);

  if (useLeafletFallback) {
    //Same logic as above
    fitRouteNextRef.current = true;              
  } else {
    setTimeout(() => {
          //Fall back to straight line routes
      mapRef.current?.fitToCoordinates(fallbackCoords, {
        edgePadding: { top: 80, right: 50, bottom: 80, left: 50 },
        animated: true,
      });
    }, 80);
  }
}
}



useEffect(() => {
  console.log("routeCoords:", routeCoords);
}, [routeStops]);


//Highlight selected stop from Flatlist for routes
const handleSelectStopFromMap = (stop, index) => {
  setSelectedStop(stop);
  setViewingService(null);
  setShowBusMarker(false);

  // Recompute nearby around the selected stop
  recomputeNearbyAroundStop(stop, busStops, setNearbyStops);
  setShowNearbyPins?.(true);

  // center + open
  focusStopOnMap(stop, { zoom: 16, open: true, preserveZoom: false });

  // scroll route list to selected stop from map
  setTimeout(() => {
    const stopIndex = routeStops.findIndex(s => s.BusStopCode === stop.BusStopCode);
    if (routeListRef.current && stopIndex >= 0 && stopIndex < routeStops.length) {
      routeListRef.current.scrollToIndex({ index: stopIndex, animated: true });
    }
  }, 100);
};


// Keep separate refresh function for manual data updates
const refreshArrivalData = () => {
  if (selectedStop) {
    setLoading(true);
    fetchArrivalForStop(selectedStop);
  }
};

// onSelectStop from nearby stop list function to match handleSelectStopFromMap behavior
const onSelectStopFromList = (stop) => {
  const isSameStop = selectedStop?.BusStopCode === stop.BusStopCode;

  setSelectedStop(stop);
  setViewingService(null);
  setShowBusMarker(false);

  // Recompute nearby around the selected stop
  recomputeNearbyAroundStop(stop, busStops, setNearbyStops);
  setShowNearbyPins?.(true);

  // center + open (even if same stop, ensure callout/popup is open)
  focusStopOnMap(stop, { zoom: 16, open: true, preserveZoom: false });

  // keep route list scroll
  const stopIndex = routeStops.findIndex(s => s.BusStopCode === stop.BusStopCode);
  if (routeListRef.current && stopIndex >= 0 && stopIndex < routeStops.length) {
    routeListRef.current.scrollToIndex({ index: stopIndex, animated: true });
  }
};


//View all nearby bus stops on the map where it is currently in view
const [stopsInView, setStopsInView] = useState([]);

// Recompute when mapRegion or busStops change
useEffect(() => {
  if (!mapRegion || busStops.length === 0) return;

  const { latitude, longitude, latitudeDelta, longitudeDelta } = mapRegion;
  const minLat = latitude - latitudeDelta / 2;
  const maxLat = latitude + latitudeDelta / 2;
  const minLng = longitude - longitudeDelta / 2;
  const maxLng = longitude + longitudeDelta / 2;

  const inView = busStops.filter((s) => {
    const lat = Number(s.Latitude);
    const lng = Number(s.Longitude);
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
  }).slice(0, 100); // cap to avoid lag

  setStopsInView(inView);
}, [mapRegion, busStops]);



  //Zoom into selected location
  const mapRef = useRef(null);


//Fallback flags and refs
const isAndroid = Platform.OS === 'android';
const useLeafletFallback = isAndroid && isExpoGo;

// WebView ref for messaging to the Leaflet page
const webviewRef = useRef(null);




// Convert region deltas to an approximate zoom (for animateToRegion shimming)
const regionToZoom = (latDelta, lonDelta) => {
  const calc = d => Math.log2(360 / Math.max(d || 0.05, 1e-6));
  const z = Math.min(calc(latDelta), calc(lonDelta));
  return Math.max(2, Math.min(19, Math.round(z)));
};

// Shim RNM camera methods for the Leaflet fallback
useEffect(() => {
  if (!useLeafletFallback) return;
  if (mapRef?.current) {
    mapRef.current.animateCamera = ({ center, zoom }) => {
      if (!center) return;
      webviewRef.current?.postMessage(JSON.stringify({
        cmd: 'setView',
        center: { lat: Number(center.latitude), lng: Number(center.longitude) },
        zoom: typeof zoom === 'number' ? zoom : undefined,
      }));
    };
    mapRef.current.animateToRegion = (region, duration = 800) => {
      if (!region) return;
      const z = regionToZoom(region.latitudeDelta, region.longitudeDelta);
      webviewRef.current?.postMessage(JSON.stringify({
        cmd: 'setView',
        center: { lat: Number(region.latitude), lng: Number(region.longitude) },
        zoom: z,
      }));
    };
  }
}, [useLeafletFallback, mapRef]);


//Set map focus on bus marker
const focusBusOnMap = (serviceNo, { lat, lng, zoom = 17 } = {}) => {
  setViewingService(serviceNo);
  setShowBusMarker(true);

  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    if (useLeafletFallback) {
      webviewRef.current?.postMessage(JSON.stringify({
        cmd: 'setView',
        center: { lat, lng },
        zoom,
      }));
    } else {
      mapRef.current?.animateToRegion(
        { latitude: lat, longitude: lng, latitudeDelta: 0.002, longitudeDelta: 0.002 },
        800
      );
    }
  }
};


// One helper to focus any stop in BOTH modes (RNM & Leaflet)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const focusStopOnMap = (
  stop,
  {
    zoom = 17,
    open = true,
    preserveZoom = true,    // new default
    minZoom = 14,           // won’t zoom out past this
    maxZoom = 19,           // won’t zoom in past this
  } = {}
) => {
  if (!stop) return;
  const lat = Number(stop.Latitude);
  const lng = Number(stop.Longitude);
  setSelectedStop(stop);

  // decide the zoom to use or skip changing it
  const current = clamp(currentZoomRef.current ?? zoom, minZoom, maxZoom);
  const targetZoom = clamp(zoom, minZoom, maxZoom);

  if (useLeafletFallback) {
    // Leaflet: omit zoom to keep current level, or pass a clamped zoom if want a change
    webviewRef.current?.postMessage(JSON.stringify({
      cmd: 'setView',
      center: { lat, lng },
      ...(preserveZoom ? {} : { zoom: targetZoom }),
    }));
    if (open) {
      setTimeout(() => {
        webviewRef.current?.postMessage(JSON.stringify({ cmd: 'openPopup', code: stop.BusStopCode }));
      }, 250);
    }
  } else {
    // RN Maps: omit "zoom" to keep current level, or send a clamped one
    const camera = { center: { latitude: lat, longitude: lng } };
    if (!preserveZoom) camera.zoom = targetZoom;   // otherwise keep whatever zoom
    mapRef.current?.animateCamera(camera, { duration: 700 });
    if (open) {
      setTimeout(() => {
        const ref = markerRefs.current[stop.BusStopCode];
        if (ref) ref.showCallout();
      }, 300);
    }
  }

  // keep our ref in sync if zoom is changed
  if (!preserveZoom) currentZoomRef.current = targetZoom;
};


/**
 * Push current map-related state down into Leaflet whenever it changes.
 * This keeps route, in-view pins, nearby pins, selected stop, and bus marker in sync.
 */
useEffect(() => {
  if (!useLeafletFallback || !userLocation) return;

  const hasRoute = Array.isArray(routeCoords) && routeCoords.length > 1;

  // Extract a numeric bus coordinate even if you're using AnimatedRegion
  let bus = null;
  const b = busLocations?.[viewingService];
  if (b) {
    if (typeof b?.__getValue === 'function') {
      const v = b.__getValue(); // { latitude, longitude }
      bus = { lat: Number(v.latitude), lng: Number(v.longitude) };
    } else if (b.latitude && b.longitude) {
      const lat = typeof b.latitude === 'object' && '_value' in b.latitude ? b.latitude._value : b.latitude;
      const lng = typeof b.longitude === 'object' && '_value' in b.longitude ? b.longitude._value : b.longitude;
      bus = { lat: Number(lat), lng: Number(lng) };
    }
  }

  const payload = {
    type: 'data',
    center: { lat: userLocation.latitude, lng: userLocation.longitude },
    route: (routeCoords || []).map(p => [Number(p.latitude), Number(p.longitude)]),
    // in-view pins (nearly invisible in RNM; 0.1 opacity in Leaflet below)
    stopsInView: (stopsInView || []).map(s => ({
      code: s.BusStopCode,
      desc: s.Description,
      lat: Number(s.Latitude),
      lng: Number(s.Longitude),
    })),
    // route stops with color logic
 routeStops: (routeStops || []).map((s, i) => {
  const isFirst = i === 0;
  const isLast = i === routeStops.length - 1;
  const isSel = selectedStop && s.BusStopCode === selectedStop.BusStopCode;
  const color = isFirst ? '#ff9800' : isLast ? '#9c27b0' : isSel ? 'red' : 'blue';
  return {
    code: s.BusStopCode,
    desc: s.Description,
    lat: Number(s.Latitude),
    lng: Number(s.Longitude),
    color,
  };
}),
    // nearby pins (limited to 20 in view)
    nearbyStops: (showNearbyPins ? (nearbyStops || []).slice(0, 20) : []).map(s => ({
      code: s.BusStopCode,
      desc: s.Description,
      lat: Number(s.Latitude),
      lng: Number(s.Longitude),
      color: 'green',
    })),
    selectedStop: selectedStop ? {
      code: selectedStop.BusStopCode,
      desc: selectedStop.Description,
      lat: Number(selectedStop.Latitude),
      lng: Number(selectedStop.Longitude),
    } : null,
    busLocation: bus,
    viewingRoute: !!viewingRoute,
    fitRoute: fitRouteNextRef.current && hasRoute ? true : undefined,
  };

  webviewRef.current?.postMessage(JSON.stringify(payload));

  // reset the one-shot flag
  fitRouteNextRef.current = false;
}, [
  useLeafletFallback,
  userLocation,
  mapRegion,          
  routeCoords,
  stopsInView,
  routeStops,
  selectedStop,
  nearbyStops,
  showNearbyPins,
  viewingRoute,
  viewingService,
  busLocations,
]);

/** Leaflet HTML with a RN <-> WebView message bridge.
 *  It sends center + bounds whenever the view changes (move/zoom),
 *  so React state (mapRegion) updates and stopsInView recompute.
 */
const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="initial-scale=1,width=device-width" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
<style>
  html,body,#map{height:100%;margin:0;padding:0}
  .lbl{
    background: rgba(255,255,255,0.95);
    border: 1px solid #cfd8dc;
    border-radius: 6px;
    padding: 2px 6px;
    font-size: 12px;
    color: #111;
    box-shadow: 0 1px 2px rgba(0,0,0,.2);
    pointer-events: auto;
  }
  /* bus icon as an emoji */
  .bus-emoji{
    font-size: 24px;               /* icon size */
    line-height: 24px;
    transform: translate(-50%, -50%);
  }
</style>

</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
    integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
  <script>
  let lastSelectedCode = null;
    let map;
    const lgRoute = L.layerGroup();
    const lgStopsInView = L.layerGroup();
    const lgRouteStops = L.layerGroup();
    const lgNearby = L.layerGroup();
    const lgSelected = L.layerGroup();


    let busMarker = null;
    let selectedMarker = null;
let selectedKey = null; // code + lat/lng fingerprint
    const indexByCode = {};

  /* Colored pin icons (CDN) */
  const PinIcons = {
    blue:   new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
                         shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                         iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] }),
    red:    new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                         shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                         iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] }),
    green:  new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
                         shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                         iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] }),
    orange: new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
                         shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                         iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] }),
    purple: new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
                         shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                         iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] }),
  };

    const BUS_ICON_URL = 'https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus2.png';
  const BusPngIcon = L.icon({
    iconUrl: BUS_ICON_URL,
    iconSize: [36, 36],   // tweak to taste
    iconAnchor: [18, 18], // center-ish
    popupAnchor: [0, -18],
  });

  /* Map RN colors/strings to our icon keys */
  function colorKey(c) {
    if (!c) return 'blue';
    const k = ('' + c).toLowerCase();
    if (k.includes('orange') || k === '#ff9800') return 'orange';
    if (k.includes('purple') || k === '#9c27b0' || k.includes('violet')) return 'purple';
    if (k.includes('red')) return 'red';
    if (k.includes('green')) return 'green';
    return 'blue';
  }


    function ensureMap(lat, lng) {
      if (map) return;
      map = L.map('map').setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      lgRoute.addTo(map);
      lgStopsInView.addTo(map);
      lgRouteStops.addTo(map);
      lgNearby.addTo(map);
      lgSelected.addTo(map);

      const sendView = () => {
        const c = map.getCenter();
        const b = map.getBounds();
        const sw = b.getSouthWest();
        const ne = b.getNorthEast();
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'viewChanged',
          center: { lat: c.lat, lng: c.lng },
          bounds: { sw: { lat: sw.lat, lng: sw.lng }, ne: { lat: ne.lat, lng: ne.lng } },
          zoom: map.getZoom()
        }));
      };
      map.on('moveend', sendView);
      map.on('zoomend', sendView);
      sendView(); // initialize RN state once
    }

    function clearLayer(layer){ layer.clearLayers(); }

    function updateRoute(route) {
      clearLayer(lgRoute);
      if (route && route.length > 1) {
        L.polyline(route, { color: 'blue', weight: 4 }).addTo(lgRoute);
      }
    }

function attachTooltipClick(marker, s) {
  const tt = marker.getTooltip && marker.getTooltip();
  if (!tt) return;
  const el = tt.getElement && tt.getElement();
  if (!el) return;
  el.style.cursor = 'pointer';
  el.onclick = () => {
    window.ReactNativeWebView?.postMessage(JSON.stringify({
      type: 'labelClick',
      code: s.code,
      desc: s.desc || '',
      lat: s.lat,
      lng: s.lng,
    }));
  };
}
function addMarker(layer, s, color, kind, opts) {
  const icon = PinIcons[colorKey(color)] || PinIcons.blue;
  const label = (s.desc ? (s.desc + ' (' + s.code + ')') : s.code);

  const m = L.marker([s.lat, s.lng], {
    icon,
    title: s.desc || s.code,
    alt: s.code,
    zIndexOffset: kind === 'selected' ? 1000 : 0,   // NEW
    ...(opts || {})
  }).addTo(layer);

  if (kind !== 'selected') {
    m.bindPopup(label, { autoPan: false });
  }

  if (kind === 'selected' || colorKey(color) === 'orange' || colorKey(color) === 'purple') {
    m.bindTooltip(label, {
      permanent: true,
      direction: 'top',
      offset: [0, -4],
      className: 'lbl',
      interactive: true,
    });

     // attach click to the tooltip DOM node (now + future rebinds)
  function wireTooltip() {
    const tt = m.getTooltip && m.getTooltip();
    const el = tt && tt.getElement && tt.getElement();
    if (!el) return;
    el.style.cursor = 'pointer';
    el.style.pointerEvents = 'auto';
    if (L && L.DomEvent) {
      L.DomEvent.disableClickPropagation(el);
      L.DomEvent.on(el, 'click', (ev) => {
        L.DomEvent.preventDefault(ev);
        L.DomEvent.stop(ev);
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'labelClick',
          code: s.code,
          desc: s.desc || '',
          lat: s.lat,
          lng: s.lng,
        }));
      });
    } else {
      el.onclick = () => {
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'labelClick',
          code: s.code,
          desc: s.desc || '',
          lat: s.lat,
          lng: s.lng,
        }));
      };
    }
  }

  // run now and also if Leaflet re-creates the tooltip
  wireTooltip();
  m.on('add', wireTooltip);
  m.on('tooltipopen', wireTooltip);
    m.on('tooltipopen', (e) => {
      const el = e.tooltip?.getElement?.();
      if (!el) return;
      el.style.cursor = 'pointer';
      el.onclick = () => {
        window.ReactNativeWebView?.postMessage(JSON.stringify({
          type: 'labelClick',
          code: s.code,
          desc: s.desc || '',
          lat: s.lat,
          lng: s.lng,
        }));
      };
    });
  }

  if (kind === 'inView') {
    m.setOpacity(0.05); // keep 5% opacity
  }

  m.on('click', () => {
    window.ReactNativeWebView?.postMessage(JSON.stringify({
      type: 'markerClick',
      code: s.code, desc: s.desc || '', lat: s.lat, lng: s.lng, kind
    }));
  });

  indexByCode[s.code] = m;
  return m;
}

function updateStops(stopsInView, routeStops, nearbyStops, selectedStop) {
  for (const k in indexByCode) delete indexByCode[k];

  const selectedCode = selectedStop && selectedStop.code;

  // Skip selected here
  clearLayer(lgStopsInView);
  (stopsInView || []).forEach(s => {
    if (selectedCode && s.code === selectedCode) return;   // NEW
    addMarker(lgStopsInView, s, 'blue', 'inView');
  });

  // Route pins (skip selected — you already did this)
  clearLayer(lgRouteStops);
  (routeStops || []).forEach(s => {
    if (selectedCode && s.code === selectedCode) return;
    addMarker(lgRouteStops, s, s.color || 'blue', 'route');
  });

  // Nearby pins (unchanged)
  clearLayer(lgNearby);
  (nearbyStops || []).forEach(s => addMarker(lgNearby, s, 'green', 'nearby'));
}

function updateSelected(sel) {  
  if (!sel) {
    clearLayer(lgSelected);
    selectedMarker = null;
    selectedKey = null;
    return;
  }

  
const key = sel.code + '|' + sel.lat.toFixed(6) + '|' + sel.lng.toFixed(6);

  // If nothing changed, keep the existing marker + label (prevents flicker)
  if (selectedMarker && selectedKey === key) {
    // ensure index points to the selected marker after updateStops reset
    indexByCode[sel.code] = selectedMarker;
    return;
  }

  clearLayer(lgSelected);
  selectedMarker = addMarker(
    lgSelected,
    { lat: sel.lat, lng: sel.lng, code: sel.code, desc: sel.desc },
    'red',
    'selected'
  );
  selectedKey = key;
  indexByCode[sel.code] = selectedMarker;
}


function fitRoute() {
  if (!map) return;
  const b = lgRoute.getBounds();
  if (!b.isValid()) return;

  const padding = [60, 60];
  const targetZoom = map.getBoundsZoom(b, true, padding);
  const clampedZoom = Math.min(16, Math.max(13, targetZoom));
  map.setView(b.getCenter(), clampedZoom, { animate: true });
}


 function updateBus(bus) {
  if (!map || !bus) return;

  if (busMarker) {
    busMarker
      .setLatLng([bus.lat, bus.lng])
      .setIcon(BusPngIcon);   
  } else {
    busMarker = L.marker([bus.lat, bus.lng], {
      icon: BusPngIcon,
      zIndexOffset: 1000,
    })
    .addTo(map)
    .bindPopup('Bus');
  }
}


    function setView(lat, lng, zoom) {
      if (!map) return;
      if (typeof zoom === 'number') map.setView([lat, lng], zoom);
      else map.setView([lat, lng]);
    }

    function openPopup(code) {
      const m = indexByCode[code];
      if (m) m.openPopup();
    }

function fitRouteFromCoords(route) {
  if (!map || !Array.isArray(route) || route.length < 2) return;
  const bounds = L.latLngBounds(route); // route is [[lat,lng], ...]
  const padding = [60, 60];
  const targetZoom = map.getBoundsZoom(bounds, true, padding);
  const clampedZoom = Math.min(16, Math.max(13, targetZoom));
  map.setView(bounds.getCenter(), clampedZoom, { animate: true });
}

document.addEventListener('message', function (event) {
  try {
    const msg = JSON.parse(event.data);

    if (msg.cmd === 'setView' && msg.center) { setView(msg.center.lat, msg.center.lng, msg.zoom); return; }
    if (msg.cmd === 'openPopup' && msg.code) { openPopup(msg.code); return; }
     if (msg.cmd === 'fitRoute') { fitRoute(); return; }


    if (msg.type === 'data') {
      const c = msg.center || { lat: 1.3521, lng: 103.8198 };
      ensureMap(c.lat, c.lng);

      updateRoute(msg.route);
      updateStops(msg.stopsInView, msg.routeStops, msg.nearbyStops, msg.selectedStop);
      updateSelected(msg.selectedStop);

      // Only open the popup when selection CHANGES
       if (msg.fitRoute) {
        fitRouteFromCoords(msg.route);
      }

      // if (msg.selectedStop && msg.selectedStop.code !== lastSelectedCode) {
      //   lastSelectedCode = msg.selectedStop.code;
      //   openPopup(msg.selectedStop.code);
      // }
      // if (!msg.selectedStop) lastSelectedCode = null;

      if (msg.busLocation) updateBus(msg.busLocation);
    }
  } catch (e) {}
}); // <— closes addEventListener

  </script>
</body>
</html>
`;


//Search Text and Filtered Suggestions
const [query, setQuery] = useState('');

//Save scroll state
//For arrivals
const flatListRef = useRef(null);
const scrollOffset = useRef(0);
//For scrolling
const routeListRef = useRef(null);



const [useMockData, setUseMockData] = useState(false);  // runtime toggle
const [mockMode, setMockMode] = useState(false);
const [showMockPrompt, setShowMockPrompt] = useState(false);
const [mockCenter] = useState({ latitude: 1.2834, longitude: 103.8607 }); // Marina Bay area

// const USE_MOCK_DATA = false; // switch to false later to go back to real API

//Search feature 
const handleSearch = (text) => {
  setQuery(text);

  if (text.length < 2) {
    setFilteredStops([]);
    setFilteredServices([]);
    return;
  }

  const lower = text.toLowerCase();

  const stopResults = busStops.filter(
    stop =>
      stop.Description.toLowerCase().includes(lower) ||
      stop.BusStopCode.includes(text)
  ).slice(0, 10);

  const serviceResults = cachedRoutes && Array.isArray(cachedRoutes)
    ? cachedRoutes
        .filter(route => route.ServiceNo.includes(text))
        .map(route => route.ServiceNo)
    : [];

  const uniqueServiceNos = [...new Set(serviceResults)].slice(0, 5);

  setFilteredStops(stopResults);
  setFilteredServices(uniqueServiceNos);
};


//Called when user search for a bus service number in search bar
const handleSelectService = async (serviceNo) => {
  setQuery('');
  setFilteredStops([]);
  setFilteredServices([]);

  const routeData = await fetchBusRoute(serviceNo);
  const grouped = {};

  for (let r of routeData) {
    const key = `${r.Direction}-${r.OriginCode}-${r.DestinationCode}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(r);
  }

  const best = Object.values(grouped).sort((a, b) => b.length - a.length)[0];
  const sorted = best.sort((a, b) => a.StopSequence - b.StopSequence);

  const stopMap = new Map(busStops.map(s => [s.BusStopCode, s]));
  const fullStops = sorted
    .map((r) => ({
      ...r,
      ...stopMap.get(r.BusStopCode)
      ,
    }))
    .filter((s) => s.Latitude && s.Longitude);

  // Navigate to the route screen
  navigation.navigate('RouteDetailScreen', {
    serviceNo,
    stops: fullStops,
  });
};



// Live bus arrival results
const handleSelectServiceBus = (nextBus) => {
  const serviceNo = nextBus?.ServiceNo;
  const lat = parseFloat(nextBus?.Latitude);
  const lng = parseFloat(nextBus?.Longitude);

  // Guard: missing or bogus coordinates (LTA sometimes returns 0/0)
  if (!serviceNo || !Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat === 0 || lng === 0 || !isInSingapore(lat, lng)) {
    alert("Live location not available for this bus.");
    return;
  }

  // Ensure AnimatedRegion exists/updates for RN Maps
  setBusLocations((prev) => {
    const existing = prev[serviceNo];
    if (existing && typeof existing.timing === 'function') {
      existing.timing({ latitude: lat, longitude: lng }).start();
      return prev;
    }
    return {
      ...prev,
      [serviceNo]: new AnimatedRegion({
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.001,
        longitudeDelta: 0.001,
      }),
    };
  });

  // Center + show marker in both RN Maps and Leaflet
  focusBusOnMap(serviceNo, { lat, lng, zoom: 17 });
};

const lastStopFetchAtRef = useRef({});

//Function for user selecting a bus stop from suggestions
const handleSelectStop = (stop) => {
  // reset views
  setViewingRoute(false);
  setRouteStops([]);
  setRouteCoords([]);
  setViewingService(null);
  setShowBusMarker(false);  

  setSelectedStop(stop);
  setQuery(`${stop.Description} (${stop.BusStopCode})`);
  setFilteredStops([]);
 const now = Date.now();
  const lastTs = lastStopFetchAtRef.current[stop.BusStopCode] || 0;
  const isSame = selectedStop?.BusStopCode === stop.BusStopCode;
  const within12s = now - lastTs < 12000;   // small cool‑down
  if (!(isSame && within12s)) {
    setLoading(true);
    fetchArrivalForStop(stop);
    lastStopFetchAtRef.current[stop.BusStopCode] = now;
  }

  //recompute nearby around the selected stop
  recomputeNearbyAroundStop(stop, busStops, setNearbyStops);

  //Ensure nearby pins are visible when a stop is chosen
  setShowNearbyPins?.(true);

  // center + zoom + open
  focusStopOnMap(stop, { zoom: 17, open: true, preserveZoom: false });
};


//Find nearest bus stop based on user location
  const getNearestBusStop = (lat, lng, busStops) => {
    if (!busStops || busStops.length === 0) {
      console.log('getNearestBusStop: No bus stops provided');
      return null;
    }

    let nearest = null;
    let minDist = Infinity;

    for (let stop of busStops) {
      const dist = getDistance(lat, lng, stop.Latitude, stop.Longitude);
      if (dist < minDist) {
        minDist = dist;
        nearest = stop;
      }
    }

    if (minDist > 5000) {
      console.warn(`Nearest stop is ${Math.round(minDist)}m away`);
    }

    console.log('getNearestBusStop result:', {
      found: !!nearest,
      distance: Math.round(minDist),
      stop: nearest
        ? {
            BusStopCode: nearest.BusStopCode,
            Description: nearest.Description,
            allProperties: Object.keys(nearest),
          }
        : null,
    });

    return nearest;
  };


  // Haversine formula to calculate distance on map
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3; // meters
    const toRad = (deg) => deg * (Math.PI / 180);
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // Haversine distance (meters)
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371000, toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// Get nearby stops around a point
const nearbyStopsFromPoint = (all, lat, lng, radius = 1000, max = 12) =>
  (all || [])
    .map(s => ({ ...s, _d: haversine(lat, lng, Number(s.Latitude), Number(s.Longitude)) }))
    .filter(s => s._d <= radius)
    .sort((a,b) => a._d - b._d)
    .slice(0, max)
    .map(({ _d, ...rest }) => rest);

// Recompute nearby around a selected stop
const recomputeNearbyAroundStop = (stop, busStops, setNearbyStops) => {
  const lat = Number(stop.Latitude ?? stop.lat);
  const lng = Number(stop.Longitude ?? stop.lng);
const list = nearbyStopsFromPoint(busStops, lat, lng, 1000, 12)
   .filter(s => s.BusStopCode !== stop.BusStopCode);
 // put the selected stop at the top so the list has something to expand
 setNearbyStops([stop, ...list]);
};


const bootstrapFromPoint = async (lat, lng, allStops, { useMock = false } = {}) => {
  //set current location (mock or real)
  setUserLocation({latitude:lat,longitude:lng});

  //find nearest + nearby
  const nearest = getNearestBusStop(lat, lng, allStops);
  if(!nearest) throw new Error('No nearby bus stops found');

  const nearby = getNearbyBusStops(lat, lng, allStops, 1000).sort((a,b)=>{
    const da = getDistance(lat, lng, a.Latitude,a.Longitude);
     const db = getDistance(lat, lng, b.Latitude, b.Longitude);
    return da - db;
  }); 
  setNearestStop(nearest);
  setSelectedStop(nearest);
  setNearbyStops(nearby);

  // arrivals (mock or real) – reuse your existing functions
  if (useMock) {
    await fetchArrivalForStop(nearest);       // uses mock path when useMockData===true
    await fetchArrivalsForNearbyStops(nearby);
  } else {
    await fetchArrivalsForNearbyStops(nearby); // first nearby chunk
    await fetchArrivalForStop(nearest);        // selected card
  }

  // center + open
  focusStopOnMap(nearest, { zoom: 17, open: true, preserveZoom: false });
}


//Initialize user location where starting the app
const initializeLocation = async (allStops) => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission not granted');

  // try fastest sources first
  let pos = await Location.getLastKnownPositionAsync();
  if (!pos) {
    pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      timeout: 5000,
      maximumAge: 5000,
    });
  }
  if (!pos?.coords) throw new Error('Unable to determine location');

  const { latitude, longitude } = pos.coords;

  if (!isInSingapore(latitude, longitude)) {
    // Instead of throwing, offer to preview Singapore
    setShowMockPrompt(true);
    return; // wait for user choice via modal
  }

  // Normal SG flow
  setMockMode(false);
  setUseMockData(false);
  await bootstrapFromPoint(latitude, longitude, allStops, { useMock: false });
};


 // Auto-refresh arrivals every 30s for selected stop and active viewingService
useEffect(() => {
  if (!selectedStop || !viewingService) return;

  const interval = setInterval(() => {
    fetchArrivalForStop(selectedStop, true); // refresh in background
  }, 30000);

  return () => clearInterval(interval);
}, [selectedStop, viewingService]); 

//Github hosted bus stops json file to optimize loading
const STOPS_JSON_URL = "https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_stops.json";

const fetchAllBusStops = async () => {
  try {
    // Try GitHub-hosted file first
    const response = await fetch(STOPS_JSON_URL);
    const data = await response.json();
    setBusStops(data);
    console.log("Loaded bus stops from GitHub:", data.length);
    return data;
  } catch (jsonErr) {
    console.warn("GitHub fetch failed, falling back to live API...", jsonErr);

    // Fallback to live LTA API
    try {
      let allStops = [];
      let skip = 0;
      let fetched = 0;

      do {
        const response = await fetch(
          `https://datamall2.mytransport.sg/ltaodataservice/BusStops?$skip=${skip}`,
          {
            method: 'GET',
            headers: {
              AccountKey: LTA_API_Key,
              accept: 'application/json',
            },
          }
        );
        const data = await response.json();
        fetched = data.value.length;
        allStops = allStops.concat(data.value);
        skip += 500;
      } while (fetched === 500);

      console.log("Loaded bus stops from LTA API:", allStops.length);
      setBusStops(allStops);
    } catch (apiErr) {
      console.error("Failed to fetch from both GitHub and LTA API", apiErr);
      setError("Could not load bus stops.");
    }
  }
};

useEffect(() => {
  fetchAllBusStops();
}, []);

const arrivalCache = {}; // BusStopCode → { data, timestamp }


const fetchArrivalForStop = async (stop, preventLoading = false) => {
  if (!stop || !stop.BusStopCode || !stop.Description) {
    console.error('Invalid stop provided:', stop);
    setError('Invalid stop selected');
    setLoading(false);
    return;
  }

  const cache = arrivalCacheRef.current;
  const now = Date.now();

  if (
    !preventLoading &&
    (!cache[stop.BusStopCode] || now - cache[stop.BusStopCode].timestamp >= 30000)
  ) {
    setLoading(true);
  }

  // MOCK path
  if (useMockData) {
    const mockData = [
      {
        ServiceNo: "190",
        Operator: "SMRT",
        NextBus: {
          EstimatedArrival: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
          Type: "DD",
          Load: "SDA",
          Feature: "WAB",
          Latitude: "1.3812",
          Longitude: "103.7649",
        },
        NextBus2: {
          EstimatedArrival: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
          Type: "SD",
          Load: "SEA",
          Feature: "",
        },
        NextBus3: {
          EstimatedArrival: new Date(Date.now() + 17 * 60 * 1000).toISOString(),
          Type: "BD",
          Load: "LSD",
          Feature: "WAB",
        },
      },
    ];

    setBusArrival(mockData);
    setMultiStopArrivals((prev) => ({
      ...prev,
      [stop.BusStopCode]: mockData,
    }));
    setLastUpdated(new Date());
    handleBusMarkerAnimation(mockData[0]?.NextBus);

    await safeResync({ stop, services: mockData });
    setError(null);
    setLoading(false);
    return;
  }

  // Cache path
  const cached = cache[stop.BusStopCode];
  if (cached && now - cached.timestamp < 30000) {
    const services = cached.data;

    setBusArrival(services);
    try {
      await resyncRemindersForStop({
        stopCode: stop.BusStopCode,
        stopDesc: stop.Description,
        services,
      });
    } catch {}

    setLastUpdated(new Date(cached.timestamp));
    handleBusMarkerAnimation(services[0]?.NextBus);

    await safeResync({ stop, services });
    setError(null);
    setLoading(false);
    return;
  }

  // Fresh network path
  try {
    const myReqId = ++lastReqIdRef.current;

    // cancel any previous in-flight request
    currentAbortRef.current?.abort?.();
    const controller = new AbortController();
    currentAbortRef.current = controller;

    const { json, serverNow } = await fetchWithRetry(
      `https://datamall2.mytransport.sg/ltaodataservice/v3/BusArrival?BusStopCode=${stop.BusStopCode}`,
      {
        method: 'GET',
        headers: {
          AccountKey: LTA_API_Key,
          accept: 'application/json',
        },
        signal: controller.signal,
      }
    );

    const services = json?.Services || [];

    // only apply if this is the latest request
    if (lastReqIdRef.current !== myReqId || controller.signal.aborted) {
      return;
    }

    cache[stop.BusStopCode] = {
      data: services,
      timestamp: serverNow || Date.now(),
    };

    setBusArrival(services);
    setMultiStopArrivals((prev) => ({
      ...prev,
      [stop.BusStopCode]: services,
    }));
    setLastUpdated(new Date());

    if (viewingService) {
      const matching = services.find((s) => s.ServiceNo === viewingService);
      if (matching?.NextBus?.Latitude && matching?.NextBus?.Longitude) {
        handleBusMarkerAnimation({
          ...matching.NextBus,
          ServiceNo: matching.ServiceNo,
        });
      }
    }

    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      flatListRef.current?.scrollToOffset({
        offset: scrollOffset.current,
        animated: false,
      });
    }, 0);

    await safeResync({ stop, services });
    setError(null);
    setLoading(false);
  } catch (e) {
    // Aborts are expected when a newer request supersedes an older one
    const msg = String(e?.name || e?.message || e);
    if (msg.includes('AbortError') || msg.includes('aborted')) {
      // nothing to show; just stop the spinner quietly
      setLoading(false);
      return;
    }
    console.error('Error fetching arrivals:', e);
    setError('Failed to fetch arrivals');
    setLoading(false);
  }
};

// Utility for bus marker logic
const handleBusMarkerAnimation = (nextBus) => {
  if (!nextBus?.Latitude || !nextBus?.Longitude || !nextBus?.ServiceNo) return;

  const lat = parseFloat(nextBus.Latitude);
  const lng = parseFloat(nextBus.Longitude);
  const serviceNo = nextBus.ServiceNo;
  const newCoord = { latitude: lat, longitude: lng };

  setViewingService(serviceNo); 

  setBusLocations((prev) => {
    const existing = prev[serviceNo];
    if (existing && typeof existing.timing === 'function') {
      existing.timing(newCoord).start();
      return prev;
    } else {
      return {
        ...prev,
        [serviceNo]: new AnimatedRegion({
          ...newCoord,
          latitudeDelta: 0.001,
          longitudeDelta: 0.001,
        }),
      };
    }
  });

  setShowBusMarker(true); //Ensure it's visible
};


return (
   <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      {/* Modal for Preview Singapore */}
  <Modal
    visible={showMockPrompt}
    transparent
    animationType="fade"
    onRequestClose={() => setShowMockPrompt(false)}
  >
    <View style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    }}>
      <View style={{
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 20,
        width: '100%',
      }}>
        <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>
          Preview Singapore?
        </Text>
        <Text style={{ color: '#444', marginBottom: 16 }}>
          You appear to be outside Singapore. Preview the app using a Singapore location?
        </Text>

        <TouchableOpacity
          style={{ padding: 12, backgroundColor: '#007AFF', borderRadius: 8, marginBottom: 10 }}
          onPress={async () => {
            setMockMode(true);
            setUseMockData(false); // real LTA timings
            setShowMockPrompt(false);
            await bootstrapFromPoint(mockCenter.latitude, mockCenter.longitude, busStops, { useMock: false });
          }}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontWeight: '600' }}>
            Preview Singapore (real arrivals)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ padding: 12, backgroundColor: '#555', borderRadius: 8, marginBottom: 10 }}
          onPress={async () => {
            setMockMode(true);
            setUseMockData(true); // fake timings
            setShowMockPrompt(false);
            await bootstrapFromPoint(mockCenter.latitude, mockCenter.longitude, busStops, { useMock: true });
          }}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontWeight: '600' }}>
            Preview with fake timings
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ padding: 12, backgroundColor: '#eee', borderRadius: 8 }}
          onPress={() => {
            setShowMockPrompt(false);
            setError("This app is designed for Singapore. Enable preview to try it anywhere.");
          }}
        >
          <Text style={{ textAlign: 'center', fontWeight: '600' }}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>


<View style={[styles.container, { flex: 1, position: 'relative' }]}>
<View
  style={{
    position: 'absolute',
    top: 10,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 999,
  }}
>
 
  {/* Search Button */}
  <TouchableOpacity
    onPress={() =>
      navigation.navigate('SearchScreen', {
        handleSelectStop,
        handleSelectService,
      })
    }
    style={{
      backgroundColor: 'white',
      padding: 10,
      borderRadius: 24,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      marginRight:8,
      elevation: 3,
    }}
  >
    <Ionicons name="search" size={20} color="#555" />
  </TouchableOpacity>
   {/* Donate Button */}
  <TouchableOpacity
    onPress={() => setShowDonation(true)}
    style={{
  width: 40,
  height: 40,
  borderRadius: 20,
  backgroundColor: 'white',
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 3,
  elevation: 3,
}}
  >
   <Image source={heartIcon} style={{ width: 20, height: 20 }} />
  </TouchableOpacity>

</View>


{/* Map Section */}
<View style={[
  styles.mapContainer,
  viewingRoute && { height: 250 }  // Shrinks map if viewing route
]}>
  {userLocation && (
    useLeafletFallback ? (
      <WebView
        ref={webviewRef}
        originWhitelist={['*']}
        style={styles.map}
        source={{ html: leafletHtml }}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);



            if (msg.type === 'markerClick') {
              // Reuse your handler with a reconstructed stop
              const stop = {
                BusStopCode: msg.code,
                Description: msg.desc,
                Latitude: msg.lat,
                Longitude: msg.lng,
              };
              const idx = routeStops?.findIndex(s => s.BusStopCode === msg.code) ?? -1;
              handleSelectStopFromMap(stop, idx >= 0 ? idx : 0);
            }

            if (msg.type === 'viewChanged' && msg.center && msg.bounds) {
              currentZoomRef.current = msg.zoom;
              // Mirror RNM onRegionChangeComplete -> recompute in-view on pan/zoom
              const { sw, ne } = msg.bounds;
              const latitudeDelta = Math.abs(ne.lat - sw.lat) || 0.005;
              const longitudeDelta = Math.abs(ne.lng - sw.lng) || 0.005;
              setMapRegion({
                latitude: msg.center.lat,
                longitude: msg.center.lng,
                latitudeDelta,
                longitudeDelta,
              });
            }

  if (msg.type === 'labelClick') {
  console.log('labelClick from WebView', msg.code);
  const stop = {
    BusStopCode: msg.code,
    Description: msg.desc,
    Latitude: msg.lat,
    Longitude: msg.lng,
  };
  goToDetails(stop);
  return;
}
          } catch {}
        }}
      />
    ) : (
      <MapView
        style={styles.map}
        {...providerProps}           // Android => { provider: PROVIDER_GOOGLE }, iOS => {}
        mapType="standard"
        renderToHardwareTextureAndroid
        cacheEnabled={false}
        showsUserLocation
        initialRegion={{
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        ref={mapRef}
         onRegionChangeComplete={(region) => {
    setMapRegion(region);
    // keep an approximate zoom for RNM
    currentZoomRef.current = regionToZoom(region.latitudeDelta, region.longitudeDelta);
  }}
      >
        {/* Polyline for bus route */}
        {routeCoords.length > 0 && (
          <Polyline coordinates={routeCoords} strokeColor="blue" strokeWidth={4} />
        )}

        {/* Bus stop markers in view (nearly invisible but tappable) */}
  {stopsInView.map((stop, index) => {
  // don’t draw this if it’s the selected stop
  if (selectedStop && stop.BusStopCode === selectedStop.BusStopCode) return null;

  return (
    <Marker
      key={`marker-${stop.BusStopCode}`}
      coordinate={{
        latitude: parseFloat(stop.Latitude),
        longitude: parseFloat(stop.Longitude),
      }}
      ref={(ref) => { if (ref) markerRefs.current[stop.BusStopCode] = ref; }}
      onPress={() => handleSelectStopFromMap(stop, index)}
      onCalloutPress={() => goToDetails(stop)}
      tracksViewChanges={false}
      opacity={0.1}
      pinColor="blue"
      anchor={{ x: 0.5, y: 0.5 }}
      calloutAnchor={{ x: 0.5, y: 0.3 }}
    />
  );
})}


{/* Route stop markers (blue, red, purple) */}
{viewingRoute && routeStops.map((stop, index) => {
  // don’t draw if it’s the selected stop 
  if (selectedStop && stop.BusStopCode === selectedStop.BusStopCode) return null;

  const isFirst = index === 0;
  const isLast = index === routeStops.length - 1;
  const pinColor =
    isFirst ? '#ff9800' :
    isLast  ? '#9c27b0' :
              'blue';

  return (
    <Marker
      key={`stop-${stop.BusStopCode}-${index}`}
      coordinate={{
        latitude: parseFloat(stop.Latitude),
        longitude: parseFloat(stop.Longitude),
      }}
      pinColor={pinColor}
      ref={(ref) => { if (ref) markerRefs.current[stop.BusStopCode] = ref; }}
      onPress={() => handleSelectStopFromMap(stop, index)}
      onCalloutPress={() => navigation.navigate('BusStopDetails', { stop })}
    />
  );
})}


    {/* Green nearby pins */}
{showNearbyPins && nearbyStops.slice(0, 20).map((stop) => (
 <Marker
  key={stop.BusStopCode}
  coordinate={{
    latitude: parseFloat(stop.Latitude),
    longitude: parseFloat(stop.Longitude),
  }}
  pinColor="green"
  ref={(ref) => { if (ref) markerRefs.current[stop.BusStopCode] = ref; }}
  onPress={() => setSelectedStop(stop)}
>
  <Callout
    tooltip
    {...(!isJest ? { ref: calloutRef } : {})}
    onPress={() => goToDetails(stop)}
  >
    <View
      style={{
        backgroundColor: 'white',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        maxWidth: 260,
      }}
    >
      <Text style={{ fontWeight: '600' }}>
        {stop.Description} ({stop.BusStopCode})
      </Text>
    </View>
  </Callout>
</Marker>

))}


 {/* Animated Bus marker with custom tooltip (no title/description) */}
{showBusMarker && viewingService && busLocations[viewingService] && (
  <Marker.Animated
    coordinate={busLocations[viewingService]}
    image={busPng}
    anchor={{ x: 0.5, y: 0.5 }}
    flat
    tracksViewChanges={false}
    ref={(ref) => { busMarkerRef.current = ref; }}
    onPress={() => {
      const { latitude, longitude } = busLocations[viewingService];
      mapRef.current?.animateCamera(
        { center: { latitude, longitude }, zoom: 16 },
        { duration: 350 }
      );
      setTimeout(() => busMarkerRef.current?.showCallout?.(), 350);
    }}
  >
    <Callout
      tooltip
      onPress={() => {
        // navigate or just re‑center tighter
        const { latitude, longitude } = busLocations[viewingService];
        mapRef.current?.animateCamera(
          { center: { latitude, longitude }, zoom: 17 },
          { duration: 250 }
        );
      }}
    >
      <View
        style={{
          backgroundColor: 'white',
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 10,
          maxWidth: 260,
        }}
      >
        <Text style={{ fontWeight: '600' }}>
          Live bus • Service {viewingService}
        </Text>
        <Text>Tap to center</Text>
      </View>
    </Callout>
  </Marker.Animated>
)}

   {/* Selected stop pin -red (single label via Callout) */}
{selectedStop && (
  <Marker
    coordinate={{
      latitude: parseFloat(selectedStop.Latitude),
      longitude: parseFloat(selectedStop.Longitude),
    }}
    pinColor="red"
     ref={(ref) => {
    // prevent crashes in tests / when ref not available
    if (ref && markerRefs?.current) {
      markerRefs.current[selectedStop.BusStopCode] = ref;
    }
  }}
  >
   <Callout
  tooltip
  onPress={() => goToDetails(selectedStop)}
>
      <View
        style={{
          backgroundColor: 'white',
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 10,
          maxWidth: 260,
        }}
      >
        <Text style={{ fontWeight: '600' }}>
          {selectedStop.Description} ({selectedStop.BusStopCode})
        </Text>
      </View>
    </Callout>
  </Marker>
)}

      </MapView>
    )
  )}

  {/* Go to My Location */}
 <TouchableOpacity
 onPress={async () => {
  let src = null;

  if (mockMode) {
    // in preview mode, never jump back to real GPS
    src = mockCenter;
  } else {
    // Warm value from the watcher
    src = userLocation;

    if (!src) {
      const last = await Location.getLastKnownPositionAsync();
      if (last?.coords) src = { latitude: last.coords.latitude, longitude: last.coords.longitude };
    }
    if (!src) {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeout: 4000,
        maximumAge: 5000,
      });
      src = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
    }
  }

  if (!src || !busStops.length) return;
  const nearest = getNearestBusStop(src.latitude, src.longitude, busStops);
  if (!nearest) return;

  handleSelectStop(nearest);
  setExpandedStopCode(nearest.BusStopCode);
  setShouldScrollToSelectedStop(true);
}}

  style={{ position: 'absolute', bottom: 20, right: 10, backgroundColor: 'white', padding: 10, borderRadius: 24, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, zIndex: 999 }}
>
  <Text style={{ fontSize: 20 }}>📍</Text>
</TouchableOpacity>

  {/* Toggle Nearby Pins */}
  <TouchableOpacity
    onPress={() => {
      const newPinState = !showNearbyPins;
      setShowNearbyPins(newPinState);

      if (newPinState && viewingRoute && selectedStop) {
        const nearby = getNearbyBusStops(
          selectedStop.Latitude,
          selectedStop.Longitude,
          busStops,
          1000
        ).sort((a, b) =>
          getDistance(selectedStop.Latitude, selectedStop.Longitude, a.Latitude, a.Longitude) -
          getDistance(selectedStop.Latitude, selectedStop.Longitude, b.Latitude, b.Longitude)
        );
        setNearbyStops(nearby);
      }
    }}
    style={{
      position: 'absolute',
      top: 60,
      right: 10,
      backgroundColor: 'white',
      padding: 10,
      borderRadius: 24,
      elevation: 5,
      zIndex: 999,
    }}
    accessibilityLabel="Toggle nearby bus stops"
  >
    <Image
      source={showNearbyPins ? pinOnIcon : pinOffIcon}
      style={{ width: 24, height: 24 }}
    />
  </TouchableOpacity>
</View>



<Animated.View style={{ opacity: viewingRoute ? 0 : 1 }}>
  <FlatList
  ref={Platform.OS !== 'web' ? nearbyListRef : undefined}
   onLayout={() => setFlatListReady(true)}
    data={nearbyStops.slice(0, 15)}
    keyExtractor={(item) => item.BusStopCode}
    
     getItemLayout={(_, index) => ({
    length: NEARBY_ROW_HEIGHT,
    offset: NEARBY_ROW_HEIGHT * index,
    index,
  })}
    contentContainerStyle={{
  paddingBottom: Math.max(200, screenHeight * 0.4), // adapt to screen
}}
onContentSizeChange={() => {
  if (
    shouldScrollToSelectedStop &&
    selectedStop &&
    nearbyListRef.current &&
    nearbyStops.length > 0
  ) {
    const index = nearbyStops.findIndex(
      (s) => s.BusStopCode === selectedStop.BusStopCode
    );

    if (index !== -1) {
      setExpandedStopCode(selectedStop.BusStopCode); // Expand first

      setTimeout(() => {
        // Double-check ref still exists
        if (nearbyListRef.current?.scrollToIndex) {
         scrollToStop(selectedStop);

          setHighlightedStopCode(selectedStop.BusStopCode);
          setTimeout(() => setHighlightedStopCode(null), 1500);
          setShouldScrollToSelectedStop(false);
        } else {
          console.warn("nearbyListRef.current is still null on scroll attempt");
        }
      }, 300);
    }
  }
}}


  onScrollToIndexFailed={({ index }) => {
    setTimeout(() => {
    scrollToStop(selectedStop);
    }, 500);
  }}
    renderItem={({ item }) => {
      const arrivals = multiStopArrivals[item.BusStopCode] || [];
      console.log(`Rendering ${item.BusStopCode}: ${arrivals.length} services`);
      const isExpanded = expandedStopCode === item.BusStopCode;

      
  const rowColor = highlightedStopCode === item.BusStopCode
  ? (darkMode ? '#392c4b' : '#d1e7ff') // dark/light mode highlight
  : (darkMode ? '#1c1c1e' : '#f5f5f5'); // base row colors


const textColor = darkMode ? 'white' : 'black';

      return (
   <View
   onLayout={e => {
     const { y, height } = e.nativeEvent.layout;
     nearbyRowLayouts.current[item.BusStopCode] = { y, h: height };
   }}
  style={{
  padding: 12,
  marginBottom: 8,
backgroundColor: rowColor,

  borderRadius: 10,
  borderWidth: highlightedStopCode === item.BusStopCode ? 1 : 0,
  borderColor: '#3399ff',
}}>
  {/* Entire top row: description, favorite, and details icon */}
 <View style={{ flexDirection: 'row', alignItems: 'center' }}>
  {/* Stop name — tapping this expands/collapses */}
<TouchableOpacity
  style={{ flex: 1 }}
  onPress={() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const newStop = expandedStopCode === item.BusStopCode ? null : item;
    setExpandedStopCode(newStop?.BusStopCode || null);

    if (newStop) {
      // Centers + zooms + opens popup/callout,
      // Recomputes nearby, fetches arrivals, and works in Leaflet fallback.
      handleSelectStop(newStop);

      // keeps list scroll highlight
      setTimeout(() => {
        scrollToStop(newStop);
      }, 100);
    }
  }}
>
  <Text style={{ fontWeight: 'bold', fontSize: 16, color: textColor }}>
    {item.Description} ({item.BusStopCode})
  </Text>
</TouchableOpacity>

  {/* Favorite button with bounce animation */}
  {(() => {
    // Init per-stop animation ref
    if (!scaleAnims.current[item.BusStopCode]) {
      scaleAnims.current[item.BusStopCode] = new Animated.Value(1);
    }
    const scale = scaleAnims.current[item.BusStopCode];

    const handleFavoritePress = () => {
      Haptics.selectionAsync();
      Animated.sequence([
        Animated.spring(scale, {
          toValue: 1.3,
          friction: 3,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();

      toggleFavorite(item.BusStopCode);
    };

    return (
      <Animated.View style={{ transform: [{ scale }] }}>
   <TouchableOpacity
  testID={`fav-heart-${item.BusStopCode}`}
  accessibilityRole="button"
  accessibilityLabel={`Toggle favorite ${item.BusStopCode}`}
  onPress={() => {
    if (Platform.OS !== 'web') {
      try { Haptics.selectionAsync?.(); } catch {}
    }
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.3, friction: 3, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();
    toggleFavorite(item.BusStopCode);
  }}
>
  <Text>{favorites.includes(item.BusStopCode) ? '❤️' : '🤍'}</Text>
</TouchableOpacity>
      </Animated.View>
    );
  })()}

  {/* Details button */}
  <TouchableOpacity onPress={() => goToDetails(item)}>
    <Ionicons name="chevron-forward" size={20} color="#555" />
  </TouchableOpacity>
</View>

  {/* Expanded bus services */}
  {isExpanded && (
    <View style={{ marginTop: 10 }}>
      {arrivals.length === 0 ? (
    <Text style={{ color: darkMode ? '#ccc' : 'gray' }}>
  No buses currently arriving
</Text>
      ) : (
        arrivals.map((service) => (
          <BusServiceCard
             key={darkMode ? `dark-${service.ServiceNo}` : `light-${service.ServiceNo}`}
            service={service}
            parentStop={item}
            textColor={textColor}
              expandedCardColor={expandedCardColor}
  serviceHeaderColor={serviceHeaderColor}
  serviceTextColor={serviceTextColor}
  darkMode={darkMode}
            onViewRoute={(serviceNo) => {
              setSelectedStop(item);
              setViewingService(serviceNo);
              setViewingRoute(true);
              Animated.timing(slideAnim, {
                toValue: screenHeight * 0.4,
                duration: 300,
                useNativeDriver: false,
              }).start();
              handleViewRoute(serviceNo);
            }}
            onSelect={(nextBus) => handleSelectServiceBus(nextBus)}
          />
        ))
      )}
    </View>
  )}
</View>

      );
    }}
  />
</Animated.View>
{viewingRoute && (
    
  <Animated.View 
   {...panResponder.panHandlers}
   style={{
    position: 'absolute',
    top: slideAnim, //animate from bottom
    left: 0,
    right: 0,
    height: screenHeight * 0.6,
    backgroundColor: darkMode ? '#2d1e25' : 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 4,
    elevation: 10,
    paddingHorizontal: 12,
    paddingTop: 12,
    zIndex: 999,
  }}>
    <TouchableOpacity
  onPress={closeRouteView}
  style={{
    padding: 8,
    backgroundColor: darkMode ? '#444' : '#e0e0e0',
    borderRadius: 8,
    marginBottom: 8,
  }}
>
  <Text style={{ textAlign: 'center', fontWeight: '600', color : textColor }}>
    🔙 Exit Route View
  </Text>
</TouchableOpacity>

    <Text style={{ fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 4, color : textColor }}>
      🚌 Viewing Route: {viewingService}
    </Text>

    <RouteStopsDisplay
      stops={routeStops}
      selectedStop={selectedStop}
      onSelectStop={onSelectStopFromList}
      flatListRef={routeListRef}
      filteredStops={filteredStops}
  filteredServices={filteredServices}
  handleSelectService={handleSelectService}
  textColor={textColor}
  darkMode={darkMode}
    />
  </Animated.View>
)}



    </View>
{initialLoading ? (
  <View style={styles.loadingOverlay}>
    <Video
      source={require('./assets/animations/loading-bus.mp4')}
      style={{ width: 300, height: 300 }}
      resizeMode="contain"
      isLooping
      shouldPlay
      isMuted
    />
    <Text style={{ marginTop: 10, fontSize: 16, color: textColor }}>Loading bus arrival timings...</Text>
  </View>
) : loading && (
  <Animated.View style={[styles.loadingOverlay, { opacity: fadeAnim }]}>
    <ActivityIndicator size="large" color="#007AFF" />
    <Text style={{ marginTop: 10, fontSize: 16, color : textColor }}>Refreshing bus arrivals...</Text>
  </Animated.View>
)}


{error && (
  <View style={styles.errorOverlay}>
    <Text style={[styles.errorText, { color : textColor }]}>{error}</Text>
  </View>
)}


<DonationModal visible={showDonation} onClose={() => setShowDonation(false)} />
  </SafeAreaView>
);

}

const styles = StyleSheet.create({

  safeArea: {
  flex: 1,
  backgroundColor: 'white', 
},

container: {
    flex: 1,
    justifyContent: 'flex-start', 
    padding: 4,
  },

map: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    fontSize: 16,
  },
  selectedStopText: {
    fontSize: 14,
    color: 'gray',
    marginTop: 8,
    textAlign: 'center',
  },

  floatingButton:{
    position:'absolute',
    top:70,
    right:20,
    backgroundColor:'white',
      borderRadius: 24,
  padding: 10,
  elevation: 5,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
  zIndex: 999,
  },
 
mapContainer: {
    position: 'relative',
    height: 300, 
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 70,
    marginBottom: 10,
    marginHorizontal: 4,
  },

autocompleteContainer: {
  position: 'absolute',
  top: 10,
  left: 10,
  right: 10,
  backgroundColor: 'white',
  borderRadius: 8,
  paddingHorizontal: 8,
  paddingVertical: 4,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.2,
  shadowRadius: 2,
  elevation: 5,
  zIndex: 999,
},
 arrivalListContainer: {
    height: 270, 
    marginTop: 10,
  },

 

timing: {
  fontSize: 14,
  marginVertical: 2,
},
busCardGroup: {

  borderRadius: 12,
  padding: 10,
  marginBottom: 12,
  elevation: 2, 
},

arrivalRow: {
  flexDirection: 'row',
  justifyContent: 'space-around', 
  alignItems: 'center',
},

busSegment: {
  width: 100,
  alignItems: 'center',
  borderWidth: 2,
  borderRadius: 10,
  marginHorizontal: 4,
  padding: 6,
  backgroundColor: 'white',
},


serviceHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingVertical: 6,
  paddingHorizontal: 10,
 
  borderRadius: 8,
  marginBottom: 4,
},

serviceNo: {
  fontSize: 16,
  fontWeight: 'bold',

},

serviceLink: {
  fontSize: 14,

  fontStyle: 'italic',
},

routeContainer: {

  borderRadius: 8,
  padding: 12,
  margin: 8,
  maxHeight: 300,
},
routeHeader: {
  fontSize: 16,
  fontWeight: 'bold',
  color: '#333',
  marginBottom: 4,
},
routeSubHeader: {
  fontSize: 12,
  color: '#666',
  marginBottom: 12,
},
stopItem: {
  flexDirection: 'row',
  alignItems: 'center',
  padding: 8,
  borderBottomWidth: 1,
  marginBottom: 2,
  borderRadius: 4,
},

disabledStop: {
  opacity: 0.6,
  backgroundColor: '#f5f5f5',
},
stopInfo: {
  flexDirection: 'row',
  alignItems: 'center',
  flex: 1,
},
stopNumber: {
  fontSize: 12,
  fontWeight: 'bold',
  color: '#666',
  minWidth: 30,
  textAlign: 'center',
},
stopDetails: {
  flex: 1,
  marginLeft: 8,
},
stopName: {
  fontSize: 14,
  color: '#333',
  fontWeight: '500',
},
currentStopText: {
  color: '#2196f3',
  fontWeight: 'bold',
},
stopCode: {
  fontSize: 11,
  color: '#999',
  marginTop: 2,
},
currentIndicator: {
  fontSize: 16,
  marginRight: 8,
},
noLocationIcon: {
  fontSize: 12,
  marginRight: 8,
},
routeList: {
  maxHeight: 200,
},
noRouteText: {
  textAlign: 'center',
  color: '#999',
  fontStyle: 'italic',
},


//Favourite stop
selectedStopRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  paddingHorizontal: 12,
  paddingVertical: 8,
  backgroundColor: '#f9f9f9',
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#ddd',
  marginBottom: 10,
  marginHorizontal: 10,
},

selectedStopLabel: {
  fontSize: 16,
  fontWeight: '500',
  color: '#333',
},

//Live arrival header
arrivalHeader:{
  fontSize:14,
  fontWeight:'600',
  marginTop:10,
  marginBottom:2,
    color: '#333',
},
updatedText: {
  fontSize: 11,
  color: 'gray',
  textAlign: 'center',
  marginBottom: 2,
},

arrivalHeaderBox: {
  paddingBottom: 4,
  marginBottom: 6,

  borderColor: '#eee',
  marginHorizontal: 4,
},

stopSelectorRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: 12,
  margin: 10,
  backgroundColor: '#f9f9f9',
  borderRadius: 10,
  elevation: 2,
},
selectedStopLabel: {
  fontSize: 16,
  fontWeight: '600',
},
loadingOverlay: {
  ...StyleSheet.absoluteFillObject,
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: 'white',
  zIndex: 999,
},

errorOverlay: {
  ...StyleSheet.absoluteFillObject,
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: 'white',
  zIndex: 999,
},


});