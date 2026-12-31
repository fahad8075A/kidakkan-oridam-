export const BRAND_NAME = "KIDAKKAN ORIDAM";

export const BRAND_TAGLINE = "Find Your Space. Share Your Place.";
export const BRAND_SUBTITLE =
  "Spare bedrooms in lived-in homes across Kerala, and roommates who fit how you live.";

export const KERALA_CITIES = [
  "Kozhikode",
  "Kochi",
  "Malappuram",
  "Thrissur",
  "Thiruvananthapuram",
  "Kannur",
] as const;

export const HOME_TYPES = [
  "1 BHK",
  "2 BHK",
  "3 BHK",
  "4 BHK",
  "5+ BHK",
  "Independent House",
  "Shared Apartment",
  "PG / Hostel",
] as const;

export const AMENITIES = [
  "Wi-Fi",
  "AC",
  "Washing machine",
  "Kitchen",
  "Parking",
  "Power backup",
  "Geyser",
  "Fridge",
  "RO Water",
  "Balcony",
  "CCTV",
  "Study desk",
] as const;

export const GENDER_OPTIONS = ["Any", "Male", "Female"] as const;
export const OCCUPANT_TYPES = ["Any", "Students", "Professionals"] as const;
export const ROOM_TYPES = ["Single", "Shared"] as const;
export const FURNISHING_OPTIONS = [
  "Furnished",
  "Semi-furnished",
  "Unfurnished",
] as const;
export const FOOD_OPTIONS = ["Any", "Veg", "Non-veg"] as const;

export const HABIT_OPTIONS = [
  "Early riser",
  "Night owl",
  "Non-smoker",
  "Pet friendly",
  "Tidy shared spaces",
  "Work from home",
  "Cooks often",
  "Quiet evenings",
] as const;

export const USER_ROLES = [
  "USER",
  "HOST",
  "MODERATOR",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const PRIVILEGED_ROLES: UserRole[] = [
  "MODERATOR",
  "ADMIN",
  "SUPER_ADMIN",
];

export const POPULAR_LOCATIONS = [
  {
    city: "Kozhikode",
    subtitle: "Beach Road, HiLite City & Mavoor",
    image:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
  },
  {
    city: "Kochi",
    subtitle: "Kakkanad, Edappally & Panampilly",
    image:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
  },
  {
    city: "Malappuram",
    subtitle: "Manjeri, Perinthalmanna & Kottakkal",
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
  },
  {
    city: "Thrissur",
    subtitle: "Swaraj Round, Punkunnam & East Fort",
    image:
      "https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=900&q=80",
  },
  {
    city: "Thiruvananthapuram",
    subtitle: "Technopark, Kazhakkoottam & Pattom",
    image:
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=80",
  },
  {
    city: "Kannur",
    subtitle: "Thalassery, Payyambalam & Fort Road",
    image:
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=80",
  },
] as const;

export const HERO_SLIDES = [
  {
    title: "Find Your Space.\nShare Your Place.",
    subtitle:
      "Spare bedrooms in lived-in homes across Kerala, and roommates who fit how you live.",
    image:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85",
    label: "Bright furnished flats in Kochi & Kozhikode",
  },
  {
    title: "Live With People\nWho Match Your Vibe.",
    subtitle:
      "Compare habits, budgets, food preferences and house rules before you ever visit.",
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=85",
    label: "Shared living rooms designed for comfort",
  },
  {
    title: "Fill Your Spare Room\nWithout Broker Fees.",
    subtitle:
      "List your vacant room and review join requests directly from interested roommates.",
    image:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85",
    label: "Direct host-to-roommate messaging",
  },
] as const;

export const FALLBACK_ROOM_IMAGE =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80";
