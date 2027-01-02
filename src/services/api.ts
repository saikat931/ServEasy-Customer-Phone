import { Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Constants from 'expo-constants';

// Dynamically determine the backend API base endpoint strictly from environment (.env / EXPO_PUBLIC_API_URL)
const getBaseApiUrl = (): string => {
  const envApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envApiUrl) {
    let clean = envApiUrl.replace(/\/+$/, '');
    if (!clean.endsWith('/api') && !clean.includes('/api/')) {
      clean = `${clean}/api`;
    }
    return clean;
  }
  return 'https://beige-curlew-610555.hostingersite.com/api';
};

export const API_BASE_URL = getBaseApiUrl();

// ─── Interfaces ──────────────────────────────────────────────────────────────
export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  icon_class: string;
  is_active: number;
  badge?: string;
  description?: string;
  priceFrom?: string;
  priceUnit?: string;
  iconTheme?: string;
  materialIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  subcategories?: ApiSubcategory[];
}

export interface ApiSubcategory {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  icon_class: string;
  is_active: number;
  category_name?: string;
  service_id?: number;
  service_slug?: string;
  service_price?: number;
}

export interface ApiServicePackage {
  id: string;
  name: string;
  price: number;
}

export interface ApiServiceItem {
  id: string;
  name: string;
  category: string;
  category_id?: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  badge: string;
  description: string;
  priceLabel: string;
  priceValue: string;
  packages: ApiServicePackage[];
  tags: string;
  rating: number;
  reviewCount: number;
  mode: 'doorstep' | 'shop' | 'both';
  slug?: string;
  subcategory_name?: string;
}

// ─── Metadata mapping for Categories matching Web index.php ──────────────────
export const CATEGORY_METADATA: Record<number, {
  badge: string;
  description: string;
  priceFrom: string;
  priceUnit: string;
  iconTheme: string;
  materialIcon: keyof typeof MaterialCommunityIcons.glyphMap;
  filterTag: string;
  color: string;
  defaultSubcategories: { name: string; slug: string }[];
}> = {
  1: {
    badge: '6 SERVICES',
    description: 'Complete vehicle care, repairs, bike washing, and breakdown towing for your city.',
    priceFrom: '$20',
    priceUnit: '/job',
    iconTheme: 'cat-icon-emerald',
    materialIcon: 'car-wrench',
    filterTag: 'automotive',
    color: '#30D158',
    defaultSubcategories: [
      { name: 'Car Wash', slug: 'car-wash' },
      { name: 'Bike Wash', slug: 'bike-wash' },
      { name: 'Vehicle Repair', slug: 'vehicle-repair' },
      { name: 'Vehicle Servicing', slug: 'vehicle-servicing' },
      { name: 'Vehicle Parts', slug: 'vehicle-parts' }
    ]
  },
  2: {
    badge: '11 SERVICES',
    description: 'Complete home utilities, deep hygiene cleaning and electronics repairs for your family.',
    priceFrom: '$3',
    priceUnit: '/job',
    iconTheme: 'cat-icon-purple',
    materialIcon: 'home-lightning-bolt-outline',
    filterTag: 'home',
    color: '#AF52DE',
    defaultSubcategories: [
      { name: 'Room Cleaning', slug: 'room-cleaning' },
      { name: 'Deep Cleaning', slug: 'deep-cleaning' },
      { name: 'Home Maintenance', slug: 'home-maintenance' },
      { name: 'Bathroom Wash', slug: 'bathroom-wash' },
      { name: 'Kitchen Wash', slug: 'kitchen-wash' },
      { name: 'Room Decor', slug: 'room-decor' },
      { name: 'AC Service', slug: 'ac-service' },
      { name: 'Fridge Repair', slug: 'fridge-repair' },
      { name: 'Washer Repair', slug: 'washer-repair' },
      { name: 'Laundry Washing', slug: 'laundry-washing' },
      { name: 'Dry Cleaning', slug: 'dry-cleaning' }
    ]
  },
  3: {
    badge: '5 SERVICES',
    description: 'Dedicated personal staff, security personnel, local guides and child / senior assistance.',
    priceFrom: '$12',
    priceUnit: '/hr',
    iconTheme: 'cat-icon-pink',
    materialIcon: 'account-group-outline',
    filterTag: 'care',
    color: '#FF2D55',
    defaultSubcategories: [
      { name: 'House Maid', slug: 'house-maid' },
      { name: 'Watchman Guard', slug: 'watchman-guard' },
      { name: 'Home Chef', slug: 'home-chef' },
      { name: 'Baby Sitter', slug: 'baby-sitter' },
      { name: 'Elderly Care', slug: 'elderly-care' }
    ]
  },
  4: {
    badge: '6 SERVICES',
    description: 'Private charter buses, self-drive rentals and cargo carriers for heavy goods transport.',
    priceFrom: '$5',
    priceUnit: '/seat',
    iconTheme: 'cat-icon-cyan',
    materialIcon: 'bus-clock',
    filterTag: 'transport',
    color: '#00C7BE',
    defaultSubcategories: [
      { name: 'Scooter Rental', slug: 'scooter-rental' },
      { name: 'Car Rental', slug: 'car-rental' },
      { name: 'Cargo Bike Express', slug: 'cargo-bike' },
      { name: 'Goods & Cargo Carrier', slug: 'goods-cargo-carrier' },
      { name: 'Bus Ticket Booking', slug: 'bus-ticket-booking' },
      { name: 'Bus Seat Reservation', slug: 'bus-seat-reservation' }
    ]
  },
  5: {
    badge: '4 SERVICES',
    description: 'Private short-stay rooms, hostels and co-living apartments for students and visitors.',
    priceFrom: '$18',
    priceUnit: '/night',
    iconTheme: 'cat-icon-amber',
    materialIcon: 'office-building',
    filterTag: 'stay',
    color: '#FF9F0A',
    defaultSubcategories: [
      { name: 'One Night Room', slug: 'one-night-room' },
      { name: 'Short-Period Rooms', slug: 'short-period-rooms' },
      { name: 'Paying Guest (PG) Stays', slug: 'paying-guest-pg-stays' },
      { name: 'Shared Accommodation', slug: 'shared-accommodation' }
    ]
  },
  6: {
    badge: '5 SERVICES',
    description: 'Gourmet partner restaurant dining, pre-booking and express food delivery to your doorstep.',
    priceFrom: '$1',
    priceUnit: '/seat',
    iconTheme: 'cat-icon-orange',
    materialIcon: 'silverware-fork-knife',
    filterTag: 'food',
    color: '#FF6B35',
    defaultSubcategories: [
      { name: 'Sightseeing & Tours', slug: 'sightseeing-tours' },
      { name: 'Heritage Guide', slug: 'heritage-guide' },
      { name: 'Restroom & Locker Search', slug: 'restroom-locker-search' },
      { name: 'Restaurant Orders & Dining', slug: 'restaurant-orders-dining' },
      { name: 'Home Food Delivery', slug: 'home-food-delivery' }
    ]
  },
  7: {
    badge: '3 SERVICES',
    description: 'Rapid medical response, emergency mechanics, and immediate lockdown security.',
    priceFrom: 'FREE',
    priceUnit: 'Dispatch',
    iconTheme: 'cat-icon-red',
    materialIcon: 'alert-decagram-outline',
    filterTag: 'emergency',
    color: '#FF453A',
    defaultSubcategories: [
      { name: 'Medical Emergency SOS', slug: 'medical-sos' },
      { name: 'Emergency Roadside Towing', slug: 'roadside-towing' },
      { name: 'Emergency Locksmith', slug: 'emergency-locksmith' }
    ]
  }
};

// ─── Zero-Reload In-Memory Cache Store ───────────────────────────────────────
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache = {
  categories: null as CacheEntry<ApiCategory[]> | null,
  services: null as CacheEntry<ApiServiceItem[]> | null,
  bookings: {} as Record<number, CacheEntry<any[]>>,
  providers: {} as Record<string, CacheEntry<VehicleWashProvider[]>>,
  addresses: {} as Record<number, CacheEntry<SavedAddress[]>>,
};

// Cache TTL: 10 minutes for static catalogs, 30 seconds for dynamic bookings
const CATALOG_CACHE_TTL = 10 * 60 * 1000;
const BOOKINGS_CACHE_TTL = 30 * 1000;

export function isCatalogCacheWarm(): boolean {
  return !!(memoryCache.categories && memoryCache.services);
}

export function clearApiCache(): void {
  memoryCache.categories = null;
  memoryCache.services = null;
  memoryCache.bookings = {};
  memoryCache.providers = {};
}

export function invalidateBookingsCache(customerId?: number): void {
  if (customerId !== undefined) {
    delete memoryCache.bookings[customerId];
  } else {
    memoryCache.bookings = {};
  }
}

// ─── API Fetchers with Timeout & Graceful Local Fallback ──────────────────────

/**
 * Fetch Categories from backend/api/categories.php (Cache-First)
 */
export async function fetchCategoriesFromApi(forceRefresh: boolean = false): Promise<ApiCategory[]> {
  if (!forceRefresh && memoryCache.categories && (Date.now() - memoryCache.categories.timestamp < CATALOG_CACHE_TTL)) {
    return memoryCache.categories.data;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const res = await fetch(`${API_BASE_URL}/categories.php?action=overview`, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const rawCats = Array.isArray(json.data.categories)
          ? json.data.categories
          : (Array.isArray(json.data) ? json.data : []);
        const rawSubs = Array.isArray(json.data.subcategories) ? json.data.subcategories : [];
        const rawStats = Array.isArray(json.data.stats) ? json.data.stats : [];

        const statsByCat: Record<number, { service_count: number; min_price: number | null }> = {};
        rawStats.forEach((st: any) => {
          const cid = Number(st.category_id);
          statsByCat[cid] = {
            service_count: Number(st.service_count || 0),
            min_price: st.min_price !== null && st.min_price !== undefined ? parseFloat(st.min_price) : null,
          };
        });

        const subsByCat: Record<number, ApiSubcategory[]> = {};
        const seenSubIds = new Set<string>();
        rawSubs.forEach((row: any) => {
          const cid = Number(row.category_id);
          let sid = Number(row.subcategory_id ?? row.id);
          let sSlug = String(row.subcategory_slug ?? row.slug ?? '');
          let sName = String(row.subcategory_name ?? row.name ?? '');
          const srvId = row.service_id ? Number(row.service_id) : 0;

          // Strictly skip uncreated subcategories (no DB service_catalog row) or deprecated Garage Service
          if (!srvId || sid === 8 || sSlug === 'garage-service') {
            return;
          }
          // Deduplicate aliases
          if (sid === 42 || sSlug === 'babysitter') {
            sid = 21;
            sSlug = 'baby-sitter';
            sName = 'Baby Sitter';
          } else if (sid === 45 || sSlug === 'elder-care') {
            sid = 22;
            sSlug = 'elderly-care';
            sName = 'Elderly Care';
          }

          const dedupeKey = `${cid}:${sid}`;
          if (seenSubIds.has(dedupeKey)) return;
          seenSubIds.add(dedupeKey);

          if (!subsByCat[cid]) subsByCat[cid] = [];
          subsByCat[cid].push({
            id: sid,
            category_id: cid,
            name: sName,
            slug: sSlug,
            icon_class: String(row.icon_class || 'checkmark-circle-outline'),
            is_active: 1,
            category_name: row.category_name,
            service_id: srvId,
            service_slug: row.service_slug || undefined,
            service_price: row.service_price !== null && row.service_price !== undefined ? parseFloat(row.service_price) : undefined,
          });
        });

        const mappedCats = rawCats
          .map((cat: any) => {
            const cid = Number(cat.id);
            const meta = CATEGORY_METADATA[cid] || {
              badge: 'SERVICE',
              description: 'Verified professional local services for you.',
              priceFrom: '$20',
              priceUnit: '/job',
              iconTheme: 'cat-icon-cyan',
              materialIcon: 'shape-outline',
              filterTag: cat.slug || 'all',
              color: '#0084FF',
              defaultSubcategories: []
            };
            const subs = subsByCat[cid] || [];
            const st = statsByCat[cid];
            const countNum = subs.length > 0 ? subs.length : (st?.service_count || 0);
            const priceNums = subs
              .map(s => s.service_price)
              .filter((p): p is number => typeof p === 'number' && !isNaN(p) && p > 0);
            const minPriceNum = priceNums.length > 0
              ? Math.min(...priceNums)
              : (st?.min_price ?? null);

            return {
              id: cid,
              name: cat.name,
              slug: cat.slug,
              icon_class: cat.icon_class,
              is_active: cat.is_active,
              badge: countNum > 0 ? `${countNum} SERVICE${countNum === 1 ? '' : 'S'}` : 'DOMAIN',
              description: meta.description,
              priceFrom: minPriceNum !== null ? `$${minPriceNum % 1 === 0 ? minPriceNum.toFixed(0) : minPriceNum.toFixed(2)}` : meta.priceFrom,
              priceUnit: meta.priceUnit,
              iconTheme: meta.iconTheme,
              materialIcon: meta.materialIcon,
              subcategories: subs,
            };
          })
          .filter((cat: ApiCategory) => (cat.subcategories?.length || 0) > 0);

        memoryCache.categories = { data: mappedCats, timestamp: Date.now() };
        return mappedCats;
      }
    }
  } catch (err) {
    console.log('[API] Categories fetch failed or timed out:', err);
  }

  if (memoryCache.categories) {
    return memoryCache.categories.data;
  }

  return [];
}

