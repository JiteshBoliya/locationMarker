export interface LocationMark {
  id: string;
  title: string;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocationArea {
  center: {
    lat: number;
    lng: number;
  };
  radius: number; // in kilometers
}

export interface SearchFilters {
  title?: string;
  category?: string;
  locationArea?: LocationArea;
}
