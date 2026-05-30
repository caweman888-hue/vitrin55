import { collection, doc } from 'firebase/firestore';
import { db } from './firebase';

// Collection isimleri
export const COLLECTIONS = {
  USERS: 'users',
  REALTOR_PROFILES: 'realtor_profiles',
  LISTINGS: 'listings',
  LISTING_VIEWS: 'listing_views',
  SITE_SETTINGS: 'site_settings',
  CONTACT_MESSAGES: 'contact_messages',
  DISTRICTS: 'districts',
  NEIGHBORHOODS: 'neighborhoods',
};

// Collection referansları (Client-side usage)
export const usersCollection = collection(db, COLLECTIONS.USERS);
export const realtorProfilesCollection = collection(db, COLLECTIONS.REALTOR_PROFILES);
export const listingsCollection = collection(db, COLLECTIONS.LISTINGS);
export const siteSettingsCollection = collection(db, COLLECTIONS.SITE_SETTINGS);

// Types
export type UserRole = 'admin' | 'realtor';
export type UserStatus = 'pending' | 'active' | 'passive' | 'rejected';

export interface User {
  id: string; // auth uid
  email: string;
  password?: string; // Sadece backend'de tutulacak, client tarafında gelmeyebilir
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface RealtorProfile {
  userId: string;
  officeName: string;
  authorizedPerson?: string | null;
  logoUrl: string | null;
  logoPath?: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  city?: string | null;
  district?: string | null;
  neighborhood?: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ListingStatus = 'draft' | 'pending' | 'active' | 'passive' | 'rejected' | 'sold' | 'rented';

export interface ListingImage {
  url: string;
  path: string;
  order: number;
  isCover: boolean;
}

export interface Listing {
  id?: string;
  listingNo: string;
  realtorId: string;
  status: ListingStatus;
  type: 'for_sale' | 'for_rent';
  category: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  location: {
    city: string;
    districtId: string; // district referansı
    neighborhoodId: string;
    fullAddress: string;
    latitude: number;
    longitude: number;
  };
  features: Record<string, any>; // grossSqm, netSqm, roomCount vb.
  images: ListingImage[];
  isFeatured: boolean;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
}