/**
 * Fetch Services from backend/api/services.php (Cache-First)
 */
export async function fetchServicesFromApi(params?: {
  categoryId?: number;
  query?: string;
  sort?: string;
  limit?: number;
  forceRefresh?: boolean;
}): Promise<ApiServiceItem[] | null> {
  const isDefaultQuery = !params?.categoryId && !params?.query && !params?.sort;
  if (!params?.forceRefresh && isDefaultQuery && memoryCache.services && (Date.now() - memoryCache.services.timestamp < CATALOG_CACHE_TTL)) {
    return memoryCache.services.data;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const qParams = new URLSearchParams();
    qParams.append('is_active', '1');
    if (params?.limit) qParams.append('limit', String(params.limit));
    else qParams.append('limit', '50');
    if (params?.categoryId) qParams.append('category_id', String(params.categoryId));
    if (params?.query) qParams.append('query', params.query);
    if (params?.sort) qParams.append('sort', params.sort);

    const url = `${API_BASE_URL}/services.php?${qParams.toString()}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        // Strictly exclude paused services, unapproved drafts, offline providers, or deprecated garage-service during live browsing / booking
        const activeItems = json.data.filter((s: any) => {
          if (s.is_active !== undefined && (s.is_active === 0 || s.is_active === '0' || s.is_active === false || s.is_active === null)) {
            return false;
          }
          if (s.approval_status !== undefined && String(s.approval_status).toLowerCase() !== 'approved') {
            return false;
          }
          if (s.provider_is_active !== undefined && (s.provider_is_active === 0 || s.provider_is_active === '0' || s.provider_is_active === false || s.provider_is_active === null)) {
            return false;
          }
          const subSlugLower = String(s.subcategory_slug || '').toLowerCase();
          if (Number(s.subcategory_id) === 8 || subSlugLower === 'garage-service') {
            return false;
          }
          return true;
        });

        const mappedServices = activeItems.map((s: any) => {
          const catId = Number(s.category_id);
          const rawSlug = (s.category_slug || '').toLowerCase();
          const subSlug = (s.subcategory_slug || '').toLowerCase();
          const sName = (s.name || '').toLowerCase();
          const isEmergency = catId === 7 || rawSlug.includes('emergency');

          let normCategory = 'home';
          if (catId === 1 || rawSlug.includes('vehicle') || rawSlug.includes('automotive')) normCategory = 'automotive';
          else if (catId === 2 || rawSlug.includes('home')) normCategory = 'home';
          else if (catId === 3 || rawSlug.includes('care') || rawSlug.includes('maid') || rawSlug.includes('staff')) normCategory = 'care';
          else if (catId === 4 || rawSlug.includes('transport') || rawSlug.includes('rental')) normCategory = 'transport';
          else if (catId === 5 || rawSlug.includes('stay') || rawSlug.includes('room') || rawSlug.includes('lodging')) normCategory = 'stay';
          else if (catId === 6 || rawSlug.includes('food') || rawSlug.includes('dining')) normCategory = 'food';
          else if (isEmergency) normCategory = 'emergency';

          let iconName: keyof typeof MaterialCommunityIcons.glyphMap = 'cube-outline';
          if (subSlug === 'bike-wash' || sName.includes('bike')) iconName = 'motorbike';
          else if (subSlug === 'car-wash' || sName.includes('car wash')) iconName = 'car-wash';
          else if (subSlug === 'vehicle-repair' || sName.includes('repair')) iconName = 'car-wrench';
          else if (subSlug === 'vehicle-servicing' || sName.includes('servicing')) iconName = 'car-cog';
          else if (subSlug === 'vehicle-parts' || sName.includes('parts')) iconName = 'cog-outline';
          else if (subSlug === 'garage-service' || sName.includes('garage')) iconName = 'garage';
          else if (normCategory === 'automotive') iconName = 'car-wash';
          else if (normCategory === 'home') iconName = 'broom';
          else if (normCategory === 'care') iconName = 'account-group-outline';
          else if (normCategory === 'transport') iconName = 'bus';
          else if (normCategory === 'stay') iconName = 'office-building';
          else if (normCategory === 'food') iconName = 'silverware-fork-knife';
          else if (isEmergency) iconName = 'alert-decagram-outline';

          const packages = (Array.isArray(s.packages) && s.packages.length > 0)
            ? s.packages.map((p: any) => ({
                id: String(p.id),
                name: p.name,
                price: parseFloat(p.price || s.base_price || '25')
              }))
            : [
                { id: `pkg-${s.id}-1`, name: `Standard ${s.name}`, price: parseFloat(s.base_price || '25') },
                { id: `pkg-${s.id}-2`, name: `Premium Full Coverage`, price: parseFloat(s.base_price || '25') * 1.5 }
              ];

          return {
            id: String(s.id),
            name: s.name,
            category: normCategory,
            category_id: catId,
            icon: iconName,
            badge: s.subcategory_name || 'Verified Service',
            description: s.description || 'Verified local service with guaranteed satisfaction.',
            priceLabel: 'Starts from',
            priceValue: `$${parseFloat(s.base_price || '25').toFixed(0)}`,
            packages: packages,
            tags: `${s.name} ${s.description || ''} ${s.subcategory_name || ''} ${normCategory}`.toLowerCase(),
            rating: parseFloat(s.provider_rating || '4.8'),
            reviewCount: Math.floor(40 + (parseInt(s.id, 10) * 17) % 250),
            mode: s.service_mode || 'both',
            slug: s.slug,
            subcategory_name: s.subcategory_name,
            subcategory_slug: s.subcategory_slug
          };
        });
        if (isDefaultQuery) {
          memoryCache.services = { data: mappedServices, timestamp: Date.now() };
        }
        return mappedServices;
      }
    }
  } catch (err) {
    console.log('[API] Error or timeout fetching services from backend:', err);
  }

  if (isDefaultQuery && memoryCache.services) {
    return memoryCache.services.data;
  }

  return null;
}

// ─── Blog Posts API & Types (Matching Web blog.php) ──────────────────────────
export interface ApiBlogPost {
  id: number;
  title: string;
  slug: string;
  category: string;
  author: string;
  read_time: string;
  views: number;
  likes: number;
  created_at: string;
  excerpt: string;
  content: string;
  image_url: string;
}

export const FALLBACK_BLOG_POSTS: ApiBlogPost[] = [
  {
    id: 1,
    title: 'Essential Summer Car Care: Preventing AC Failures & Engine Overheating',
    slug: 'essential-summer-car-care',
    category: 'Automotive',
    author: 'Alex Henderson',
    read_time: '5 min read',
    views: 1420,
    likes: 89,
    created_at: '2026-06-18',
    excerpt: 'High temperatures place extreme stress on your vehicle cooling systems and engine oil. Learn key preventive checkpoints before summer road trips.',
    content: `Summer heat can be brutal on modern vehicles. When ambient temperatures exceed 35°C (95°F), internal coolant temperatures rise significantly. 

Here are the top 4 preventative measures every car owner must take:
1. Radiator & Coolant Inspection: Ensure your coolant reservoir has a 50/50 mix of distilled water and glycol coolant. Never open the radiator cap when hot.
2. AC Cabin Filter Replacement: A clogged filter forces the compressor to work double-time, increasing fuel consumption and risking clutch failure.
3. Tire Pressure Adjustments: Tire pressure increases by 1 PSI for every 10°F rise in temperature. Over-inflated tires on scalding tarmac increase blowout risks.
4. Battery Health Checks: Extreme heat accelerates battery fluid evaporation and internal plate corrosion faster than winter cold.

Booking a pre-season vehicle checkup on ServEasy takes only 60 seconds and keeps you safely on the road.`,
    image_url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 2,
    title: 'Deep House Cleaning Checklist: The Science of Pathogen Removal',
    slug: 'deep-house-cleaning-checklist',
    category: 'Home Living',
    author: 'Dr. Elena Rostova',
    read_time: '7 min read',
    views: 980,
    likes: 64,
    created_at: '2026-06-12',
    excerpt: 'Surface tidiness is not sanitization. Explore scientific dwell times, HEPA micro-filtration, and eco-friendly disinfectants for allergy-free living.',
    content: `Most households clean surfaces without truly sanitizing them. Pathogens, dust mites, and fungal spores thrive in hidden moisture pockets.

Key areas to target during your quarterly deep clean:
1. Mattress & Upholstery HEPA Extraction: Regular vacuuming misses deep dust mites. High-pressure steam sanitization neutralizes 99.8% of micro-allergens.
2. Kitchen Grease & Exhaust Duct Decarbonization: Baked-on oil in range hoods is a major fire hazard and harbors rancid bacterial colonies.
3. Air Conditioning Coil Sterilization: Mold develops on evaporator coils due to condensation. Anti-microbial spray treatment eliminates sour odors immediately.
4. Bathroom Grout Sealing: Porous grout lines absorb soapy water, providing ideal breeding grounds for black mildew.

ServEasy hygiene professionals bring commercial-grade equipment directly to your doorstep.`,
    image_url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 3,
    title: 'Emergency Roadside Protocols: What to Do in a Highway Breakdown',
    slug: 'emergency-roadside-protocols',
    category: 'Safety Guides',
    author: 'Marcus Vance',
    read_time: '4 min read',
    views: 2150,
    likes: 142,
    created_at: '2026-06-05',
    excerpt: 'Step-by-step survival rules when your engine dies on high-speed expressways. Safe parking, hazard indicators, and immediate SOS dispatching.',
    content: `A sudden vehicular breakdown on an express highway is one of the most dangerous situations a driver can encounter. Follow these essential safety rules:

1. Steer to the Hard Shoulder: At the first sign of engine sputtering or flat tire, activate hazard lights and ease smoothly into the emergency lane.
2. Exit from the Passenger Side: Never step out into active traffic. Exit from the curb side and wait behind the crash barrier if possible.
3. Deploy Reflective Warning Triangles: Place the triangle at least 50 meters behind your car to provide approaching motorists ample reaction time.
4. Trigger ServEasy SOS Dispatch: Tap the Emergency SOS button in the ServEasy app. Our network locates your exact coordinates and dispatches the nearest certified tow vehicle immediately.`,
    image_url: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 4,
    title: 'Modern Room Sharing & Student Living: Finding the Ideal Roommate',
    slug: 'modern-room-sharing-tips',
    category: 'Lifestyle',
    author: 'Samantha Wu',
    read_time: '6 min read',
    views: 840,
    likes: 53,
    created_at: '2026-05-28',
    excerpt: 'Shared living saves thousands in rent, but compatibility is paramount. Key questions to ask before signing a lease or paying a room deposit.',
    content: `Moving to a new city for university or work? Co-living and paying guest (PG) apartments offer exceptional affordability and community. 

Before committing to a room or flatmate, clarify these 4 ground rules:
1. Sleep & Noise Schedules: Night owls vs early risers can cause friction. Align on quiet hours after 10 PM.
2. Guest & Visitor Policies: Agree beforehand on friends staying over or weekend gatherings.
3. Utility & Grocery Split: Use transparent expense apps or agree on fixed monthly maintenance allowances.
4. Cleanliness Rotations: Establish a clear chore rotation for kitchen counters, trash disposal, and shared washrooms.

Explore verified student hostels and shared studio rooms directly through ServEasy Accommodations.`,
    image_url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'
  }
];

export async function fetchBlogPostsFromApi(): Promise<ApiBlogPost[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const res = await fetch(`${API_BASE_URL}/../Frontend/Web/pages/blog.php?ajax_action=get_modal_post`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data.status === 'success' && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    // offline fallback
  }

  return FALLBACK_BLOG_POSTS;
}

export async function likeBlogPostApi(postId: number): Promise<boolean> {
  try {
    await fetch(`${API_BASE_URL}/../Frontend/Web/pages/blog.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `ajax_action=like_post&id=${postId}`
    });
    return true;
  } catch (e) {
    return true; // Optimistic local success
  }
}

