      import React, {useEffect, useState, useRef} from 'react';
      import {View, Text, FlatList, Button, TouchableOpacity, StyleSheet, Animated, Easing, Image} from 'react-native'
      import AsyncStorage from '@react-native-async-storage/async-storage';
      import { useNavigation } from '@react-navigation/native';
      import LTA_API_Key from './apikey';
      const USE_MOCK_DATA = false;

      import { SafeAreaView } from 'react-native-safe-area-context';

      import { useTheme } from './ThemeContext';

      import DonationModal from './DonationModal';
      import heartIcon from './assets/icons/hearts.png';


      import { useContext } from 'react';
      import { FavoriteContext } from './FavoriteContext';

      const ROUTES_JSON_URL = 'https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_routes.json';

      import * as Haptics from 'expo-haptics';

      export default function BusStopDetailScreen({route}){

        
      const { stop, preview, useMockData: legacyMockFlag } = route.params || {};
      const useMock = !!(preview?.useMockData ?? legacyMockFlag);

        const { darkMode } = useTheme();

        const backgroundColor = darkMode ? '#121212' : '#fff';
      const textColor = darkMode ? '#eee' : '#222';
      const cardColor = darkMode ? '#2d1e25' : '#fff'; 
      const borderColor = darkMode ? '#444' : '#ccc';

      const scaleAnim = useRef(new Animated.Value(1)).current;

      const triggerHeartPulse = () => {
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.5,
            duration: 150,
            easing: Easing.ease,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 150,
            easing: Easing.ease,
            useNativeDriver: true,
          }),
        ]).start();
      };


      const [donationVisible, setDonationVisible] = useState(false);

      const { favorites, toggleFavorite } = useContext(FavoriteContext);
      const [isFavorite, setIsFavorite] = useState(
        stop ? favorites.includes(stop.BusStopCode) : false
      );



      useEffect(() => {
        setIsFavorite(favorites.includes(stop.BusStopCode));
      }, [favorites, stop.BusStopCode]);


        const [arrivals, setArrivals] = useState([]);
      
        const navigation = useNavigation();


        //Touchable Opacity 
        const [busStops, setBusStops] = useState([]);


      useEffect(() => {
        const loadAndFetch = async () => {
          const mapping = await loadBusStops();   // builds BusStopCode → Description map
          await fetchArrival(mapping);            // use real or mock
          loadFavorite();
        };
        loadAndFetch();
      }, [stop?.BusStopCode]); // refetch if user navigates to a different stop

      useEffect(() => {
        const loadAndFetch = async () => {
        const mapping = await loadBusStops();     // mapping returned
        await fetchArrival(mapping);              // pass it in
        loadFavorite();
      };

        loadAndFetch();
      }, []);

        //Bus Stop Name Mapping
        const [busStopsMap, setBusStopsMap] = useState({});
      const loadBusStops = async () => {
        let skip = 0;
        let allStops = [];
        let hasMore = true;

        while (hasMore) {
          const res = await fetch(
            `https://datamall2.mytransport.sg/ltaodataservice/BusStops?$skip=${skip}`,
            {
              headers: {
                AccountKey: LTA_API_Key,
                accept: 'application/json',
              },
            }
          );

          const data = await res.json();
          if (data?.value?.length > 0) {
            allStops = [...allStops, ...data.value];
            skip += 500;
          } else {
            hasMore = false;
          }
        }

        const mapping = {};
        allStops.forEach((stop) => {
          mapping[stop.BusStopCode] = stop.Description;
        });

        setBusStops(allStops);
        setBusStopsMap(mapping);

        return mapping; //return map directly
      };
      const fetchArrival = async (busStopsMapArg) => {
        try {
          if (useMock) {
            // ... your existing mock code (unchanged)
            return;
          }

          // ensure routes are cached (used to derive a nicer destination name)
          if (!global.cachedRoutes) {
            const routeRes = await fetch(ROUTES_JSON_URL);
            global.cachedRoutes = await routeRes.json();
          }

          const res = await fetch(
            `https://datamall2.mytransport.sg/ltaodataservice/v3/BusArrival?BusStopCode=${stop.BusStopCode}`,
            { headers: { AccountKey: LTA_API_Key, accept: 'application/json' } }
          );

          if (!res.ok) {
            console.warn('BusArrival fetch failed:', res.status, await res.text());
            setArrivals([]); // fail gracefully
            return;
          }

          const data = await res.json();
          const svcs = Array.isArray(data?.Services) ? data.Services : [];

          // Filter out services that have no times at all (optional)
          const cleaned = svcs.filter(s =>
            s?.NextBus?.EstimatedArrival || s?.NextBus2?.EstimatedArrival || s?.NextBus3?.EstimatedArrival
          );

          // Add a nicer FinalStopDesc using cached routes if possible
          const withFinals = cleaned.map(svc => {
            let finalDesc = '';
            try {
              const variants = global.cachedRoutes?.filter(r => r.ServiceNo === svc.ServiceNo) || [];
              // prefer the direction that includes THIS stop; else longest
              const grouped = {};
              for (const r of variants) {
                const key = `${r.Direction}-${r.OriginCode}-${r.DestinationCode}`;
                (grouped[key] ||= []).push(r);
              }
              let best = Object.values(grouped).find(arr => arr.some(r => r.BusStopCode === stop.BusStopCode));
              if (!best) best = Object.values(grouped).sort((a,b)=>b.length-a.length)[0];
              const last = best?.[best.length - 1];

              // use mapping for a human label
              if (last?.DestinationCode) {
                finalDesc = busStopsMapArg?.[last.DestinationCode] || `Stop ${last.DestinationCode}`;
              }
            } catch {}

            return { ...svc, FinalStopDesc: finalDesc };
          });

          // Sort by numeric-ish service number (keeps “2” before “10”)
          withFinals.sort((a,b) => (parseInt(a.ServiceNo) || 0) - (parseInt(b.ServiceNo) || 0));

          // finally update UI
          setArrivals(withFinals);

        } catch (e) {
          console.error('Error fetching arrivals:', e);
          setArrivals([]); // avoid silent failure
        }
      };


        const loadFavorite = async ()=>{
          const favs = JSON.parse(await AsyncStorage.getItem('favorites')) || [];
          setIsFavorite(favs.includes(stop.BusStopCode));
        };


        const getMins = (isoTime) => {
        if (!isoTime) return '-';
        const arrival = new Date(isoTime);
        const now = new Date();
        const diff = Math.max(Math.round((arrival - now) / 60000), 0);
        return `${diff} min`;
      };

      const getBusTypeLabel = (type) => {
        switch (type) {
          case 'SD': return 'Single';
          case 'DD': return 'Double';
          case 'BD': return 'Bendy';
          default: return '';
        }
      };

      const getLoadWidth = (load) => {
        switch (load) {
          case 'SEA': return '25%';   // green — minimal load → small bar
          case 'SDA': return '60%';   // orange — moderate load → medium bar
          case 'LSD': return '100%';  // red — full load → full bar
          default: return '0%';
        }
      };


        const getLoadColor = (load) => {
        switch (load) {
          case 'SEA': return 'green';   // Seats Available
          case 'SDA': return 'orange';  // Standing Available
          case 'LSD': return 'red';     // Limited Standing
          default: return 'gray';       // Unknown
        }
      };

      //Pass to routeDetailScreen
      const fetchRouteForService = async (serviceNo) => {
          const response = await fetch(
            `https://datamall2.mytransport.sg/ltaodataservice/BusRoutes?$filter=ServiceNo eq '${serviceNo}'&$orderby=Direction,StopSequence`,
            {
              headers: {
                AccountKey: LTA_API_Key,
                accept: 'application/json',
              },
            }
          );
          const data = await response.json();
          return data.value.map(stop => ({
            BusStopCode: stop.BusStopCode,
            Description: busStopsMap[stop.BusStopCode] || `Stop ${stop.BusStopCode}`,
            RoadName: stop.RoadName,
          }));
        };
      return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <View style={[styles.container, { backgroundColor }]}>
            {/* Top bar */}
            <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Text style={[styles.backButtonText, { color : textColor }]}>← Back</Text>
      </TouchableOpacity>
              <Text style={[styles.stopName, { color : textColor }]}>{stop.Description}</Text>
      <View style={styles.headerButtons}>
        <TouchableOpacity
          onPress={() => {
            toggleFavorite(stop.BusStopCode);
            triggerHeartPulse();
            Haptics.selectionAsync();
          }}
        >
          <Animated.Text style={{ fontSize: 20, transform: [{ scale: scaleAnim }] }}>
            {isFavorite ? '❤️' : '🤍'}
          </Animated.Text>
        </TouchableOpacity>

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


            </View>

            <Text style={[styles.roadName, {color : textColor }]}>{stop.RoadName}</Text>

            {/* Bus Service List */}
            <FlatList
              data={arrivals}
              keyExtractor={(item) => item.ServiceNo}
              contentContainerStyle={{ paddingBottom: 100 }}
      renderItem={({ item }) => (
      <TouchableOpacity
                    style={[
          styles.busCard,
          {
            backgroundColor: cardColor,
            borderColor: borderColor,
          },
        ]}
                  onPress={async () => {
        const serviceNo = item.ServiceNo;
        const destinationCode = item.NextBus?.DestinationCode;

        const ROUTES_JSON_URL = 'https://raw.githubusercontent.com/Jesmond23/sg-bus-data/main/bus_routes.json';

        // Load cached routes if not already
        if (!global.cachedRoutes) {
          const response = await fetch(ROUTES_JSON_URL);
          const data = await response.json();
          global.cachedRoutes = data;
          console.log("Cached routes loaded:", global.cachedRoutes.length);
        }

        // Filter by service number
        const routeData = global.cachedRoutes
          .filter(r => r.ServiceNo === serviceNo)
          .sort((a, b) => a.StopSequence - b.StopSequence);

        if (!routeData.length) {
          alert("No route found for this service.");
          return;
        }

        // Group by direction + origin/destination
        const grouped = {};
        for (let r of routeData) {
          const key = `${r.Direction}-${r.OriginCode}-${r.DestinationCode}`;
          if (!grouped[key]) grouped[key] = [];
          grouped[key].push(r);
        }

        // Try to find direction that includes the current stop
        let bestRoute = null;
        for (const stops of Object.values(grouped)) {
          if (stops.some(s => s.BusStopCode === stop.BusStopCode)) {
            bestRoute = stops;
            break;
          }
        }

        // Fallback: pick longest direction
        if (!bestRoute) {
          bestRoute = Object.values(grouped).sort((a, b) => b.length - a.length)[0];
        }

        const sorted = bestRoute.sort((a, b) => a.StopSequence - b.StopSequence);

        // Map with bus stop data
        const stopMap = new Map(busStops.map(s => [s.BusStopCode, s]));
        const fullStops = sorted
          .map((r) => ({
            ...r,
            ...stopMap.get(r.BusStopCode),
          }))
          .filter((s) => s.Latitude && s.Longitude);

        navigation.navigate('RouteDetailScreen', {
          serviceNo,
          stops: fullStops,
          currentStopCode: stop.BusStopCode, // Trigger BusDot pulsing
        });
      }}

                  >
          {/* Left: Bus Number */}
          <View style={styles.leftColumn}>
            <Text style={[styles.serviceNumber, { color : textColor }]}>{item.ServiceNo}</Text>
          </View>

          {/* Right: Destination + 3 arrival timings */}
          <View style={styles.rightColumn}>
        <Text style={[styles.destination, { color : textColor }]}>
        To {item.NextBus?.DestinationCode && busStopsMap[item.NextBus.DestinationCode]
          ? busStopsMap[item.NextBus.DestinationCode]
          : item.FinalStopDesc || 'Unknown Destination'}
      </Text>

            <View style={styles.arrivalRow}>
              {[item.NextBus, item.NextBus2, item.NextBus3].map((bus, idx) => (
                <View key={idx} style={styles.arrivalTime}>
                  <Text style={{ color: getLoadColor(bus?.Load), fontSize: 16, fontWeight: '600' }}>
                    {getMins(bus?.EstimatedArrival).replace(' min', '')}
                  </Text>

                  <Text style={[styles.arrivalType, { color : textColor }]}>
                    {getBusTypeLabel(bus?.Type)}
                  </Text>

                  <View style={styles.loadBarContainer}>
                    <View
                      style={[
                        styles.loadBarFill,
                        {
                          backgroundColor: getLoadColor(bus?.Load),
                          width: getLoadWidth(bus?.Load),
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
      </TouchableOpacity>
      )}


            />
          </View>
          <DonationModal visible={donationVisible} onClose={() => setDonationVisible(false)} />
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
          padding: 16,
          backgroundColor: 'white',
      
        },
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 8, 
          marginBottom: 8,
        },
        backArrow: {
          fontSize: 24,
          color: '#000',
        },
        stopName: {
          fontSize: 16,
          fontWeight: 'bold',
          flex: 1,
          textAlign: 'center',
          marginHorizontal: 16,
        },
        roadName: {
          fontSize: 14,
          color: '#666',
          marginBottom: 16,
        },

      arrivalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
      },

      arrivalTime: {
        alignItems: 'center',
        flex: 1,
      },

      arrivalType: {
        fontSize: 12,
        color: '#555',
        marginTop: 4,
      },
      busCard: {
        flexDirection: 'row',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#999',
        backgroundColor: '#fff',
        marginBottom: 12,
        alignItems: 'center',
      },

      leftColumn:{
        width:60,
        justifyContent:'center',
        alignItems:'center',
      },

      serviceNumber:{
        fontSize:28,
        fontWeight:'bold',
        color:"#000",
      },
      rightColumn:{
        flex:1,
        paddingLeft:12,
      },

      destination:{
        fontSize:13,
        fontWeight:'500',
        color:'#333',
        marginBottom:6,
      },
      loadBarContainer: {
        width: '50%', // adjust for shorter bar
        height: 6,
        backgroundColor: '#eee',
        borderRadius: 4,
        marginTop: 4,
        alignSelf: 'center', 
        overflow: 'hidden',
      },

      loadBarFill: {
        height: '100%',
        borderRadius: 4,
      },

      backButton: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        borderRadius: 8,
      },
      backButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#333',
      },

      headerButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7, 
      },

      circleButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 7, 
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 3,
      },


      });
