// Static display metadata for map-based demand visualizations (e.g. the
// driver app's "Hot Cities Right Now" map). There are no lat/lng or
// geography columns anywhere in the schema — from_location is a free-text
// "City, ST" string — so city names are geocoded via this small, hardcoded
// lookup rather than a general geocoding service. Mirrors the closed 24-city
// list drivers can post rides from (see apps/driver/src/data/supportedCities.ts)
// and apps/admin/src/lib/cityCentroids.ts's identical admin-side copy, even
// though only NJ/NY/Philadelphia rows will ever reach get_driver_city_demand()
// after its scope filter.
export const CITY_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  // Pennsylvania
  'Philadelphia|PA': { lat: 39.9526, lng: -75.1652 },
  'Pittsburgh|PA': { lat: 40.4406, lng: -79.9959 },
  'Allentown|PA': { lat: 40.6084, lng: -75.4902 },
  'Erie|PA': { lat: 42.1292, lng: -80.0851 },
  'Reading|PA': { lat: 40.3356, lng: -75.9269 },
  'Scranton|PA': { lat: 41.4090, lng: -75.6624 },
  'Bethlehem|PA': { lat: 40.6259, lng: -75.3705 },
  'Lancaster|PA': { lat: 40.0379, lng: -76.3055 },

  // New York
  'New York City|NY': { lat: 40.7128, lng: -74.0060 },
  'Buffalo|NY': { lat: 42.8864, lng: -78.8784 },
  'Rochester|NY': { lat: 43.1566, lng: -77.6088 },
  'Albany|NY': { lat: 42.6526, lng: -73.7562 },
  'Syracuse|NY': { lat: 43.0481, lng: -76.1474 },
  'Yonkers|NY': { lat: 40.9312, lng: -73.8988 },
  'New Rochelle|NY': { lat: 40.9115, lng: -73.7824 },
  'Schenectady|NY': { lat: 42.8142, lng: -73.9396 },

  // New Jersey
  'Newark|NJ': { lat: 40.7357, lng: -74.1724 },
  'Jersey City|NJ': { lat: 40.7178, lng: -74.0431 },
  'Paterson|NJ': { lat: 40.9168, lng: -74.1718 },
  'Elizabeth|NJ': { lat: 40.6640, lng: -74.2107 },
  'Trenton|NJ': { lat: 40.2171, lng: -74.7429 },
  'Camden|NJ': { lat: 39.9259, lng: -75.1196 },
  'Atlantic City|NJ': { lat: 39.3643, lng: -74.4229 },
  'New Brunswick|NJ': { lat: 40.4862, lng: -74.4518 },
};