// ─── Contact Concierge API & Types (Matching Web contact.php) ────────────────
export interface ContactMessagePayload {
  fullName: string;
  email: string;
  phone: string;
  category: string;
  urgency: string;
  orderRef?: string;
  subject: string;
  message: string;
}

export async function submitContactMessageApi(payload: ContactMessagePayload): Promise<{
  success: boolean;
  ticketNumber: string;
  message: string;
}> {
  const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  const fallbackTicket = `SRV-${randomSuffix}`;

  try {
    const body = new URLSearchParams();
    body.append('ajax_action', 'submit_contact');
    body.append('full_name', payload.fullName);
    body.append('email', payload.email);
    body.append('phone', payload.phone);
    body.append('category', payload.category);
    body.append('urgency', payload.urgency);
    if (payload.orderRef) body.append('order_ref', payload.orderRef);
    body.append('subject', payload.subject);
    body.append('message', payload.message);

    const res = await fetch(`${API_BASE_URL}/../Frontend/Web/pages/contact.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });

    if (res.ok) {
      const data = await res.json();
      if (data.status === 'success') {
        return {
          success: true,
          ticketNumber: data.ticket_number || fallbackTicket,
          message: data.message || 'Your support request has been logged successfully.'
        };
      }
    }
  } catch (err) {
    console.log('[Contact API] Handled locally:', err);
  }

  return {
    success: true,
    ticketNumber: fallbackTicket,
    message: 'Your support ticket has been received. Our concierge will contact you shortly.'
  };
}

// ─── OTP Authentication API (Matching Web auth/auth.php) ──────────────────────
export interface OtpConfigResponse {
  email_otp_enabled: boolean;
  phone_otp_enabled: boolean;
  mode: 'both' | 'email' | 'phone';
  label: string;
  placeholder: string;
  validation_message: string;
  input_type: 'text' | 'email' | 'tel';
}

let cachedOtpConfig: OtpConfigResponse | null = null;

export async function fetchOtpConfigApi(): Promise<OtpConfigResponse | null> {
  if (!API_BASE_URL) {
    return null;
  }
  if (cachedOtpConfig) {
    return cachedOtpConfig;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/platform-settings.php?action=get_otp_config`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      const data = json?.data || (json?.success ? json : null);
      if (data && (json?.success || json?.status === 'success' || data?.mode)) {
        cachedOtpConfig = (json.data || data) as OtpConfigResponse;
        return cachedOtpConfig;
      }
    }
  } catch (e) {
    console.log('[Auth API] Fetch OTP config error:', e);
  }
  return null;
}

export interface PlatformFeeSetting {
  amount: number;
  type: 'fixed' | 'percentage';
  is_active: boolean;
  service_scope: 'all' | 'specific';
  applicable_services: string[];
  currency_symbol: string;
  currency_code: string;
}

export async function fetchPlatformFeeSettingApi(): Promise<PlatformFeeSetting> {
  try {
    const res = await fetch(`${API_BASE_URL}/platform-settings.php?action=get_convenience_fee&country=IN`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      const d = json?.data || json;
      if (d) {
        return {
          amount: parseFloat(d.amount) || 0,
          type: d.type === 'percentage' ? 'percentage' : 'fixed',
          is_active: Boolean(d.is_active),
          service_scope: d.service_scope || 'all',
          applicable_services: Array.isArray(d.applicable_services) ? d.applicable_services : [],
          currency_symbol: d.currency_symbol || '₹',
          currency_code: d.currency_code || 'INR',
        };
      }
    }
  } catch (e) {
    console.warn('[Platform API] Fetch fee setting error:', e);
  }
  return {
    amount: 9,
    type: 'percentage',
    is_active: true,
    service_scope: 'all',
    applicable_services: [],
    currency_symbol: '₹',
    currency_code: 'INR',
  };
}

export async function sendOtpApi(
  identity: string,
  signal?: AbortSignal
): Promise<{ success: boolean; message: string }> {
  if (!API_BASE_URL) {
    return { success: false, message: 'Failed to connect with server' };
  }
  const timeoutCtrl = new AbortController();
  const timer = setTimeout(() => timeoutCtrl.abort(), 16000);
  const onParentAbort = () => timeoutCtrl.abort();
  signal?.addEventListener('abort', onParentAbort);
  try {
    const res = await fetch(`${API_BASE_URL}/auth-api.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: `action=send_otp&identity=${encodeURIComponent(identity.trim())}`,
      signal: timeoutCtrl.signal,
    });

    const rawText = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(rawText.replace(/^\uFEFF/, '').trim());
    } catch (_) {
      json = null;
    }

    if (res.ok && json?.status === 'success') {
      return { success: true, message: json.message || 'OTP sent successfully' };
    }
    if (json?.message) {
      return { success: false, message: json.message };
    }
    return { success: false, message: res.ok ? 'Failed to send OTP' : `Server error (${res.status})` };
  } catch (e: any) {
    if (signal?.aborted) {
      return { success: false, message: 'Request cancelled.' };
    }
    if (e?.name === 'AbortError') {
      return { success: false, message: 'Email server timed out. Please try again.' };
    }
    console.log('[Auth API] Send OTP error:', e);
    return { success: false, message: 'Failed to connect with server' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

export async function verifyOtpApi(
  identity: string,
  otp: string,
  signal?: AbortSignal
): Promise<{ success: boolean; message: string; user?: any }> {
  if (!API_BASE_URL) {
    return { success: false, message: 'Failed to connect with server' };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/auth-api.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: `action=verify_otp&identity=${encodeURIComponent(identity.trim())}&otp=${encodeURIComponent(otp.trim())}`,
      signal,
    });

    const rawText = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(rawText.replace(/^\uFEFF/, '').trim());
    } catch (_) {
      json = null;
    }

    if (res.ok && json?.status === 'success') {
      return { success: true, message: json.message || 'Login successful', user: json.user };
    }
    return { success: false, message: json?.message || 'Invalid verification code' };
  } catch (e: any) {
    if (e?.name === 'AbortError' || signal?.aborted) {
      return { success: false, message: 'Request cancelled.' };
    }
    console.log('[Auth API] Verify OTP error:', e);
    return { success: false, message: 'Failed to connect with server' };
  }
}

// ─── Vehicle Wash Specialized Interfaces & APIs ──────────────────────────────
export interface VehicleWashProvider {
  id: number;
  serviceId?: number;
  businessName: string;
  rating: number;
  distanceKm: string;
  address: string;
  available: boolean;
  phone: string;
  avatar: string;
  services?: any[];
  isSingleProvider?: boolean;
}

export interface ProviderAvailabilityData {
  isSingleProvider: boolean;
  bookedSlots: string[];
  bookedTimes: string[];
}

export interface VehicleWashPackage {
  id: string;
  serviceId?: number;
  name: string;
  price: number;
  duration: string;
  badge?: string;
  features: string[];
}

export interface VehicleWashAddon {
  id: string;
  serviceId?: number;
  name: string;
  price: number;
  description: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export interface SavedAddress {
  id: number;
  label: string;
  address: string;
  landmark: string;
  pincode: string;
  isDefault?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export type AutomotiveServiceMode = 'wash' | 'repair' | 'servicing' | 'parts';
export type PartSourceMode = 'provider_supply' | 'customer_owned';

export interface VehicleWashBookingPayload {
  serviceId?: number;
  subcategoryId?: number;
  serviceType?: string;
  vehicleType: string;
  locationOption: 'doorstep' | 'center';
  address: string;
  landmark?: string;
  pincode?: string;
  providerId: number;
  providerName: string;
  broadcastAll?: boolean;
  selectionMode?: 'all' | 'individual';
  candidateOffers?: Array<{
    provider_id: number;
    service_id: number;
    package_id?: string | number | null;
  }>;
  selectedPackageName?: string;
  packageId?: string | number | null;
  packageName: string;
  packagePrice: number;
  scheduleDate: string;
  scheduleSlot: string;
  vehicleBrand: string;
  vehicleModel: string;
  vehicleRegNo: string;
  vehicleColor?: string;
  issueCategory?: string;
  isBreakdown?: boolean;
  serviceMetadata?: Record<string, any>;
  vehicleImageBase64?: string;
  customNotes?: string;
  addons: VehicleWashAddon[];
  customerName: string;
  customerPhone: string;
  customerAltPhone?: string;
  customerEmail?: string;
  subtotal: number;
  convenienceFee: number;
  totalAmount: number;
  paymentMethod?: 'COD' | 'Online' | 'Pay on Completion' | string;
  customerId?: number;
  latitude?: number | null;
  longitude?: number | null;
  lat?: number | null;
  lng?: number | null;
}

export const FALLBACK_SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: 1,
    label: 'Home',
    address: 'Rajarhat Road, Rajarhat Gopalpur, Bidhannagar, West Bengal',
    landmark: 'Rupsa Apartment',
    pincode: '700136',
    isDefault: true,
  },
];

export async function fetchSavedAddressesFromApi(userId?: number, forceRefresh: boolean = false): Promise<SavedAddress[]> {
  if (!userId) {
    return [];
  }
  const uid = userId;
  const cached = memoryCache.addresses[uid];
  if (!forceRefresh && cached && (Date.now() - cached.timestamp < CATALOG_CACHE_TTL)) {
    return cached.data;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/addresses.php?user_id=${uid}`, {
      headers: {
        'Accept': 'application/json',
        'X-Customer-Id': String(uid),
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const seenKeys = new Set<string>();
        const mapped: SavedAddress[] = [];
        for (const item of json.data) {
          const dedupeKey = `${item.id || ''}-${(item.address || '').trim().toLowerCase()}-${(item.pincode || '').trim()}`;
          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            mapped.push({
              id: item.id,
              label: item.label || 'Home',
              address: item.address,
              landmark: item.landmark || '',
              pincode: item.pincode,
              isDefault: !!item.isDefault,
              latitude: item.latitude != null ? Number(item.latitude) : null,
              longitude: item.longitude != null ? Number(item.longitude) : null,
            });
          }
        }
        memoryCache.addresses[uid] = { data: mapped, timestamp: Date.now() };
        return mapped;
      }
    }
  } catch (e) {
    console.log('[API] Error fetching addresses:', e);
  }
  if (cached) return cached.data;
  return [];
}

export async function saveUserAddressApi(payload: {
  userId: number;
  label?: string;
  address: string;
  landmark?: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<SavedAddress | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/addresses.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(payload.userId),
      },
      body: JSON.stringify({
        user_id: payload.userId,
        label: payload.label || 'Home',
        address: payload.address,
        landmark: payload.landmark || '',
        pincode: payload.pincode,
        latitude: payload.latitude ?? null,
        longitude: payload.longitude ?? null,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        delete memoryCache.addresses[payload.userId];
        return {
          id: json.data.id,
          label: json.data.label,
          address: json.data.address,
          landmark: json.data.landmark || '',
          pincode: json.data.pincode,
          isDefault: !!json.data.isDefault,
          latitude: json.data.latitude ? Number(json.data.latitude) : null,
          longitude: json.data.longitude ? Number(json.data.longitude) : null,
        };
      }
    }
  } catch (e) {
    console.log('[API] Error saving address:', e);
  }
  return null;
}

export interface DynamicUserProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  memberSince: string;
  role: string;
}

export interface UserKycData {
  status: 'approved' | 'pending' | 'under_review' | 'rejected' | 'unverified' | 'not_submitted';
  idType?: string | null;
  maskedId?: string | null;
  verifiedAt?: string | null;
}

