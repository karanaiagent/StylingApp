export type CityOption = {
  name: string;
  lat: number;
  lng: number;
};

/** Major cities for location search (India-first + global). */
export const CITY_SUGGESTIONS: CityOption[] = [
  // India
  { name: 'Mumbai, IN', lat: 19.076, lng: 72.8777 },
  { name: 'Delhi, IN', lat: 28.6139, lng: 77.209 },
  { name: 'Bengaluru, IN', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad, IN', lat: 17.385, lng: 78.4867 },
  { name: 'Chennai, IN', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata, IN', lat: 22.5726, lng: 88.3639 },
  { name: 'Pune, IN', lat: 18.5204, lng: 73.8567 },
  { name: 'Ahmedabad, IN', lat: 23.0225, lng: 72.5714 },
  { name: 'Jaipur, IN', lat: 26.9124, lng: 75.7873 },
  { name: 'Surat, IN', lat: 21.1702, lng: 72.8311 },
  { name: 'Lucknow, IN', lat: 26.8467, lng: 80.9462 },
  { name: 'Kanpur, IN', lat: 26.4499, lng: 80.3319 },
  { name: 'Nagpur, IN', lat: 21.1458, lng: 79.0882 },
  { name: 'Indore, IN', lat: 22.7196, lng: 75.8577 },
  { name: 'Bhopal, IN', lat: 23.2599, lng: 77.4126 },
  { name: 'Patna, IN', lat: 25.5941, lng: 85.1376 },
  { name: 'Chandigarh, IN', lat: 30.7333, lng: 76.7794 },
  { name: 'Kochi, IN', lat: 9.9312, lng: 76.2673 },
  { name: 'Thiruvananthapuram, IN', lat: 8.5241, lng: 76.9366 },
  { name: 'Coimbatore, IN', lat: 11.0168, lng: 76.9558 },
  { name: 'Madurai, IN', lat: 9.9252, lng: 78.1198 },
  { name: 'Mysuru, IN', lat: 12.2958, lng: 76.6394 },
  { name: 'Visakhapatnam, IN', lat: 17.6868, lng: 83.2185 },
  { name: 'Vadodara, IN', lat: 22.3072, lng: 73.1812 },
  { name: 'Rajkot, IN', lat: 22.3039, lng: 70.8022 },
  { name: 'Nashik, IN', lat: 19.9975, lng: 73.7898 },
  { name: 'Ranchi, IN', lat: 23.3441, lng: 85.3096 },
  { name: 'Guwahati, IN', lat: 26.1445, lng: 91.7362 },
  { name: 'Bhubaneswar, IN', lat: 20.2961, lng: 85.8245 },
  { name: 'Noida, IN', lat: 28.5355, lng: 77.391 },
  { name: 'Gurugram, IN', lat: 28.4595, lng: 77.0266 },
  { name: 'Ghaziabad, IN', lat: 28.6692, lng: 77.4538 },
  { name: 'Faridabad, IN', lat: 28.4089, lng: 77.3178 },
  { name: 'Amritsar, IN', lat: 31.634, lng: 74.8723 },
  { name: 'Ludhiana, IN', lat: 30.901, lng: 75.8573 },
  { name: 'Dehradun, IN', lat: 30.3165, lng: 78.0322 },
  { name: 'Shimla, IN', lat: 31.1048, lng: 77.1734 },
  { name: 'Goa, IN', lat: 15.2993, lng: 74.124 },
  { name: 'Varanasi, IN', lat: 25.3176, lng: 82.9739 },
  { name: 'Agra, IN', lat: 27.1767, lng: 78.0081 },
  { name: 'Jodhpur, IN', lat: 26.2389, lng: 73.0243 },
  { name: 'Udaipur, IN', lat: 24.5854, lng: 73.7125 },
  { name: 'Srinagar, IN', lat: 34.0837, lng: 74.7973 },
  { name: 'Jammu, IN', lat: 32.7266, lng: 74.857 },
  { name: 'Mangaluru, IN', lat: 12.9141, lng: 74.856 },
  { name: 'Tiruchirappalli, IN', lat: 10.7905, lng: 78.7047 },
  { name: 'Aurangabad, IN', lat: 19.8762, lng: 75.3433 },
  { name: 'Jabalpur, IN', lat: 23.1815, lng: 79.9864 },
  { name: 'Gwalior, IN', lat: 26.2183, lng: 78.1828 },
  { name: 'Raipur, IN', lat: 21.2514, lng: 81.6296 },
  { name: 'Allahabad (Prayagraj), IN', lat: 25.4358, lng: 81.8463 },
  { name: 'Meerut, IN', lat: 28.9845, lng: 77.7064 },
  { name: 'Jamshedpur, IN', lat: 22.8046, lng: 86.2029 },
  { name: 'Asansol, IN', lat: 23.6739, lng: 86.9524 },
  { name: 'Dhanbad, IN', lat: 23.7957, lng: 86.4304 },
  { name: 'Vijayawada, IN', lat: 16.5062, lng: 80.648 },
  { name: 'Warangal, IN', lat: 17.9689, lng: 79.5941 },
  { name: 'Tiruppur, IN', lat: 11.1085, lng: 77.3411 },
  { name: 'Salem, IN', lat: 11.6643, lng: 78.146 },
  { name: 'Kozhikode, IN', lat: 11.2588, lng: 75.7804 },
  { name: 'Thrissur, IN', lat: 10.5276, lng: 76.2144 },
  { name: 'Alappuzha, IN', lat: 9.4981, lng: 76.3388 },

  // Middle East / Asia
  { name: 'Dubai, AE', lat: 25.2048, lng: 55.2708 },
  { name: 'Abu Dhabi, AE', lat: 24.4539, lng: 54.3773 },
  { name: 'Sharjah, AE', lat: 25.3463, lng: 55.4209 },
  { name: 'Doha, QA', lat: 25.2854, lng: 51.531 },
  { name: 'Riyadh, SA', lat: 24.7136, lng: 46.6753 },
  { name: 'Jeddah, SA', lat: 21.4858, lng: 39.1925 },
  { name: 'Singapore', lat: 1.3521, lng: 103.8198 },
  { name: 'Kuala Lumpur, MY', lat: 3.139, lng: 101.6869 },
  { name: 'Bangkok, TH', lat: 13.7563, lng: 100.5018 },
  { name: 'Jakarta, ID', lat: -6.2088, lng: 106.8456 },
  { name: 'Manila, PH', lat: 14.5995, lng: 120.9842 },
  { name: 'Hong Kong', lat: 22.3193, lng: 114.1694 },
  { name: 'Tokyo, JP', lat: 35.6762, lng: 139.6503 },
  { name: 'Osaka, JP', lat: 34.6937, lng: 135.5023 },
  { name: 'Seoul, KR', lat: 37.5665, lng: 126.978 },
  { name: 'Beijing, CN', lat: 39.9042, lng: 116.4074 },
  { name: 'Shanghai, CN', lat: 31.2304, lng: 121.4737 },
  { name: 'Taipei, TW', lat: 25.033, lng: 121.5654 },
  { name: 'Kathmandu, NP', lat: 27.7172, lng: 85.324 },
  { name: 'Colombo, LK', lat: 6.9271, lng: 79.8612 },
  { name: 'Dhaka, BD', lat: 23.8103, lng: 90.4125 },
  { name: 'Karachi, PK', lat: 24.8607, lng: 67.0011 },
  { name: 'Lahore, PK', lat: 31.5204, lng: 74.3587 },
  { name: 'Islamabad, PK', lat: 33.6844, lng: 73.0479 },

  // Europe
  { name: 'London, UK', lat: 51.5074, lng: -0.1278 },
  { name: 'Manchester, UK', lat: 53.4808, lng: -2.2426 },
  { name: 'Birmingham, UK', lat: 52.4862, lng: -1.8904 },
  { name: 'Edinburgh, UK', lat: 55.9533, lng: -3.1883 },
  { name: 'Paris, FR', lat: 48.8566, lng: 2.3522 },
  { name: 'Lyon, FR', lat: 45.764, lng: 4.8357 },
  { name: 'Berlin, DE', lat: 52.52, lng: 13.405 },
  { name: 'Munich, DE', lat: 48.1351, lng: 11.582 },
  { name: 'Frankfurt, DE', lat: 50.1109, lng: 8.6821 },
  { name: 'Amsterdam, NL', lat: 52.3676, lng: 4.9041 },
  { name: 'Brussels, BE', lat: 50.8503, lng: 4.3517 },
  { name: 'Zurich, CH', lat: 47.3769, lng: 8.5417 },
  { name: 'Geneva, CH', lat: 46.2044, lng: 6.1432 },
  { name: 'Rome, IT', lat: 41.9028, lng: 12.4964 },
  { name: 'Milan, IT', lat: 45.4642, lng: 9.19 },
  { name: 'Madrid, ES', lat: 40.4168, lng: -3.7038 },
  { name: 'Barcelona, ES', lat: 41.3874, lng: 2.1686 },
  { name: 'Lisbon, PT', lat: 38.7223, lng: -9.1393 },
  { name: 'Vienna, AT', lat: 48.2082, lng: 16.3738 },
  { name: 'Prague, CZ', lat: 50.0755, lng: 14.4378 },
  { name: 'Budapest, HU', lat: 47.4979, lng: 19.0402 },
  { name: 'Warsaw, PL', lat: 52.2297, lng: 21.0122 },
  { name: 'Stockholm, SE', lat: 59.3293, lng: 18.0686 },
  { name: 'Copenhagen, DK', lat: 55.6761, lng: 12.5683 },
  { name: 'Oslo, NO', lat: 59.9139, lng: 10.7522 },
  { name: 'Helsinki, FI', lat: 60.1699, lng: 24.9384 },
  { name: 'Dublin, IE', lat: 53.3498, lng: -6.2603 },
  { name: 'Athens, GR', lat: 37.9838, lng: 23.7275 },
  { name: 'Istanbul, TR', lat: 41.0082, lng: 28.9784 },
  { name: 'Moscow, RU', lat: 55.7558, lng: 37.6173 },

  // Americas
  { name: 'New York, NY', lat: 40.7128, lng: -74.006 },
  { name: 'Los Angeles, CA', lat: 34.0522, lng: -118.2437 },
  { name: 'San Francisco, CA', lat: 37.7749, lng: -122.4194 },
  { name: 'Chicago, IL', lat: 41.8781, lng: -87.6298 },
  { name: 'Houston, TX', lat: 29.7604, lng: -95.3698 },
  { name: 'Miami, FL', lat: 25.7617, lng: -80.1918 },
  { name: 'Seattle, WA', lat: 47.6062, lng: -122.3321 },
  { name: 'Boston, MA', lat: 42.3601, lng: -71.0589 },
  { name: 'Washington, DC', lat: 38.9072, lng: -77.0369 },
  { name: 'Atlanta, GA', lat: 33.749, lng: -84.388 },
  { name: 'Dallas, TX', lat: 32.7767, lng: -96.797 },
  { name: 'Denver, CO', lat: 39.7392, lng: -104.9903 },
  { name: 'Toronto, CA', lat: 43.6532, lng: -79.3832 },
  { name: 'Vancouver, CA', lat: 49.2827, lng: -123.1207 },
  { name: 'Montreal, CA', lat: 45.5017, lng: -73.5673 },
  { name: 'Mexico City, MX', lat: 19.4326, lng: -99.1332 },
  { name: 'São Paulo, BR', lat: -23.5505, lng: -46.6333 },
  { name: 'Rio de Janeiro, BR', lat: -22.9068, lng: -43.1729 },
  { name: 'Buenos Aires, AR', lat: -34.6037, lng: -58.3816 },
  { name: 'Santiago, CL', lat: -33.4489, lng: -70.6693 },
  { name: 'Bogotá, CO', lat: 4.711, lng: -74.0721 },
  { name: 'Lima, PE', lat: -12.0464, lng: -77.0428 },

  // Africa / Oceania
  { name: 'Cairo, EG', lat: 30.0444, lng: 31.2357 },
  { name: 'Lagos, NG', lat: 6.5244, lng: 3.3792 },
  { name: 'Nairobi, KE', lat: -1.2921, lng: 36.8219 },
  { name: 'Cape Town, ZA', lat: -33.9249, lng: 18.4241 },
  { name: 'Johannesburg, ZA', lat: -26.2041, lng: 28.0473 },
  { name: 'Casablanca, MA', lat: 33.5731, lng: -7.5898 },
  { name: 'Sydney, AU', lat: -33.8688, lng: 151.2093 },
  { name: 'Melbourne, AU', lat: -37.8136, lng: 144.9631 },
  { name: 'Brisbane, AU', lat: -27.4698, lng: 153.0251 },
  { name: 'Perth, AU', lat: -31.9505, lng: 115.8605 },
  { name: 'Auckland, NZ', lat: -36.8509, lng: 174.7645 },
  { name: 'Wellington, NZ', lat: -41.2865, lng: 174.7762 },
];

export function searchCities(query: string, limit = 12): CityOption[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    // Prefer India-first defaults for empty query.
    return CITY_SUGGESTIONS.slice(0, limit);
  }
  const starts: CityOption[] = [];
  const includes: CityOption[] = [];
  for (const city of CITY_SUGGESTIONS) {
    const name = city.name.toLowerCase();
    if (name.startsWith(q) || name.split(',')[0]?.trim().startsWith(q)) {
      starts.push(city);
    } else if (name.includes(q)) {
      includes.push(city);
    }
    if (starts.length + includes.length >= limit * 2) break;
  }
  return [...starts, ...includes].slice(0, limit);
}
