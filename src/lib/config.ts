export const APP_CONFIG = {
  appName: "CityReport",
  municipalityName: process.env.NEXT_PUBLIC_CITY_NAME ?? "Your City",
  emergencyNumber: process.env.NEXT_PUBLIC_EMERGENCY_NUMBER ?? "10111",
  map: {
    lat: parseFloat(process.env.NEXT_PUBLIC_MAP_LAT ?? "-26.2041"),
    lng: parseFloat(process.env.NEXT_PUBLIC_MAP_LNG ?? "28.0473"),
    zoom: parseInt(process.env.NEXT_PUBLIC_MAP_ZOOM ?? "13", 10),
  },
  adminTokenHeader: "x-admin-token",
} as const;