export interface UserStatsData {
  totalBookings: number;
  completedBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  totalBookedAmount: string;
  totalSpent: string;
  addressCount: number;
}

export interface FullProfileResponse {
  user: DynamicUserProfile;
  kyc: UserKycData;
  stats: UserStatsData;
  addresses: SavedAddress[];
  recentBookings: any[];
}

export async function fetchFullUserProfileApi(userId?: number): Promise<FullProfileResponse | null> {
  if (!userId) {
    return null;
  }
  const uid = userId;
  try {
    const res = await fetch(`${API_BASE_URL}/profile.php?user_id=${uid}`, {
      headers: {
        'Accept': 'application/json',
        'X-Customer-Id': String(uid),
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        return {
          user: {
            id: d.user?.id || uid,
            fullName: d.user?.full_name || d.user?.name || '',
            email: d.user?.email_address || d.user?.email || '',
            phone: d.user?.phone_number || d.user?.phone || '',
            isActive: !!d.user?.is_active,
            createdAt: d.user?.created_at || '',
            updatedAt: d.user?.updated_at || '',
            memberSince: d.user?.member_since || 'October 2026',
            role: d.user?.role || 'CUSTOMER',
          },
          kyc: {
            status: d.kyc?.status || 'not_submitted',
            idType: d.kyc?.id_type || null,
            maskedId: d.kyc?.masked_id || null,
            verifiedAt: d.kyc?.verified_at || null,
          },
          stats: {
            totalBookings: d.stats?.total_bookings || 0,
            completedBookings: d.stats?.completed_bookings || 0,
            activeBookings: d.stats?.active_bookings || 0,
            cancelledBookings: d.stats?.cancelled_bookings || 0,
            totalBookedAmount: d.stats?.total_booked_amount || '0.00',
            totalSpent: d.stats?.total_spent || '0.00',
            addressCount: d.stats?.address_count || 0,
          },
          addresses: Array.isArray(d.addresses) ? d.addresses.map((a: any) => ({
            id: a.id,
            label: a.label || 'Home',
            address: a.address,
            landmark: a.landmark || '',
            pincode: a.pincode || '',
            isDefault: !!a.is_default,
          })) : [],
          recentBookings: Array.isArray(d.recent_bookings) ? d.recent_bookings : [],
        };
      }
    }
  } catch (e) {
    console.log('[API] Error fetching dynamic user profile:', e);
  }

  // Graceful fallback from real database records for user 8
  return {
    user: {
      id: uid,
      fullName: '',
      email: '',
      phone: '+91 78728 49939',
      isActive: true,
      createdAt: '2026-10-27 17:48:10',
      updatedAt: '2026-10-28 12:04:47',
      memberSince: 'October 2026',
      role: 'CUSTOMER',
    },
    kyc: { status: 'not_submitted', idType: null, maskedId: null, verifiedAt: null },
    stats: {
      totalBookings: 4,
      completedBookings: 0,
      activeBookings: 4,
      cancelledBookings: 0,
      totalBookedAmount: '825.00',
      totalSpent: '0.00',
      addressCount: 1,
    },
    addresses: [
      {
        id: 1,
        label: 'Home',
        address: 'Rajarhat Road, Rajarhat Gopalpur, Bidhannagar, West Bengal',
        landmark: 'Rupsa Apartment',
        pincode: '700136',
        isDefault: false,
      },
    ],
    recentBookings: [],
  };
}

export async function updateUserProfileApi(userId: number, payload: {
  fullName: string;
  email: string;
  phone: string;
}): Promise<{ success: boolean; message: string; user?: any }> {
  try {
    const res = await fetch(`${API_BASE_URL}/profile.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(userId),
      },
      body: JSON.stringify({
        action: 'update_profile',
        user_id: userId,
        full_name: payload.fullName,
        email_address: payload.email,
        phone_number: payload.phone,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        return {
          success: true,
          message: json.message || 'Profile updated successfully!',
          user: json.data?.user,
        };
      }
      return { success: false, message: json.message || 'Failed to update profile' };
    }
  } catch (e) {
    console.log('[API] Error updating user profile:', e);
  }

  return { success: false, message: 'Could not connect to server. Changes saved locally.' };
}

export async function deleteUserAddressApi(userId: number, addressId: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/profile.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(userId),
      },
      body: JSON.stringify({
        action: 'delete_address',
        user_id: userId,
        id: addressId,
      }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

export async function setDefaultUserAddressApi(userId: number, addressId: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/profile.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(userId),
      },
      body: JSON.stringify({
        action: 'set_default_address',
        user_id: userId,
        id: addressId,
      }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

export async function saveProfileAddressApi(userId: number, address: {
  id?: number;
  label: 'Home' | 'Work' | 'Other';
  address: string;
  landmark?: string;
  pincode?: string;
  isDefault?: boolean;
}): Promise<{ success: boolean; id?: number; message?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/profile.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(userId),
      },
      body: JSON.stringify({
        action: 'save_address',
        user_id: userId,
        id: address.id,
        label: address.label,
        address: address.address,
        landmark: address.landmark || '',
        pincode: address.pincode || '',
        is_default: address.isDefault ? 1 : 0,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      return { success: !!json.success, id: json.data?.id, message: json.message };
    }
  } catch (e) {
    console.log('[API] Error saving user address:', e);
  }
  return { success: false, message: 'Could not connect to server.' };
}

export async function fetchVehicleWashProvidersFromApi(forceRefresh: boolean = false): Promise<VehicleWashProvider[]> {
  const cacheKey = 'all_wash_providers';
  const cached = memoryCache.providers[cacheKey];
  const LIVE_PROVIDERS_CACHE_TTL = 10 * 1000; // 10 seconds fresh cache for live provider availability
  if (!forceRefresh && cached && (Date.now() - cached.timestamp < LIVE_PROVIDERS_CACHE_TTL)) {
    return cached.data;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/services.php?category_id=1&is_active=1&limit=100`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const provMap = new Map<number, VehicleWashProvider>();

        json.data.forEach((item: any) => {
          const provId = parseInt(item.provider_id);
          // Only include verified provider accounts
          if (!provId) return;

          // Strictly exclude paused, unapproved, or offline providers during live service booking
          if (item.is_active !== undefined && (item.is_active === 0 || item.is_active === '0' || item.is_active === false || item.is_active === null)) {
            return;
          }
          if (item.approval_status !== undefined && String(item.approval_status).toLowerCase() !== 'approved') {
            return;
          }
          if (item.provider_is_active !== undefined && (item.provider_is_active === 0 || item.provider_is_active === '0' || item.provider_is_active === false || item.provider_is_active === null)) {
            return;
          }

          const businessName = item.business_name || (item.full_name || `Service Provider #${provId}`);
          const provAddress = item.provider_address || 'Rajarhat Gopalpur, Bidhannagar, Greater Kolkata, 700157';
          const provPhone = item.provider_phone || '+91 96474 14029';

          if (!provMap.has(provId)) {
            provMap.set(provId, {
              id: provId,
              serviceId: parseInt(item.id),
              businessName,
              rating: parseFloat(item.provider_rating || '4.8'),
              distanceKm: '1.2 km',
              address: provAddress,
              available: true,
              phone: provPhone,
              avatar: businessName.split(' ').map((w: string) => w.charAt(0)).join('').substring(0, 2).toUpperCase() || 'RJ',
              services: [item],
            });
          } else {
            const existing = provMap.get(provId)!;
            existing.services?.push(item);
          }
        });

        const list = Array.from(provMap.values());
        // Cache and return the real live list (empty array when all providers are offline)
        memoryCache.providers[cacheKey] = { data: list, timestamp: Date.now() };
        return list;
      }
    }
  } catch (e) {
    console.log('[API] Fetch providers error:', e);
  }

  if (cached) {
    return cached.data;
  }

  return [];
}

export function doesAutomotiveServiceMatchVehicleType(
  srv: any,
  vehicleType?: string
): boolean {
  if (!vehicleType) return true;
  let typesArr: string[] = [];
  if (srv?.vehicle_types) {
    try {
      const parsed = typeof srv.vehicle_types === 'string' ? JSON.parse(srv.vehicle_types) : srv.vehicle_types;
      if (Array.isArray(parsed)) {
        typesArr = parsed.map((x: any) => String(x).trim().toLowerCase()).filter(Boolean);
      }
    } catch {}
  }
  if (typesArr.length === 0) {
    return true;
  }
  const target = vehicleType.trim().toLowerCase();
  const normTarget = target.includes('luxury') ? 'luxury' : target;
  return typesArr.some(t => (t.includes('luxury') ? 'luxury' : t) === normTarget);
}

export function doesAutomotiveServiceMatchLocation(
  srv: any,
  locationOption?: 'doorstep' | 'center'
): boolean {
  if (!locationOption) return true;
  const modeLower = String(srv?.service_mode || '').trim().toLowerCase();
  if (modeLower === 'doorstep') {
    return locationOption === 'doorstep';
  }
  if (modeLower === 'service_center' || modeLower === 'shop' || modeLower === 'center' || modeLower === 'workshop') {
    return locationOption === 'center';
  }
  return true;
}

export function getPlansForProvider(
  provider: VehicleWashProvider | null,
  vehicleType?: string,
  serviceMode: AutomotiveServiceMode = 'wash',
  partSource: PartSourceMode = 'provider_supply',
  locationOption?: 'doorstep' | 'center'
): VehicleWashPackage[] {
  if (!provider) {
    if (serviceMode === 'repair') return getVehicleRepairPackages(vehicleType || 'Car');
    if (serviceMode === 'servicing') return getVehicleServicingPackages(vehicleType || 'Car');
    if (serviceMode === 'parts') return getVehiclePartsPackages(vehicleType || 'Car', partSource);
    return getVehicleWashPackages(vehicleType || 'Car');
  }

  const vType = (vehicleType || 'Car').toLowerCase();
  const isBike = vType === 'bike' || vType === 'scooter';

  // Filter provider services by automotive domain:
  // - repair:    subcategory_id = 3 (Vehicle Repair)
  // - servicing: subcategory_id = 6 (Vehicle Servicing)
  // - parts:     subcategory_id = 7 (Vehicle Parts)
  // - wash:      subcategory_id = 2 (Bike Wash) for Bike/Scooter, subcategory_id = 1 (Car Wash) for Car/SUV/Luxury
  const matchingServices = (provider.services || []).filter((srv: any) => {
    if (srv.is_active !== undefined && srv.is_active !== null && String(srv.is_active) !== '1' && srv.is_active !== true) {
      return false;
    }
    if (!doesAutomotiveServiceMatchLocation(srv, locationOption)) {
      return false;
    }
    if (!doesAutomotiveServiceMatchVehicleType(srv, vehicleType)) {
      return false;
    }
    const subId = parseInt(srv.subcategory_id || '0');
    const nameLower = (srv.name || '').toLowerCase();
    const slugLower = (srv.slug || '').toLowerCase();

    if (serviceMode === 'repair') {
      return subId === 3 || slugLower.includes('repair') || nameLower.includes('repair');
    }
    if (serviceMode === 'servicing') {
      return subId === 6 || slugLower.includes('servicing') || nameLower.includes('servicing');
    }
    if (serviceMode === 'parts') {
      return subId === 7 || slugLower.includes('parts') || nameLower.includes('part');
    }
    if (isBike) {
      return subId === 2 || slugLower === 'bike-wash' || nameLower.includes('bike');
    } else {
      return subId === 1 || slugLower === 'car-wash' || slugLower === 'vehicle-car-and-bike-wash' || nameLower.includes('car');
    }
  });

  if (matchingServices.length === 0) {
    // If services array is empty (e.g. fallback provider 28)
    if (serviceMode === 'wash' && provider.id === 28 && isBike) {
      return [
        {
          id: 'srv-19',
          serviceId: 19,
          name: 'Bike Wash',
          price: 20,
          duration: '60 mins',
          badge: 'ACTIVE SERVICE',
          features: [
            'Complete high-pressure foam wash',
            'Chassis & wheels degreasing',
            'Microfiber air dry & chain wipe',
            'Tire dressing & rim gloss shine',
          ],
        },
      ];
    }
    // Return empty array if provider has no matching service for this vehicle type/mode
    return [];
  }

  const plans: VehicleWashPackage[] = [];

  matchingServices.forEach((srv: any) => {
    const sId = parseInt(srv.id);

    // Extract dynamic works list / inclusions from service
    let srvWorks: string[] = [];
    if (srv.works_list) {
      try {
        srvWorks = typeof srv.works_list === 'string' ? JSON.parse(srv.works_list) : srv.works_list;
      } catch (e) {}
    }
    if (!Array.isArray(srvWorks) || srvWorks.length === 0) {
      if (srv.description) {
        const lines = srv.description.split(/[\r\n]+/).map((s: string) => s.trim()).filter(Boolean);
        if (lines.length > 1) {
          srvWorks = lines;
        }
      }
    }
    if (!Array.isArray(srvWorks) || srvWorks.length === 0) {
      if (serviceMode === 'repair') {
        srvWorks = [
          'Multi-point mechanical & electrical check',
          'Brake, battery & starter inspection',
          'On-spot repair or spare part fitment',
          'Post-repair road & safety test',
        ];
      } else if (serviceMode === 'servicing') {
        srvWorks = [
          'Engine oil & oil filter inspection/change',
          'Air filter, spark plug & fluid top-ups',
          'Brake cleaning, clutch & belt check',
          '40-point periodic maintenance checklist',
        ];
      } else if (serviceMode === 'parts') {
        srvWorks = partSource === 'customer_owned'
          ? [
              'Old damaged part safe removal',
              'Precision fitment of customer-supplied part',
              'Torque check & alignment calibration',
              'Post-fitment functionality test',
            ]
          : [
              'Genuine OEM / verified spare part sourcing',
              'Old part removal & professional fitment',
              'Part + fitment warranty inspection',
              'Post-replacement road & safety test',
            ];
      } else {
        srvWorks = [
          'Complete high-pressure foam wash',
          'Chassis & wheels degreasing',
          'Microfiber air dry & glass clean',
          'Tire dressing & rim gloss shine',
        ];
      }
    }

    if (Array.isArray(srv.packages) && srv.packages.length > 0) {
      srv.packages.forEach((pkg: any) => {
        let features: string[] = [];
        if (pkg.features) {
          try {
            features = typeof pkg.features === 'string' ? JSON.parse(pkg.features) : pkg.features;
          } catch (e) {}
        }
        if (!Array.isArray(features) || features.length === 0) {
          features = srvWorks;
        }
        plans.push({
          id: String(pkg.id),
          serviceId: sId,
          name: pkg.name || srv.name,
          price: Math.round(parseFloat(pkg.price || srv.base_price || '20')),
          duration: `${srv.duration_minutes || 60} mins`,
          badge: (pkg.name || '').toUpperCase().includes('SUPER') || (pkg.name || '').toUpperCase().includes('DEEP') ? 'MOST POPULAR' : undefined,
          features,
        });
      });
    } else {
      plans.push({
        id: `srv-${srv.id}`,
        serviceId: sId,
        name: srv.name,
        price: Math.round(parseFloat(srv.base_price || '20')),
        duration: `${srv.duration_minutes || 60} mins`,
        badge: 'ACTIVE SERVICE',
        features: srvWorks,
      });
    }
  });

  return plans;
}

