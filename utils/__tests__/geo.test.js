import { haversine, nearbyStopsFromPoint } from '../geo';

test('haversine returns ~0 for identical points', () => {
  expect(haversine(1.3, 103.8, 1.3, 103.8)).toBeCloseTo(0, 5);
});

test('nearbyStopsFromPoint filters by radius and sorts by distance', () => {
  const all = [
    { BusStopCode: 'A', Latitude: 1.3000, Longitude: 103.8000 },
    { BusStopCode: 'B', Latitude: 1.3010, Longitude: 103.8000 },
    { BusStopCode: 'C', Latitude: 1.3100, Longitude: 103.8000 }, // too far
  ];
  const list = nearbyStopsFromPoint(all, 1.3000, 103.8000, 150);
  expect(list.map(s => s.BusStopCode)).toEqual(['A','B']);
});
