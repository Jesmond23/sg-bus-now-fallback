// src/notifications.js
import * as Notifications from 'expo-notifications';

export async function scheduleNotification(bus) {
  if (!bus?.EstimatedArrival) return null;
  const arrival = new Date(bus.EstimatedArrival).getTime();
  const t = arrival - Date.now() - 60_000; // 1 min before
  if (t < 10_000) return null;             // skip if <10s from now
  return Notifications.scheduleNotificationAsync({
    content: { title: `Bus ${bus.ServiceNo}`, body: 'Arriving soon' },
    trigger: { date: new Date(Date.now() + t), channelId: 'bus-alerts' }
  });
}