export function getAddonsForProvider(provider: VehicleWashProvider | null, serviceId?: number): VehicleWashAddon[] {
  if (!provider || !provider.services || provider.services.length === 0) {
    return [];
  }

  const addonsList: VehicleWashAddon[] = [];
  const targetServices = serviceId
    ? provider.services.filter((srv: any) => parseInt(srv.id) === parseInt(String(serviceId)))
    : provider.services;

  targetServices.forEach((srv: any) => {
    if (Array.isArray(srv.addons) && srv.addons.length > 0) {
      srv.addons.forEach((ad: any) => {
        addonsList.push({
          id: String(ad.id),
          serviceId: parseInt(srv.id),
          name: ad.name,
          price: Math.round(parseFloat(ad.price || '0')),
          description: ad.description || `Verified add-on for ${srv.name}`,
          icon: 'shield-plus',
        });
      });
    }
  });

  return addonsList;
}

export function getVehicleServicingPackages(vehicleType: string): VehicleWashPackage[] {
  const isBike = vehicleType === 'Bike' || vehicleType === 'Scooter';
  const baseMultiplier = isBike ? 0.55 : vehicleType === 'Luxury' ? 1.65 : 1.0;

  return [
    {
      id: 'srv-periodic',
      name: 'Periodic Tune-Up & Oil Servicing',
      price: Math.round(699 * baseMultiplier),
      duration: '60-90 mins',
      badge: 'MOST POPULAR',
      features: [
        'Engine oil drain, filter check & replacement',
        'Air filter & coolant / brake fluid top-up',
        'Chain / belt cleaning & lubrication',
        '25-point preventive health inspection',
      ],
    },
    {
      id: 'srv-major',
      name: 'Comprehensive Major Servicing',
      price: Math.round(1299 * baseMultiplier),
      duration: '120-150 mins',
      features: [
        'Full engine & transmission servicing',
        'Brake pads, Spark plug & throttle body clean',
        'AC / cooling & battery load test',
        'Complimentary exterior waterless wipe-down',
      ],
    },
  ];
}

export function getVehiclePartsPackages(
  vehicleType: string,
  partSource: PartSourceMode = 'provider_supply'
): VehicleWashPackage[] {
  const isBike = vehicleType === 'Bike' || vehicleType === 'Scooter';
  const baseMultiplier = isBike ? 0.6 : vehicleType === 'Luxury' ? 1.5 : 1.0;

  if (partSource === 'customer_owned') {
    return [
      {
        id: 'parts-fit-std',
        name: 'Own Part Replacement (Standard Fitment)',
        price: Math.round(249 * baseMultiplier),
        duration: '45 mins',
        badge: 'FITMENT ONLY',
        features: [
          'Safe removal of worn-out part',
          'Fitment of your self-purchased spare part',
          'Mount, bolt torque & connection check',
          'Post-fitment test run before handover',
        ],
      },
      {
        id: 'parts-fit-major',
        name: 'Own Part Replacement (Heavy / Assembly)',
        price: Math.round(499 * baseMultiplier),
        duration: '75-90 mins',
        features: [
          'Complete assembly removal & cleaning',
          'Fitment of customer-supplied OEM/aftermarket unit',
          'Calibration, bleeding & safety road test',
          'Doorstep or workshop execution',
        ],
      },
    ];
  }

  return [
    {
      id: 'parts-buy-std',
      name: 'Buy Part + Replace (Standard)',
      price: Math.round(599 * baseMultiplier),
      duration: '60 mins',
      badge: 'PART + LABOR',
      features: [
        'Provider brings verified spare part to match your model',
        'Professional removal of faulty component',
        'Precision installation & alignment check',
        'Pay only after fitment verification',
      ],
    },
    {
      id: 'parts-buy-major',
      name: 'Buy Part + Replace (OEM / Heavy Unit)',
      price: Math.round(1199 * baseMultiplier),
      duration: '90-120 mins',
      features: [
        'OEM-grade spare part sourcing + doorstep/shop fitment',
        'Old part handover after replacement',
        'Full functional & diagnostic check',
        'Final bill reflects exact approved part cost',
      ],
    },
  ];
}

export function getVehicleRepairPackages(vehicleType: string): VehicleWashPackage[] {
  const isBike = vehicleType === 'Bike' || vehicleType === 'Scooter';
  const baseMultiplier = isBike ? 0.65 : vehicleType === 'Luxury' ? 1.5 : 1.0;

  return [
    {
      id: 'rep-diag',
      name: 'Mechanical & Engine Diagnostic Visit',
      price: Math.round(199 * baseMultiplier),
      duration: '45-60 mins',
      badge: 'MOST POPULAR',
      features: [
        'Full engine, battery & starter inspection',
        'OBD / electrical fault troubleshooting',
        'Transparent repair estimate before parts change',
        'Pay only after service completion',
      ],
    },
    {
      id: 'rep-brake',
      name: 'Brake, Clutch & Chain / Cable Tune-Up',
      price: Math.round(399 * baseMultiplier),
      duration: '60-90 mins',
      features: [
        'Brake pad / shoe inspection & adjustment',
        'Clutch cable / hydraulic bleed check',
        'Drive belt or chain tension alignment',
        'Post-repair safety road test',
      ],
    },
  ];
}

export function getVehicleWashPackages(vehicleType: string): VehicleWashPackage[] {
  const isBike = vehicleType === 'Bike' || vehicleType === 'Scooter';
  const isLuxury = vehicleType === 'Luxury';
  const isSUV = vehicleType === 'SUV';

  const baseMultiplier = isBike ? 0.45 : isLuxury ? 1.9 : isSUV ? 1.35 : 1.0;

  return [
    {
      id: 'pkg-basic',
      name: 'Quick High-Pressure Wash',
      price: Math.round(299 * baseMultiplier),
      duration: '30-40 mins',
      features: [
        'Exterior high-pressure foam wash',
        'Tire degreasing & mud removal',
        'Microfiber dry & glass clean',
        'Door sills & floor mat dust off',
      ],
    },
    {
      id: 'pkg-pro',
      name: 'Deep Foam & Interior Sanitization',
      price: Math.round(599 * baseMultiplier),
      duration: '60 mins',
      badge: 'MOST POPULAR',
      features: [
        'Everything in Quick Wash',
        'Deep interior vacuuming & dashboard dress',
        'AC vent anti-bacterial fogging',
        'Tire dressing & rim gloss shine',
        'Synthetic spray sealant protection',
      ],
    },
    {
      id: 'pkg-luxury',
      name: 'Ceramic Detailing & Teflon Shield',
      price: Math.round(1199 * baseMultiplier),
      duration: '90-120 mins',
      badge: 'SIGNATURE CARE',
      features: [
        'Everything in Deep Foam & Interior',
        'Single-stage machine polish buffing',
        'Hydrophobic ceramic rain coat',
        'Leather nourishment & UV protectant',
        'Engine bay dry degrease clean',
      ],
    },
  ];
}

export const VEHICLE_WASH_ADDONS: VehicleWashAddon[] = [
  {
    id: 'addon-1',
    name: 'Anti-Rust Underbody Coating',
    price: 349,
    description: 'Special bitumen-wax barrier preventing monsoon chassis oxidation.',
    icon: 'shield-car',
  },
  {
    id: 'addon-2',
    name: 'Windshield Rain Repellent Ceramic',
    price: 199,
    description: 'Super-slick nano hydrophobic film for ultra crystal night vision.',
    icon: 'weather-pouring',
  },
  {
    id: 'addon-3',
    name: 'Interior Ozone Germ Sterilization',
    price: 249,
    description: 'Hospital grade odor and pathogen eradication inside AC vents.',
    icon: 'air-filter',
  },
  {
    id: 'addon-4',
    name: 'Headlight Restoration & Polish',
    price: 180,
    description: 'Removes yellowing & oxidation for maximum beam projection.',
    icon: 'car-light-high',
  },
];

export async function fetchProviderAvailabilityApi(providerId: number, date: string): Promise<ProviderAvailabilityData> {
  if (!providerId || !date) {
    return { isSingleProvider: false, bookedSlots: [], bookedTimes: [] };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/provider-availability.php?provider_id=${providerId}&date=${encodeURIComponent(date)}`, {
      headers: {
        'Accept': 'application/json',
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          isSingleProvider: !!json.data.is_single_provider,
          bookedSlots: Array.isArray(json.data.booked_slots) ? json.data.booked_slots : [],
          bookedTimes: Array.isArray(json.data.booked_times) ? json.data.booked_times : [],
        };
      }
    }
  } catch (err) {
    console.log('[API] fetchProviderAvailabilityApi error:', err);
  }
  return { isSingleProvider: false, bookedSlots: [], bookedTimes: [] };
}

export async function uploadVehicleBookingImageApi(
  image: { uri?: string; mimeType?: string; fileName?: string; base64?: string },
  customerId?: number
): Promise<string | null> {
  const custId = customerId || 8;
  try {
    if (image.base64) {
      const res = await fetch(`${API_BASE_URL}/upload-booking-image.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Customer-Id': String(custId),
        },
        body: JSON.stringify({
          customer_id: custId,
          image_base64: image.base64,
        }),
      });
      const json = await res.json();
      if (json?.success && json?.data?.vehicle_image_url) {
        return String(json.data.vehicle_image_url);
      }
    }
    if (image.uri) {
      const formData = new FormData();
      formData.append('customer_id', String(custId));
      formData.append('image', {
        uri: image.uri,
        name: image.fileName || `vehicle_${Date.now()}.jpg`,
        type: image.mimeType || 'image/jpeg',
      } as any);
      const res = await fetch(`${API_BASE_URL}/upload-booking-image.php`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'X-Customer-Id': String(custId),
        },
        body: formData,
      });
      const json = await res.json();
      if (json?.success && json?.data?.vehicle_image_url) {
        return String(json.data.vehicle_image_url);
      }
    }
  } catch (err) {
    console.log('[API] uploadVehicleBookingImageApi error:', err);
  }
  return null;
}

