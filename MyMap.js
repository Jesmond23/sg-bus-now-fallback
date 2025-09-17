
import React from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import MapView, { PROVIDER_GOOGLE, UrlTile } from "react-native-maps";

const isExpoGo = Constants.appOwnership === "expo";

export default function MyMap() {
  const providerProps =
    Platform.OS === "android" && !isExpoGo ? { provider: PROVIDER_GOOGLE } : {};

  return (
    <MapView
      style={{ flex: 1 }}
      {...providerProps}
      mapType="standard"
      initialRegion={{
        latitude: 1.3521,
        longitude: 103.8198,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
    >
      {/* Fallback tiles for Expo Go on Android (avoids beige map) */}
      {isExpoGo && Platform.OS === "android" && (
        <UrlTile
          urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
        />
      )}
    </MapView>
  );
}
