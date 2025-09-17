
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const STORAGE_KEY = 'bus_reminders_v1';

/** Show alerts even when app is foreground */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission() {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const { status: newStatus } = await Notifications.requestPermissionsAsync();
    if (newStatus !== 'granted') throw new Error('Notification permission denied');
  }
}

/** Load & save reminders */
async function loadReminders() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
async function saveReminders(map) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

/**
 * Create a stable key per reminder (stop+service)
 *Avoid using the specific EstimatedArrival string because it shifts.
 */
function reminderKey({ stopCode, serviceNo, slot }) {
   return `${stopCode}::${serviceNo}::${slot}`; // slot = 1|2|3
 }


/**
 * Schedule or update a reminder for a bus arrival.
 * - etaISO: ISO string from LTA (NextBus.EstimatedArrival)
 * - leadMinutes: how many minutes *before* arrival to alert (e.g., 2/5/8)
 * Returns: { id, fireDate }
 */
export async function scheduleBusReminder({ stopCode, stopDesc, serviceNo,slot, etaISO, leadMinutes = 5 }) {
  await ensureNotificationPermission();

  if (!etaISO) throw new Error('ETA missing');
  const eta = new Date(etaISO).getTime();
  if (!Number.isFinite(eta)) throw new Error('Bad ETA');

  // When it should fire
const targetMs = Math.max(Date.now() + 5000, eta - leadMinutes * 60 * 1000); // ≥5s in the future
 const target = new Date(targetMs);
 const minsToGo = Math.max(0, Math.round((eta - targetMs) / 60000)); // real mins at fire time (handles clamp)
  // Title & body
  const title = `Bus ${serviceNo} arriving soon`;
  const body = `${stopDesc} (${stopCode}) • about ${minsToGo} min to go`;

  // Schedule
  const id = await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { stopCode, serviceNo, etaISO } },
    trigger: { date: target },
  });

  // Persist
  const map = await loadReminders();
 map[reminderKey({ stopCode, serviceNo, slot })] = {
   id, stopCode, stopDesc, serviceNo, slot, etaISO, leadMinutes, fireAt: target.getTime()
 };
  await saveReminders(map);

  return { id, fireDate: target };
}

/** Cancel an existing reminder for stop+service */
export async function cancelBusReminder({ stopCode,slot, serviceNo }) {
  const key = reminderKey({ stopCode, serviceNo, slot });
  const map = await loadReminders();
  const entry = map[key];
  if (entry?.id) {
    await Notifications.cancelScheduledNotificationAsync(entry.id);
  }
  delete map[key];
  await saveReminders(map);
}

/**
 * Re-sync reminders when ETAs change:
 * Called after refreshing arrivals for a stop.
 * `services` is array from LTA: [{ServiceNo, NextBus, NextBus2, NextBus3}, ...]
 */
export async function resyncRemindersForStop({ stopCode, stopDesc, services }) {
  const map = await loadReminders();
  let changed = false;

  for (const svc of services) {
  
const slots = [
     { slot: 1, eta: svc.NextBus?.EstimatedArrival },
     { slot: 2, eta: svc.NextBus2?.EstimatedArrival },
     { slot: 3, eta: svc.NextBus3?.EstimatedArrival },
   ];
   for (const { slot, eta } of slots) {
     const key = reminderKey({ stopCode, serviceNo: svc.ServiceNo, slot });
     const entry = map[key];
     if (!entry) continue;

     const newETA = eta || null;
     if (!newETA) {
       if (entry.id) await Notifications.cancelScheduledNotificationAsync(entry.id);
       delete map[key]; changed = true; continue;
     }

     const nextFire = Math.max(Date.now() + 5000, new Date(newETA).getTime() - (entry.leadMinutes ?? 5) * 60000);
     const drift = Math.abs((entry.fireAt ?? 0) - nextFire);
     if (drift > 30 * 1000) {
       if (entry.id) await Notifications.cancelScheduledNotificationAsync(entry.id);

       const minsAtFire = Math.max(0, Math.round((new Date(newETA).getTime() - nextFire) / 60000));
       const id = await Notifications.scheduleNotificationAsync({
         content: {
           title: `Bus ${svc.ServiceNo} arriving soon`,
           body: `${stopDesc} (${stopCode}) • about ${minsAtFire} min to go`,
           data: { stopCode, serviceNo: svc.ServiceNo, slot, etaISO: newETA },
         },
         trigger: { date: new Date(nextFire) },
       });

       map[key] = { ...entry, id, etaISO: newETA, fireAt: nextFire };
       changed = true;
     }
   }
  }

  if (changed) await saveReminders(map);
}

/** For UI toggles: check if a reminder exists for a stop+service */
export async function hasReminder({ stopCode, serviceNo,slot }) {
  const map = await loadReminders();
  return !!map[reminderKey({ stopCode, serviceNo,slot })];
}

/** Read all reminders for debugging/UI */
export async function listReminders() {
  return await loadReminders();
}