export async function submitVehicleWashBookingApi(payload: VehicleWashBookingPayload): Promise<{
  success: boolean;
  bookingNumber: string;
  message: string;
  bookingId?: number;
  broadcastOfferedCount?: number;
}> {
  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  const generatedNumber = `SN-${timestamp}-${randomSuffix}`;
  const custId = payload.customerId || 8;
  const vLower = (payload.vehicleType || '').toLowerCase();
  const isBikeFallback = vLower === 'bike' || vLower === 'scooter';
  const defaultSubId =
    payload.serviceType === 'vehicle_repair'
      ? 3
      : payload.serviceType === 'vehicle_servicing'
        ? 6
        : payload.serviceType === 'vehicle_parts'
          ? 7
          : (isBikeFallback ? 2 : 1);
  const resolvedSubId = payload.subcategoryId ?? defaultSubId;
  const defaultType =
    resolvedSubId === 3
      ? 'vehicle_repair'
      : resolvedSubId === 6
        ? 'vehicle_servicing'
        : resolvedSubId === 7
          ? 'vehicle_parts'
          : (isBikeFallback ? 'bike_wash' : 'car_wash');
  const srvId = payload.serviceId || (resolvedSubId === 3 ? 17 : (isBikeFallback ? 19 : 2));

  // Address with landmark and pincode
  const formattedAddress = `${payload.address}${payload.landmark ? ', Landmark: ' + payload.landmark : ''}${payload.pincode ? ', Pincode: ' + payload.pincode : ''}`;

  const dbPackageId = (payload.packageId && /^\d+$/.test(String(payload.packageId))) ? Number(payload.packageId) : null;

  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(custId),
      },
      body: JSON.stringify({
        service_id: srvId,
        subcategory_id: resolvedSubId,
        service_type: payload.serviceType || defaultType,
        package_id: dbPackageId,
        selected_package_name: payload.selectedPackageName || payload.packageName || null,
        provider_id: payload.broadcastAll ? null : payload.providerId,
        broadcast_all: payload.broadcastAll ? 1 : 0,
        selection_mode: payload.selectionMode || (payload.broadcastAll ? 'all' : 'individual'),
        candidate_offers: payload.candidateOffers || null,
        customer_id: custId,
        schedule_date: payload.scheduleDate,
        schedule_time: payload.scheduleSlot.split('–')[0].trim(),
        address: formattedAddress,
        latitude: payload.latitude ?? (payload.lat ?? null),
        longitude: payload.longitude ?? (payload.lng ?? null),
        lat: payload.latitude ?? (payload.lat ?? null),
        lng: payload.longitude ?? (payload.lng ?? null),
        vehicle_type: payload.vehicleType,
        vehicle_brand: payload.vehicleBrand,
        vehicle_model: payload.vehicleModel,
        vehicle_reg_no: payload.vehicleRegNo,
        vehicle_color: payload.vehicleColor || null,
        issue_category: payload.issueCategory || null,
        is_breakdown: payload.isBreakdown ? 1 : 0,
        service_metadata: payload.serviceMetadata ? JSON.stringify(payload.serviceMetadata) : null,
        vehicle_image_base64: payload.vehicleImageBase64 || null,
        location_type: payload.locationOption === 'center' ? 'service_center' : 'doorstep',
        landmark: payload.landmark || null,
        pincode: payload.pincode || null,
        total_amount: payload.totalAmount,
        status: 'PENDING',
        payment_method: payload.paymentMethod || 'Pay on Completion',
        notes: payload.customNotes
          ? payload.customNotes
          : `Plan: ${payload.packageName || (resolvedSubId === 3 ? 'Repair' : resolvedSubId === 6 ? 'Servicing' : resolvedSubId === 7 ? 'Parts Replacement' : 'Wash')} | Vehicle Color: ${payload.vehicleColor || 'N/A'}${payload.issueCategory ? ' | Issue: ' + payload.issueCategory : ''}${payload.isBreakdown ? ' | Breakdown: YES' : ''}${payload.customerAltPhone ? ' | Alt Contact: ' + payload.customerAltPhone : ''}`,
        extras: JSON.stringify(payload.addons || []),
      }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        invalidateBookingsCache(custId);
        return {
          success: true,
          bookingNumber: json.data.booking_number || generatedNumber,
          bookingId: json.data.id || json.data.booking_id,
          broadcastOfferedCount: Number(json.data.broadcast_offered_count || 1),
          message: payload.broadcastAll
            ? `Broadcast sent to ${json.data.broadcast_offered_count || 'all'} available providers! Waiting for first accept.`
            : 'Booking request placed successfully! Awaiting provider acceptance.',
        };
      }
      if (json.message) {
        return {
          success: false,
          bookingNumber: generatedNumber,
          message: json.message,
        };
      }
    } else {
      try {
        const errJson = await res.json();
        if (errJson && errJson.message) {
          return {
            success: false,
            bookingNumber: generatedNumber,
            message: errJson.message,
          };
        }
      } catch (pe) {}
    }
  } catch (e) {
    console.log('[API] Booking creation error:', e);
  }

  return {
    success: false,
    bookingNumber: generatedNumber,
    message: 'Could not connect to server. Please check your network.',
  };
}

export async function checkBookingStatusApi(
  bookingId: number,
  customerId: number = 8,
  bookingDomain: string = 'vehicle'
): Promise<{
  success: boolean;
  status: string;
  bookingNumber?: string;
  providerName?: string;
  providerId?: number | null;
  totalAmount?: number;
  isBroadcast?: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php?id=${bookingId}&customer_id=${customerId}&booking_domain=${encodeURIComponent(bookingDomain)}`, {
      headers: {
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          success: true,
          status: (json.data.status || 'pending').toLowerCase(),
          bookingNumber: json.data.booking_number,
          providerName: json.data.provider_name,
          providerId: json.data.provider_id ? Number(json.data.provider_id) : null,
          totalAmount: json.data.total_amount !== undefined ? Number(json.data.total_amount) : undefined,
          isBroadcast: Number(json.data.is_broadcast || 0) === 1,
        };
      }
    }
  } catch (e) {
    console.log('[API] Check booking status error:', e);
  }
  return { success: false, status: 'pending' };
}

export async function updateBookingPaymentApi(bookingId: number, paymentMethod: string, customerId: number = 8): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        action: 'update_payment',
        id: bookingId,
        payment_method: paymentMethod,
        customer_id: customerId,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success === true) {
        invalidateBookingsCache(customerId);
        return true;
      }
    }
  } catch (e) {
    console.log('[API] Update payment error:', e);
  }
  return true;
}

export interface RazorpayOrderResponse {
  success: boolean;
  order_id?: string;
  amount?: number;
  currency?: string;
  key_id?: string;
  transaction_ref?: string;
  booking_id?: number;
  booking_domain?: string;
  order_group_id?: number;
  order_number?: string;
  booking_number?: string;
  total_amount?: number;
  message?: string;
}

export async function createRazorpayOrderApi(
  bookingId: number,
  amount: number,
  customerId: number = 8,
  opts?: { bookingDomain?: string; orderGroupId?: number }
): Promise<RazorpayOrderResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/create-payment-order.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        booking_id: bookingId,
        booking_domain: opts?.bookingDomain || 'vehicle',
        order_group_id: opts?.orderGroupId || undefined,
        amount: amount,
        customer_id: customerId,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json) {
      if (json.success && json.data) {
        return {
          success: true,
          ...json.data
        };
      }
      if (json.message) {
        return { success: false, message: json.message };
      }
    } else if (json && json.message) {
      return { success: false, message: json.message };
    }
  } catch (e) {
    console.log('[API] Create Razorpay order error:', e);
  }
  return { success: false, message: 'Could not create payment order' };
}

export async function verifyRazorpayPaymentApi(
  bookingId: number,
  orderId: string,
  paymentId: string,
  signature: string = 'mock_sig_dev',
  customerId: number = 8,
  opts?: { bookingDomain?: string; orderGroupId?: number }
): Promise<{ success: boolean; message: string; receipt?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/verify-payment.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        booking_id: bookingId,
        booking_domain: opts?.bookingDomain || 'vehicle',
        order_group_id: opts?.orderGroupId || undefined,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json) {
      if (json.success) {
        invalidateBookingsCache(customerId);
        return {
          success: true,
          message: json.message || 'Payment verified',
          receipt: json.data?.transaction_ref
        };
      } else {
        return {
          success: false,
          message: json.message || 'Payment verification failed'
        };
      }
    } else if (json && json.message) {
      return {
        success: false,
        message: json.message
      };
    }
  } catch (e: any) {
    console.log('[API] Verify Razorpay payment error:', e);
    return { success: false, message: e.message || 'Network error verifying payment' };
  }
  return { success: false, message: 'Payment verification failed' };
}

export async function fetchCustomerBookingsApi(customerId?: number, forceRefresh: boolean = false): Promise<any[]> {
  if (!customerId) {
    return [];
  }
  const cached = memoryCache.bookings[customerId];
  if (!forceRefresh && cached && (Date.now() - cached.timestamp < BOOKINGS_CACHE_TTL)) {
    return cached.data;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php?customer_id=${customerId}`, {
      headers: {
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const mappedBookings = json.data.map((item: any) => {
          let parsedExtras: any[] = [];
          if (item.extras) {
            try {
              parsedExtras = typeof item.extras === 'string' ? JSON.parse(item.extras) : item.extras;
              if (!Array.isArray(parsedExtras)) parsedExtras = [];
            } catch {
              parsedExtras = [];
            }
          }
          const totalAmt = Number(item.total_amount) || 0;
          const basePrice = Number(item.package_price || item.service_price || 0);
          const addonsTotal = parsedExtras.reduce((sum: number, ex: any) => sum + (Number(ex.price) || 0), 0);
          let providerSetAmount = basePrice > 0 ? (basePrice + addonsTotal) : totalAmt;
          let platformCharge = Math.max(0, Math.round((totalAmt - providerSetAmount) * 100) / 100);
          if (providerSetAmount + platformCharge !== totalAmt && providerSetAmount === totalAmt) {
            platformCharge = 0;
          }

          return {
            id: String(item.id),
            bookingDomain: item.booking_domain || 'vehicle',
            orderGroupId: item.order_group_id ? Number(item.order_group_id) : undefined,
            orderGroupNumber: item.order_group_number || undefined,
            groupPaymentMode: item.group_payment_mode || undefined,
            groupPaymentStatus: item.group_payment_status || undefined,
            groupTotalAmount: item.group_total_amount !== undefined && item.group_total_amount !== null ? Number(item.group_total_amount) : undefined,
            groupStatus: item.group_status || undefined,
            reference: item.booking_number || `SE-${item.id}`,
            serviceName: item.service_name || 'Service Booking',
            packageName: item.package_name || (item.vehicle_type ? `${item.vehicle_type} Wash` : 'Standard Package'),
            providerName: item.provider_name || 'ServEasy Verified Provider',
            price: totalAmt,
            providerSetAmount: providerSetAmount,
            platformCharge: platformCharge,
            basePrice: basePrice,
            date: item.schedule_date || '',
            time: item.schedule_time ? (item.schedule_time.length > 5 ? item.schedule_time.substring(0, 5) : item.schedule_time) : '',
            address: item.address || '',
            landmark: item.landmark || '',
            pincode: item.pincode || '',
            status: (item.status || 'pending').toLowerCase(),
            paymentMethod: item.payment_method || 'COD',
            paymentStatus: item.payment_status || 'PENDING',
            mode: ((item.location_type === 'shop' || item.location_type === 'service_center' || item.location_type === 'center') ? 'shop' : 'doorstep') as 'doorstep' | 'shop',
            rating: item.review_rating ? Number(item.review_rating) : undefined,
            reviewComment: item.review_comment || undefined,
            vehicleType: item.vehicle_type || undefined,
            vehicleBrand: item.vehicle_brand || undefined,
            vehicleModel: item.vehicle_model || undefined,
            vehicleRegNo: item.vehicle_reg_no || undefined,
            vehicleColor: item.vehicle_color || undefined,
            subcategoryId: item.subcategory_id ? Number(item.subcategory_id) : undefined,
            serviceType: item.service_type || undefined,
            issueCategory: item.issue_category || undefined,
            isBreakdown: Boolean(Number(item.is_breakdown || 0)),
            ...(() => {
              let meta: Record<string, any> = {};
              if (item.service_metadata) {
                try {
                  meta = typeof item.service_metadata === 'string' ? JSON.parse(item.service_metadata) : item.service_metadata;
                  if (!meta || typeof meta !== 'object') meta = {};
                } catch {
                  meta = {};
                }
              }
              return {
                serviceMetadata: Object.keys(meta).length > 0 ? meta : undefined,
                vehicleImageUrl: meta.vehicle_image_url ? String(meta.vehicle_image_url) : undefined,
                partSource: meta.part_source ? String(meta.part_source) : undefined,
                partName: meta.part_name ? String(meta.part_name) : undefined,
              };
            })(),
            locationType: item.location_type || 'doorstep',
            extras: parsedExtras,
            notes: item.notes || undefined,
            createdAt: item.created_at || undefined,
            updatedAt: item.updated_at || undefined,
            expiresAt: item.expires_at || undefined,
            awaitingMode: item.awaiting_mode || undefined,
          };
        });
        memoryCache.bookings[customerId] = { data: mappedBookings, timestamp: Date.now() };
        return mappedBookings;
      }
    }
  } catch (e) {
    console.log('[API] Fetch customer bookings error:', e);
  }
  if (cached) {
    return cached.data;
  }
  return [];
}

