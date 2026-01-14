export interface User {
  id: string;
  name: string;
  role: 'hunter' | 'guest';
  licenseNumber: string;
  verifiedAt: Date;
  // New settings fields
  settings: {
    notificationsEnabled: boolean;
    lastPrefectureChangedAt: number | null; // Timestamp
    nameChangeCount: number; // Count for current month
    lastNameChangeMonth: string; // "YYYY-MM" to track resets
  };
}

export enum AppView {
  SPLASH = 'SPLASH',
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  CAMERA = 'CAMERA',
  LOCATION = 'LOCATION',
  FEED = 'FEED',
  CHAT = 'CHAT',
  SIGHTING_CHAT = 'SIGHTING_CHAT',
}

export interface Post {
  id: string;
  userId: string;
  userName: string;
  imageUrl: string;
  species: string; // e.g., Bear, Deer
  description: string;
  timestamp: number;
  prefecture: string; // Added prefecture field
  location?: {
    lat: number;
    lng: number;
  };
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number;
  prefecture: string;
  postId?: string; // Associated with a specific sighting
}

export interface LocationStatus {
  isAllowed: boolean;
  message: string;
  details: string;
  nearbyLandmark?: {
    name: string;
    uri: string;
  };
}

export interface AnalysisResult {
  species: string;
  confidence: number;
  warning?: string;
}

export interface Prefecture {
  name: string;
  lat: number;
  lng: number;
}