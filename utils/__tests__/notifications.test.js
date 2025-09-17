import { scheduleNotification } from '../notifications';
import * as Notifications from 'expo-notifications';

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2025-08-20T12:00:00Z'));
  jest.clearAllMocks();        //clear calls from previous tests
});

afterEach(() => {
  jest.useRealTimers();        //prevent bleed into other files
});

test('schedules when >= 10s from now', async () => {
  const bus = { ServiceNo: '176', EstimatedArrival: '2025-08-20T12:03:00Z' };
  const id = await scheduleNotification(bus);
  expect(id).toBe('mock-id');
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled();
});

test('skips when < 10s window', async () => {
  const bus = { ServiceNo: '176', EstimatedArrival: '2025-08-20T12:00:05Z' };
  const id = await scheduleNotification(bus);
  expect(id).toBeNull();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});