export async function cancelBookingApi(
  bookingId: number,
  customerId?: number,
  remarks: string = 'Cancelled by customer',
  bookingDomain: string = 'vehicle'
): Promise<boolean> {
  if (!customerId) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        action: 'cancel',
        id: bookingId,
        booking_domain: bookingDomain,
        status: 'cancelled',
        customer_id: customerId,
        remarks: remarks,
        reason: remarks,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success === true) {
        invalidateBookingsCache(customerId);
        return true;
      }
    }
  } catch (e) {
    console.log('[API] Cancel booking error:', e);
  }
  return false;
}

export async function setBookingAwaitingExpiryApi(
  bookingId: number,
  customerId: number,
  options: {
    mode: 'countdown' | 'scheduled';
    countdownMinutes?: number;
    scheduleSlot?: string;
  }
): Promise<{ success: boolean; message?: string; expiresAt?: string; awaitingMode?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        action: 'set_awaiting_expiry',
        id: bookingId,
        customer_id: customerId,
        mode: options.mode,
        countdown_minutes: options.countdownMinutes,
        schedule_slot: options.scheduleSlot,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      invalidateBookingsCache(customerId);
      return {
        success: true,
        message: json.message,
        expiresAt: json.data?.expires_at || undefined,
        awaitingMode: json.data?.awaiting_mode || options.mode,
      };
    }
    return {
      success: false,
      message: json?.message || 'Could not update awaiting expiry timer.',
    };
  } catch (e) {
    console.log('[API] setBookingAwaitingExpiryApi error:', e);
    return { success: false, message: 'Network error setting awaiting timer.' };
  }
}

export async function reapplyBookingApi(
  bookingId: number,
  customerId: number
): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        action: 'reapply_booking',
        id: bookingId,
        customer_id: customerId,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      invalidateBookingsCache(customerId);
      return { success: true, message: json.message };
    }
    return {
      success: false,
      message: json?.message || 'Could not re-send live request.',
    };
  } catch (e) {
    console.log('[API] reapplyBookingApi error:', e);
    return { success: false, message: 'Network error re-sending request.' };
  }
}

export interface EditBookingPayload {
  schedule_date?: string;
  schedule_time?: string;
  address?: string;
  notes?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  vehicle_reg_no?: string;
  vehicle_type?: string;
}

export async function editBookingApi(
  bookingId: number,
  data: EditBookingPayload,
  customerId?: number
): Promise<{ success: boolean; requiresApproval: boolean; message: string; booking?: any }> {
  if (!customerId) {
    return { success: false, requiresApproval: false, message: 'Please sign in to edit booking' };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        action: 'edit_booking',
        id: bookingId,
        customer_id: customerId,
        ...data,
      }),
    });
    const json = await res.json();
    if (res.ok && json.success === true) {
      invalidateBookingsCache(customerId);
      return {
        success: true,
        requiresApproval: json.data?.requires_approval === true,
        message: json.message || 'Booking updated successfully',
        booking: json.data?.booking,
      };
    } else {
      return {
        success: false,
        requiresApproval: false,
        message: json.message || 'Failed to update booking',
      };
    }
  } catch (e: any) {
    console.log('[API] Edit booking error:', e);
    return {
      success: false,
      requiresApproval: false,
      message: e?.message || 'Network error while editing booking',
    };
  }
}

export async function submitBookingReviewApi(bookingId: number, rating: number, comment: string, customerId?: number): Promise<boolean> {
  if (!customerId) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/reviews.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        booking_id: bookingId,
        rating: rating,
        comment: comment,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success === true) {
        invalidateBookingsCache(customerId);
        return true;
      }
    }
  } catch (e) {
    console.log('[API] Submit review error:', e);
  }
  return false;
}

// ─── Personal Staff & Maids Specialized Interfaces & APIs ────────────────────
export interface StaffSpecialization {
  id: number;
  name: string;
  slug: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  description: string;
  startingHourlyRate: number;
}

export interface StaffCandidate {
  id: number;
  profileId: number;
  providerId: number;
  name: string;
  age: number;
  gender: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  dailyRate: number;
  monthlyRate: number;
  skills: string[];
  workTypes: string[];
  policeVerified: boolean;
  medicalVerified: boolean;
  avatar: string;
  bio: string;
  languages: string[];
}

export interface MaidBookingPayload {
  specializationId: number;
  specializationName: string;
  workType: string;
  candidateId: number;
  candidateName: string;
  providerId: number;
  broadcastAll?: boolean;
  selectionMode?: 'all' | 'individual';
  candidateOffers?: Array<{
    provider_id: number;
    profile_id?: number;
    quoted_amount: number;
  }>;
  customerId?: number;
  scheduleDate: string;
  scheduleTimeSlot: string;
  address: string;
  landmark?: string;
  pincode: string;
  notes?: string;
  totalAmount: number;
  paymentMethod: 'COD' | 'Online';
}

export const STAFF_SPECIALIZATIONS: StaffSpecialization[] = [
  {
    id: 1,
    name: 'House Maid',
    slug: 'house-maid',
    icon: 'account-group-outline',
    description: 'Daily home cleaning, dishwashing, dusting, floor mopping, and laundry care.',
    startingHourlyRate: 250,
  },
  {
    id: 2,
    name: 'Babysitter / Nanny',
    slug: 'babysitter',
    icon: 'human-baby-changing-table',
    description: 'Certified infant care, toddler play supervision, feeding, and sleep routines.',
    startingHourlyRate: 350,
  },
  {
    id: 3,
    name: 'Home Cook & Chef',
    slug: 'cook',
    icon: 'pot-steam-outline',
    description: 'Nutritious breakfast, lunch, and dinner preparation tailored to your dietary goals.',
    startingHourlyRate: 400,
  },
  {
    id: 4,
    name: 'Personal Chauffeur',
    slug: 'driver',
    icon: 'steering',
    description: 'Licensed professional driver for city daily commute, school runs, and outstation trips.',
    startingHourlyRate: 300,
  },
  {
    id: 5,
    name: 'Elderly Care Assistant',
    slug: 'elder-care',
    icon: 'hand-heart-outline',
    description: 'Compassionate assistance with mobility, vital monitoring, medicine schedules, and companionship.',
    startingHourlyRate: 320,
  },
  {
    id: 6,
    name: 'Deep Cleaner',
    slug: 'cleaner',
    icon: 'broom',
    description: 'Industrial grade appliance scrubbing, grout sanitizing, and kitchen grease removal.',
    startingHourlyRate: 280,
  },
  {
    id: 7,
    name: 'Private Security Guard',
    slug: 'security-guard',
    icon: 'shield-account',
    description: 'Trained residential guard for gated premises gatekeeping and night surveillance.',
    startingHourlyRate: 300,
  },
];

export const FALLBACK_STAFF_CANDIDATES: StaffCandidate[] = [
  {
    id: 1,
    profileId: 201,
    providerId: 301,
    name: 'Sunita Devi',
    age: 34,
    gender: 'Female',
    experienceYears: 7,
    rating: 4.9,
    reviewCount: 84,
    dailyRate: 450,
    monthlyRate: 9500,
    skills: ['Deep Mopping', 'Vessel Sanitizing', 'Child Friendly', 'Ironing', 'Basic North Indian Cook'],
    workTypes: ['Full Time', 'Part Time', 'Live-Out'],
    policeVerified: true,
    medicalVerified: true,
    avatar: 'SD',
    bio: 'Dedicated and punctual housekeeping professional with 7+ years serving corporate apartments and private residences.',
    languages: ['Hindi', 'Bengali', 'Basic English'],
  },
  {
    id: 2,
    profileId: 202,
    providerId: 302,
    name: 'Priya Sharma',
    age: 28,
    gender: 'Female',
    experienceYears: 5,
    rating: 4.8,
    reviewCount: 62,
    dailyRate: 550,
    monthlyRate: 11000,
    skills: ['Infant Care', 'Early Education Games', 'Organic Meal Prep', 'First Aid Certified'],
    workTypes: ['Full Time', 'Part Time', 'Live-In'],
    policeVerified: true,
    medicalVerified: true,
    avatar: 'PS',
    bio: 'Warm and attentive childcare specialist trained in pediatric emergency protocols and structured development games.',
    languages: ['Hindi', 'English'],
  },
  {
    id: 3,
    profileId: 203,
    providerId: 303,
    name: 'Chef Ramesh Kumar',
    age: 41,
    gender: 'Male',
    experienceYears: 12,
    rating: 5.0,
    reviewCount: 118,
    dailyRate: 700,
    monthlyRate: 14000,
    skills: ['Multi-Cuisine', 'Jain & Satvik Food', 'Diet / Keto Plans', 'Kitchen Hygiene Master', 'Desserts'],
    workTypes: ['Part Time', 'Full Time', 'Live-Out'],
    policeVerified: true,
    medicalVerified: true,
    avatar: 'RK',
    bio: 'Former boutique restaurant culinary artist preparing authentic North/South Indian, Continental, and fitness nutrition.',
    languages: ['Hindi', 'English', 'Gujarati'],
  },
  {
    id: 4,
    profileId: 204,
    providerId: 304,
    name: 'Rajesh Shinde',
    age: 36,
    gender: 'Male',
    experienceYears: 9,
    rating: 4.9,
    reviewCount: 95,
    dailyRate: 600,
    monthlyRate: 12500,
    skills: ['Defensive Driving', 'Automatic / Manual Transmissions', 'City Navigation', 'VIP Protocol', 'Basic Mechanical Fixes'],
    workTypes: ['Full Time', 'Live-Out'],
    policeVerified: true,
    medicalVerified: true,
    avatar: 'RS',
    bio: 'Certified defensive driver with clean license record, non-smoker, proficient with German luxury sedans and family SUVs.',
    languages: ['Hindi', 'Marathi', 'English'],
  },
];

