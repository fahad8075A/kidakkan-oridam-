export interface SafeUserDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  avatarUrl: string | null;
  bio: string | null;
  occupation: string | null;
  city: string | null;
  gender: string | null;
  foodPreference: string | null;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface PropertyPhotoDTO {
  id?: string;
  url: string;
  alt: string | null;
  sortOrder: number;
  isCover: boolean;
}

export interface PropertyHostDTO {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio?: string | null;
  occupation?: string | null;
  city?: string | null;
  isVerified: boolean;
  createdAt?: string;
}

export interface ReviewDTO {
  id: string;
  rating: number;
  comment: string;
  status?: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    avatarUrl: string | null;
    isVerified: boolean;
  };
}

export interface PropertyDTO {
  id: string;
  hostId: string;
  title: string;
  description: string;
  city: string;
  locality: string;
  address?: string | null;
  addressVisibility?: string;
  homeType: string;
  roomType: string;
  totalBedrooms: number;
  bathrooms?: number;
  currentOccupants: number;
  roomsAvailable: number;
  monthlyRent: number;
  securityDeposit: number;
  utilitiesCharges?: string | null;
  availableFrom: string;
  genderPreference: string;
  occupantType: string;
  preferredRoommate?: string | null;
  furnishing: string;
  foodPreference: string;
  amenities: string[];
  houseRules: string | null;
  whoLivesHere: string | null;
  status: string;
  moderationStatus?: string;
  isFeatured: boolean;
  isDemo?: boolean;
  viewCount: number;
  createdAt: string;
  photos: PropertyPhotoDTO[];
  host?: PropertyHostDTO;
  reviews?: ReviewDTO[];
  isFavourite?: boolean;
  avgRating?: number | null;
  myRequest?: { id: string; status: string; createdAt: string } | null;
  _count?: {
    reviews: number;
    joinRequests: number;
    favourites: number;
  };
}

export interface RoommateProfileDTO {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  city: string;
  localities: string | null;
  budgetMin: number;
  budgetMax: number;
  moveInDate: string | null;
  roomPreference: string;
  genderPreference: string;
  foodPreference: string;
  occupationType: string;
  habits: string[];
  isActive: boolean;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
    occupation: string | null;
    gender: string | null;
    isVerified: boolean;
  };
}
