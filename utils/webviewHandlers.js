
export function handleWebViewMessage(e, navigation) {
  const msg = JSON.parse(e.nativeEvent.data || '{}');
  if (msg.type === 'labelClick') {
    const stop = {
      BusStopCode: msg.code,
      Description: msg.desc,
      Latitude: msg.lat,
      Longitude: msg.lng
    };
    navigation.navigate('BusStopDetails', { stop });
  }
}
