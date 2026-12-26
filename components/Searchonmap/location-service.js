"use client";

// Mock backend locations - in real app, this would come from your backend API
export const availableLocations = [
  {
    id: "lonavala",
    name: "Lonavala",
    coordinates: { lat: 18.7537, lng: 73.4135 },
    propertyCount: 24,
    isActive: true,
    description: "Hill station with scenic views and luxury villas",
    popularAmenities: ["Pool", "Mountain View", "WiFi"],
  },
  {
    id: "khandala",
    name: "Khandala",
    coordinates: { lat: 18.7645, lng: 73.3897 },
    propertyCount: 18,
    isActive: true,
    description: "Peaceful retreat with valley views",
    popularAmenities: ["Valley View", "Fireplace", "Garden"],
  },
  {
    id: "pawna-lake",
    name: "Pawna Lake",
    coordinates: { lat: 18.6687, lng: 73.4956 },
    propertyCount: 15,
    isActive: true,
    description: "Lakeside glamping & serene retreats near Lonavala",
    popularAmenities: ["Lake View", "Bonfire", "BBQ"],
  },
  {
    id: "malavli",
    name: "Malavli",
    coordinates: { lat: 18.7495, lng: 73.4793 },
    propertyCount: 12,
    isActive: true,
    description: "Quiet nature villas near Karla & Lohagad",
    popularAmenities: ["Mountain View", "Lawn", "Parking"],
  },
];

// Service functions that would typically call your backend API
export class LocationService {
  static async getAvailableLocations() {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(availableLocations.filter((loc) => loc.isActive));
      }, 100);
    });
  }

  static async searchLocations(query) {
    // Simulate API search
    return new Promise((resolve) => {
      setTimeout(() => {
        const filtered = availableLocations.filter(
          (location) =>
            location.isActive &&
            (location.name.toLowerCase().includes(query.toLowerCase()) ||
              location.description?.toLowerCase().includes(query.toLowerCase()))
        );
        resolve(filtered);
      }, 200);
    });
  }

  static async getLocationById(id) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const location = availableLocations.find(
          (loc) => loc.id === id && loc.isActive
        );
        resolve(location || null);
      }, 100);
    });
  }

  static async getNearbyLocations(coordinates, radiusKm = 50) {
    // Simple distance calculation for demo
    return new Promise((resolve) => {
      setTimeout(() => {
        const nearby = availableLocations.filter((location) => {
          const distance = this.calculateDistance(
            coordinates,
            location.coordinates
          );
          return distance <= radiusKm && location.isActive;
        });
        resolve(nearby);
      }, 200);
    });
  }

  static calculateDistance(coord1, coord2) {
    const R = 6371; // Earth's radius in km
    const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
    const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((coord1.lat * Math.PI) / 180) *
        Math.cos((coord2.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