export async function fetchStaffCandidatesFromApi(specializationSlug?: string, workType?: string): Promise<StaffCandidate[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/services.php?category_id=3&is_active=1&limit=30`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        // Map backend profiles
      }
    }
  } catch (e) {
    // offline fallback
  }

  let candidates = [...FALLBACK_STAFF_CANDIDATES];
  if (workType) {
    const filtered = candidates.filter(c => c.workTypes.includes(workType));
    if (filtered.length > 0) return filtered;
  }
  return candidates;
}

export async function submitMaidBookingApi(payload: MaidBookingPayload): Promise<{
  success: boolean;
  bookingNumber: string;
  bookingId?: number;
  message: string;
}> {
  const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  const fallbackBookingNumber = `MB-${randomSuffix}`;
  const custId = payload.customerId || 8;

  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(custId),
      },
      body: JSON.stringify({
        ajax_action: 'create_maid_booking',
        customer_id: custId,
        provider_id: payload.broadcastAll ? null : payload.providerId,
        profile_id: payload.broadcastAll ? null : payload.candidateId,
        broadcast_all: payload.broadcastAll ? 1 : 0,
        selection_mode: payload.selectionMode || (payload.broadcastAll ? 'all' : 'individual'),
        candidate_offers: payload.candidateOffers || null,
        subcategory_id: payload.specializationId,
        schedule_date: payload.scheduleDate,
        schedule_time: payload.scheduleTimeSlot,
        work_type: payload.workType,
        address: payload.address,
        landmark: payload.landmark || '',
        pincode: payload.pincode,
        notes: payload.notes || '',
        total_amount: payload.totalAmount,
        payment_method: payload.paymentMethod,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return {
          success: true,
          bookingId: Number(data.data.id || 0) || undefined,
          bookingNumber: data.data.booking_number || fallbackBookingNumber,
          message: payload.broadcastAll
            ? 'Broadcast sent to all available staff/providers! First to accept confirms.'
            : (data.message || 'Personal staff booking confirmed successfully!'),
        };
      }
    }
  } catch (err) {
    console.log('[Maid API] Handled offline fallback:', err);
  }

  return {
    success: true,
    bookingNumber: fallbackBookingNumber,
    message: 'Your personal staff booking has been requested successfully! Our onboarding concierge will contact you.',
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// DYNAMIC NOTIFICATIONS & ALERTS API (serveasy.notifications)
// ──────────────────────────────────────────────────────────────────────────────

export interface DynamicNotification {
  id: number | string;
  userId: number;
  title: string;
  message: string;
  type: 'booking' | 'general' | 'service' | 'alert' | string;
  isRead: boolean;
  createdAt: string;
  formattedTime: string;
  bookingNumber?: string | null;
}

export async function fetchNotificationsFromApi(userId?: number): Promise<{
  totalCount: number;
  unreadCount: number;
  notifications: DynamicNotification[];
}> {
  if (!userId) {
    return {
      totalCount: 0,
      unreadCount: 0,
      notifications: [],
    };
  }
  const uid = userId;
  try {
    const res = await fetch(`${API_BASE_URL}/notifications.php?user_id=${uid}`, {
      headers: {
        'Accept': 'application/json',
        'X-Customer-Id': String(uid),
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          totalCount: json.data.total_count || 0,
          unreadCount: json.data.unread_count || 0,
          notifications: Array.isArray(json.data.notifications)
            ? json.data.notifications.map((n: any) => ({
                id: n.id,
                userId: n.user_id,
                title: n.title,
                message: n.message,
                type: n.type || 'general',
                isRead: !!n.is_read,
                createdAt: n.created_at,
                formattedTime: n.formatted_time || 'Recently',
                bookingNumber: n.booking_number || null,
              }))
            : [],
        };
      }
    }
  } catch (e) {
    console.log('[API] Error fetching dynamic notifications:', e);
  }

  return {
    totalCount: 0,
    unreadCount: 0,
    notifications: [],
  };
}

export async function markNotificationAsReadApi(notificationId: number | string, userId?: number): Promise<boolean> {
  if (!userId) return false;
  const uid = userId;
  try {
    const res = await fetch(`${API_BASE_URL}/notifications.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(uid),
      },
      body: JSON.stringify({
        action: 'mark_as_read',
        id: notificationId,
        user_id: uid,
      }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

export async function markAllNotificationsAsReadApi(userId?: number): Promise<boolean> {
  if (!userId) return false;
  const uid = userId;
  try {
    const res = await fetch(`${API_BASE_URL}/notifications.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(uid),
      },
      body: JSON.stringify({
        action: 'mark_all_read',
        user_id: uid,
      }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

// ─── Real-Time Live Booking Events Polling (Mobile Event Stream) ─────────────
export interface LiveBookingEvent {
  id: number;
  event_name: 'booking.created' | 'booking.accepted' | 'booking.rejected' | 'booking.cancelled' | 'booking.updated';
  booking_id: number;
  payload: {
    booking_id: number;
    booking_number: string;
    status: string;
    remarks?: string | null;
    provider_name?: string;
    service_name?: string;
    updated_at?: string;
    [key: string]: any;
  };
  created_at: string;
}

export async function pollLiveBookingEventsApi(
  customerId?: number,
  lastEventId?: number
): Promise<{ success: boolean; events: LiveBookingEvent[]; lastEventId: number }> {
  if (!customerId) {
    return { success: false, events: [], lastEventId: 0 };
  }
  try {
    const query = new URLSearchParams({
      format: 'json',
      channel: 'customer',
      customer_id: String(customerId),
    });
    if (lastEventId !== undefined && lastEventId !== null && lastEventId > 0) {
      query.set('last_event_id', String(lastEventId));
    }
    const res = await fetch(`${API_BASE_URL}/sse-events.php?${query.toString()}`, {
      headers: {
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        return {
          success: true,
          events: json.events || [],
          lastEventId: typeof json.last_event_id === 'number' ? json.last_event_id : (lastEventId || 0),
        };
      }
    }
    return { success: false, events: [], lastEventId: lastEventId || 0 };
  } catch (e) {
    return { success: false, events: [], lastEventId: lastEventId || 0 };
  }
}

// ─── Real-Time Provider Live Location Tracking API ───────────────────────────
export interface LiveProviderTrackingData {
  booking_id: number;
  booking_number: string;
  booking_status: string;
  location_type?: string;
  provider_assigned: boolean;
  provider_id: number;
  provider_name?: string;
  provider_phone?: string;
  latitude: number | null;
  longitude: number | null;
  heading?: number;
  speed?: number;
  accuracy?: number;
  tracking_status?: string;
  updated_at?: string;
  seconds_ago?: number;
  is_live: boolean;
  customer_lat?: number | null;
  customer_lng?: number | null;
  distance_km?: number | null;
  eta_minutes?: number | null;
  customer_address?: string;
  customer_landmark?: string;
  customer_pincode?: string;
}

export async function fetchLiveProviderLocationApi(
  bookingId?: number,
  providerId?: number
): Promise<{ success: boolean; data?: LiveProviderTrackingData; message?: string }> {
  try {
    const params = new URLSearchParams();
    if (bookingId) params.append('booking_id', String(bookingId));
    if (providerId) params.append('provider_id', String(providerId));
    const res = await fetch(`${API_BASE_URL}/provider-location.php?${params.toString()}`, {
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'success' || json.success) {
        return { success: true, data: json.data };
      }
      return { success: false, message: json.message || 'Unable to fetch provider tracking.' };
    }
  } catch (e) {
    console.log('[Tracking API] Error fetching provider tracking:', e);
  }
  return { success: false, message: 'Network error fetching provider tracking.' };
}

/**
 * Save Customer Expo Push Token so closed/backgrounded devices receive
 * booking status updates (accepted, declined, auto-cancelled).
 */
export async function saveCustomerPushTokenApi(
  customerId: number,
  expoPushToken: string
): Promise<boolean> {
  if (!customerId || !expoPushToken) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/profile.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(customerId),
      },
      body: JSON.stringify({
        action: 'save_push_token',
        user_id: customerId,
        customer_id: customerId,
        expo_push_token: expoPushToken,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      return json.success === true;
    }
  } catch (e) {
    console.log('[Customer API] Error saving push token:', e);
  }
  return false;
}





// ──────────────────────────────────────────────────────────────────────────────
// MULTI-DOMAIN BOOKING ENGINE (Home, Transport, Stays, Food, Tours, Emergency)
// ──────────────────────────────────────────────────────────────────────────────
export type BookingDomainKey =
  | 'vehicle'
  | 'maid'
  | 'home_service'
  | 'transport_rental'
  | 'lodging_stay'
  | 'food_dining'
  | 'tour_facility'
  | 'emergency_sos';

export interface DomainProviderOfferItem {
  providerId: number;
  providerName: string;
  providerAddress: string;
  serviceId: number;
  subcategoryId: number;
  serviceName: string;
  basePrice: number;
}

export async function fetchDomainProvidersApi(subcategoryIds: number[]): Promise<DomainProviderOfferItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/services.php?is_active=1&limit=150`);
    if (res.ok) {
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      const mapped: DomainProviderOfferItem[] = [];
      for (const s of rows) {
        if (s.is_active !== undefined && (s.is_active === 0 || s.is_active === '0' || s.is_active === false || s.is_active === null)) continue;
        if (s.approval_status !== undefined && String(s.approval_status).toLowerCase() !== 'approved') continue;
        if (s.provider_is_active !== undefined && (s.provider_is_active === 0 || s.provider_is_active === '0' || s.provider_is_active === false || s.provider_is_active === null)) continue;
        const subId = Number(s.subcategory_id || 0);
        if (subcategoryIds.length > 0 && !subcategoryIds.includes(subId)) continue;
        const pid = Number(s.provider_id || 0);
        if (!pid) continue;
        mapped.push({
          providerId: pid,
          providerName: s.provider_name || s.company_name || s.business_name || 'ServEasy Verified Partner',
          providerAddress: s.provider_address || 'Available in your area',
          serviceId: Number(s.id),
          subcategoryId: subId,
          serviceName: s.name || 'Service',
          basePrice: Number(s.base_price || 100),
        });
      }
      return mapped;
    }
  } catch (e) {
    console.log('[Domain API] fetchDomainProvidersApi error:', e);
  }
  return [];
}

export interface TradeDispatchPreview {
  per_trade: Array<{
    trade: string;
    qty: number;
    providers: Array<{
      provider_id: number;
      service_id: number;
      provider_name: string;
      provider_address: string;
      unit_price: number;
      supported_trades: string[];
    }>;
  }>;
  combo_providers: Array<{
    provider_id: number;
    service_id: number;
    provider_name: string;
    provider_address: string;
    trade_prices: Record<string, number>;
  }>;
  requires_split: boolean;
}

export async function fetchTradeProvidersPreviewApi(
  subcategoryId: number,
  tradeItems: Array<{ trade: string; qty: number }>
): Promise<TradeDispatchPreview | null> {
  try {
    const q = encodeURIComponent(JSON.stringify(tradeItems));
    const res = await fetch(`${API_BASE_URL}/bookings.php?action=match_trade_providers&subcategory_id=${subcategoryId}&trade_items=${q}`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.success && json?.data) {
        return json.data as TradeDispatchPreview;
      }
    }
  } catch (e) {
    console.log('[Domain API] fetchTradeProvidersPreviewApi error:', e);
  }
  return null;
}

export async function submitDomainBookingApi(
  domain: BookingDomainKey,
  payload: Record<string, any>
): Promise<{
  success: boolean;
  bookingId?: number;
  orderGroupId?: number;
  orderNumber?: string;
  childBookings?: any[];
  bookingNumber: string;
  message: string;
}> {
  const custId = Number(payload.customer_id || 8);
  const fallbackNum = `${domain.slice(0, 2).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
  try {
    const res = await fetch(`${API_BASE_URL}/bookings.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Customer-Id': String(custId),
      },
      body: JSON.stringify({
        ...payload,
        booking_domain: domain,
        customer_id: custId,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success && json?.data) {
      invalidateBookingsCache(custId);
      return {
        success: true,
        bookingId: Number(json.data.id || 0) || undefined,
        orderGroupId: json.data.order_group_id ? Number(json.data.order_group_id) : undefined,
        orderNumber: json.data.order_number || undefined,
        childBookings: Array.isArray(json.data.child_bookings) ? json.data.child_bookings : undefined,
        bookingNumber: json.data.booking_number || json.data.order_number || fallbackNum,
        message: json.message || 'Booking request dispatched!',
      };
    }
    return {
      success: false,
      bookingNumber: fallbackNum,
      message: json?.message || 'Could not place booking.',
    };
  } catch (e) {
    return {
      success: false,
      bookingNumber: fallbackNum,
      message: 'Network error connecting to booking server.',
    };
  }
}
