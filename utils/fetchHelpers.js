// utils/fetchHelpers.js
import LTA_API_Key from '../apikey';

export const fetchBusRoute = async (serviceNo) => {
  try {
    const response = await fetch(
      `https://datamall2.mytransport.sg/ltaodataservice/BusRoutes?$filter=ServiceNo eq '${serviceNo}'`,
      {
        headers: {
          AccountKey: LTA_API_Key,
          accept: 'application/json',
        },
      }
    );
    const json = await response.json();
    return json.value; // ← Don't sort yet!
  } catch (err) {
    console.error("❌ Failed to fetch route for", serviceNo, err);
    return [];
  }
};
