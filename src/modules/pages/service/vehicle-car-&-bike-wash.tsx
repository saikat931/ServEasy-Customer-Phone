import React, { useState, useEffect, useRef, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Vehicle Details Cache (per-user AsyncStorage) ──────────────────────────
const VEHICLE_CACHE_KEY = (userId?: number) =>
  userId ? `@serveasy_vehicle_${userId}` : `@serveasy_vehicle_guest`;

async function getStoredVehicle(userId?: number): Promise<{ brand: string; model: string; regNo: string; color: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(VEHICLE_CACHE_KEY(userId));
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return null;
}

async function saveStoredVehicle(userId: number | undefined, data: { brand: string; model: string; regNo: string; color: string }) {
  try {
    await AsyncStorage.setItem(VEHICLE_CACHE_KEY(userId), JSON.stringify(data));
  } catch (_) {}
}
// ────────────────────────────────────────────────────────────────────────────
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Linking,
  Image,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyboardView } from '../../../components/KeyboardView';
import { ServiceWizardSkeleton } from '../../../components/SkeletonLoader';
import {
  AutomotiveServiceMode,
  PartSourceMode,
  VehicleWashProvider,
  VehicleWashPackage,
  VehicleWashAddon,
  SavedAddress,
  VehicleWashBookingPayload,
  fetchVehicleWashProvidersFromApi,
  getVehicleWashPackages,
  getPlansForProvider,
  doesAutomotiveServiceMatchLocation,
  doesAutomotiveServiceMatchVehicleType,
  getAddonsForProvider,
  saveUserAddressApi,
  fetchSavedAddressesFromApi,
  uploadVehicleBookingImageApi,
  submitVehicleWashBookingApi,
  checkBookingStatusApi,
  cancelBookingApi,
  setBookingAwaitingExpiryApi,
  reapplyBookingApi,
  updateBookingPaymentApi,
  fetchFullUserProfileApi,
  fetchPlatformFeeSettingApi,
  PlatformFeeSetting,
  fetchProviderAvailabilityApi,
  ProviderAvailabilityData,
  updateUserProfileApi,
} from '../../../services/api';
import { reverseGeocodeCoords as reverseGeocodeDoorstepCoords, acquireDeviceLocation, getGoogleMapTileUrl } from '../../../services/locationHelper';

interface VehicleCarBikeWashProps {
  theme: 'dark' | 'light';
  activeTheme: any;
  onBack: () => void;
  onBookingComplete?: (bookingNumber: string) => void;
  initialVehicleType?: string;
  serviceMode?: AutomotiveServiceMode;
  currentUser?: {
    id?: number;
    name?: string;
    identity?: string;
    phone?: string;
    email?: string;
    isLoggedIn: boolean;
  };
  onRequireLogin?: () => void;
}

const REPAIR_ISSUE_OPTIONS = [
  "Engine Won't Start",
  'Brake / Clutch Issue',
  'Battery / Electrical',
  'Puncture / Tyre Fix',
  'AC / Cooling Issue',
  'Noise / Vibration',
  'General Repair',
];

const SERVICING_FOCUS_OPTIONS = [
  'Periodic Oil & Filter Change',
  'Full Tune-Up & Inspection',
  'Brake & Clutch Servicing',
  'AC & Coolant Check',
  'Battery & Spark Plug Care',
  'Pre-Trip Safety Check',
];

const PARTS_CATEGORY_OPTIONS = [
  'Brake Pads / Disc',
  'Battery Replacement',
  'Tyre / Wheel',
  'Clutch / Chain Kit',
  'Headlight / Electrical',
  'Air / Oil Filter & Belts',
  'Mirror / Body Panel',
  'Other Spare Part',
];

const AUTOMOTIVE_MODE_CONFIG: Record<AutomotiveServiceMode, {
  subIdDefault: number;
  serviceTypeDefault: string;
  headerBikeTitle: string;
  headerDefaultTitle: string;
  doorstepTitle: string;
  doorstepDesc: string;
  centerTitle: string;
  centerDesc: string;
  providerStepDesc: string;
  emptyProviderDesc: (v: string) => string;
  planTypeWord: string;
  step6Title: string;
  step6Desc: string;
  step7Title: string;
  step7Desc: string;
  payDesc: string;
  confirmDesc: string;
}> = {
  wash: {
    subIdDefault: 1,
    serviceTypeDefault: 'car_wash',
    headerBikeTitle: 'Bike Wash',
    headerDefaultTitle: 'Car Wash',
    doorstepTitle: 'Doorstep Service',
    doorstepDesc: 'Our fully equipped mobile detailing van visits you.',
    centerTitle: 'Visit Center',
    centerDesc: 'Drive in to our state-of-the-art washing station.',
    providerStepDesc: 'Choose from verified certified auto detailing centers in your vicinity.',
    emptyProviderDesc: (v) => `All verified service providers for ${v} wash are currently offline or off-duty. Please check back shortly when providers go online.`,
    planTypeWord: 'wash',
    step6Title: 'Enter Vehicle Specifications',
    step6Desc: 'Provide details and an optional vehicle photo so our detailer brings matching tools.',
    step7Title: 'Add Premium Extras',
    step7Desc: 'Select protective treatments to pamper your vehicle.',
    payDesc: 'Inspect your clean vehicle first. Pay Cash/UPI directly to the provider OR tap PAY ONLINE in My Bookings once the service is completed.',
    confirmDesc: 'Your vehicle wash reservation has been registered.',
  },
  repair: {
    subIdDefault: 3,
    serviceTypeDefault: 'vehicle_repair',
    headerBikeTitle: 'Bike Repair',
    headerDefaultTitle: 'Vehicle Repair',
    doorstepTitle: 'Doorstep Mechanic',
    doorstepDesc: 'A verified mobile mechanic visits your location with repair tools.',
    centerTitle: 'Visit Workshop / Shop',
    centerDesc: 'Bring your vehicle to a certified partner repair garage.',
    providerStepDesc: 'Choose from verified repair mechanics and garages in your vicinity.',
    emptyProviderDesc: (v) => `All verified mechanics for ${v} repair are currently offline or unavailable. Please check back shortly when a mechanic goes online.`,
    planTypeWord: 'repair',
    step6Title: 'Vehicle & Problem Details',
    step6Desc: 'Tell our mechanic about your vehicle, problem, and optional photo so they bring the right tools.',
    step7Title: 'Consumables & Repair Add-ons',
    step7Desc: 'Select optional consumables or diagnostic add-ons if offered by the mechanic.',
    payDesc: 'Inspect your repaired vehicle first. Pay Cash/UPI directly to the mechanic OR tap PAY ONLINE in My Bookings once the repair is completed.',
    confirmDesc: 'Your vehicle repair reservation has been registered.',
  },
  servicing: {
    subIdDefault: 6,
    serviceTypeDefault: 'vehicle_servicing',
    headerBikeTitle: 'Bike Servicing',
    headerDefaultTitle: 'Vehicle Servicing',
    doorstepTitle: 'Doorstep Servicing',
    doorstepDesc: 'Certified technician performs periodic maintenance right at your doorstep.',
    centerTitle: 'At Service Center',
    centerDesc: 'Drop in at a partner workshop bay for full lift & hydraulic servicing.',
    providerStepDesc: 'Choose from verified periodic servicing experts in your area.',
    emptyProviderDesc: (v) => `All verified servicing specialists for ${v} are currently offline. Please check back shortly.`,
    planTypeWord: 'servicing',
    step6Title: 'Vehicle & Servicing Details',
    step6Desc: 'Share your vehicle details, servicing focus, and optional odometer/vehicle photo.',
    step7Title: 'Fluids, Filters & Add-ons',
    step7Desc: 'Select optional engine oils, filters, or servicing add-ons offered by the provider.',
    payDesc: 'Inspect your serviced vehicle first. Pay Cash/UPI directly to the technician OR tap PAY ONLINE in My Bookings after completion.',
    confirmDesc: 'Your periodic vehicle servicing booking has been registered.',
  },
  parts: {
    subIdDefault: 7,
    serviceTypeDefault: 'vehicle_parts',
    headerBikeTitle: 'Bike Parts & Fitment',
    headerDefaultTitle: 'Vehicle Parts & Fitment',
    doorstepTitle: 'Doorstep Replacement',
    doorstepDesc: 'Technician replaces the part at your home, office, or parking spot.',
    centerTitle: 'At Shop / Workshop',
    centerDesc: 'Visit the provider shop/garage for hydraulic lift & precision part replacement.',
    providerStepDesc: 'Choose from verified spare parts & replacement specialists near you.',
    emptyProviderDesc: (v) => `All verified parts replacement specialists for ${v} are currently offline. Please check back shortly.`,
    planTypeWord: 'parts replacement',
    step6Title: 'Vehicle & Part Photo Details',
    step6Desc: 'Select the part category and optionally upload a photo of your vehicle or damaged part.',
    step7Title: 'Hardware & Fitment Add-ons',
    step7Desc: 'Select optional bolts, fluids, or alignment checks if offered by the shop.',
    payDesc: 'Verify the replaced part and fitment first. Pay Cash/UPI to the provider OR tap PAY ONLINE in My Bookings once completed.',
    confirmDesc: 'Your vehicle part replacement request has been registered.',
  },
};

type VehicleType = 'Bike' | 'Scooter' | 'Car' | 'SUV' | 'Luxury';

export const normalizeVehicleType = (raw?: string): VehicleType => {
  if (!raw) return 'Car';
  const lower = raw.trim().toLowerCase();
  if (lower.includes('bike') || lower.includes('motorcycle')) return 'Bike';
  if (lower.includes('scooter') || lower.includes('scooty') || lower.includes('moped')) return 'Scooter';
  if (lower.includes('luxury') || lower.includes('sports')) return 'Luxury';
  if (lower.includes('suv') || lower.includes('muv')) return 'SUV';
  if (lower.includes('car') || lower.includes('sedan') || lower.includes('hatchback')) return 'Car';
  return 'Car';
};

export const VehicleCarBikeWash: React.FC<VehicleCarBikeWashProps> = ({
  theme,
  activeTheme,
  onBack,
  onBookingComplete,
  initialVehicleType,
  serviceMode = 'wash',
  currentUser,
  onRequireLogin,
}) => {
  const isRepair = serviceMode === 'repair';
  const isServicing = serviceMode === 'servicing';
  const isParts = serviceMode === 'parts';
  const needsFaultOrPartSection = isRepair || isServicing || isParts;
  const modeCfg = AUTOMOTIVE_MODE_CONFIG[serviceMode] || AUTOMOTIVE_MODE_CONFIG.wash;
  // Stepper state: 1 to 12
  const [isFirstLoad, setIsFirstLoad] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsFirstLoad(false), 450);
    return () => clearTimeout(timer);
  }, []);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 12;

  // Step 1: Vehicle Type (Normalized from parent input e.g. 'Bike Wash' -> 'Bike')
  const [vehicleType, setVehicleType] = useState<VehicleType>(() =>
    normalizeVehicleType(initialVehicleType)
  );

  // Step 2: Location
  const [locationOption, setLocationOption] = useState<'doorstep' | 'center'>('doorstep');
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [addressLabel, setAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [customAddress, setCustomAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('700001');
  const [showNewAddressInput, setShowNewAddressInput] = useState(false);
  const [showPinMap, setShowPinMap] = useState(false);
  const [mapLatitude, setMapLatitude] = useState(22.6231);
  const [mapLongitude, setMapLongitude] = useState(88.4348);
  const [mapZoom, setMapZoom] = useState(16);
  const [mapLayer, setMapLayer] = useState<'roadmap' | 'satellite'>('roadmap');
  const [showMapPopup, setShowMapPopup] = useState(true);
  const [isLocating, setIsLocating] = useState(false);

  // Step 3: Provider (default: broadcast to all available doorstep providers)
  const [providers, setProviders] = useState<VehicleWashProvider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [providerSelectionMode, setProviderSelectionMode] = useState<'all' | 'individual'>('all');
  const [selectedProvider, setSelectedProvider] = useState<VehicleWashProvider | null>(null);
  const [acceptedWinnerName, setAcceptedWinnerName] = useState<string | null>(null);
  const [acceptedFinalAmount, setAcceptedFinalAmount] = useState<number | null>(null);

  // Step 4: Plan / Package
  const [packages, setPackages] = useState<VehicleWashPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<VehicleWashPackage | null>(null);

  // Step 5: Schedule
  const todayStr = new Date().toISOString().slice(0, 10);
  const [scheduleDate, setScheduleDate] = useState<string>(todayStr);
  const timeSlots = [
    '09:00 AM – 10:00 AM',
    '10:00 AM – 11:00 AM',
    '11:00 AM – 12:00 PM',
    '01:00 PM – 02:00 PM',
    '02:00 PM – 03:00 PM',
    '03:00 PM – 04:00 PM',
    '05:00 PM – 06:00 PM',
  ];
  const [selectedSlot, setSelectedSlot] = useState<string>('10:00 AM – 11:00 AM');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [isSingleProvider, setIsSingleProvider] = useState<boolean>(true);

  // Hook provider availability for single person service provider slot blocking
  useEffect(() => {
    if (providerSelectionMode === 'all' && locationOption === 'doorstep') {
      setIsSingleProvider(false);
      setBookedSlots([]);
      return;
    }
    const provId = selectedProvider?.id;
    if (provId && scheduleDate) {
      fetchProviderAvailabilityApi(provId, scheduleDate)
        .then(avail => {
          setIsSingleProvider(avail.isSingleProvider);
          setBookedSlots(avail.bookedSlots);
          if (avail.isSingleProvider && avail.bookedSlots.includes(selectedSlot)) {
            const nextAvail = timeSlots.find(s => !avail.bookedSlots.includes(s));
            if (nextAvail) {
              setSelectedSlot(nextAvail);
            } else {
              setSelectedSlot('');
            }
          }
        })
        .catch(() => {});
    }
  }, [selectedProvider?.id, scheduleDate, providerSelectionMode, locationOption]);

  // Step 6: Vehicle Specs — start blank; cache loaded in useEffect
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleRegNo, setVehicleRegNo] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  // Mode-specific structured issue / servicing / parts details
  const [partSource, setPartSource] = useState<PartSourceMode>('provider_supply');
  const [partName, setPartName] = useState<string>('');
  const [issueCategory, setIssueCategory] = useState<string>(() =>
    serviceMode === 'servicing'
      ? 'Periodic Oil & Filter Change'
      : serviceMode === 'parts'
        ? 'Brake Pads / Disc'
        : 'General Repair'
  );
  const [isBreakdown, setIsBreakdown] = useState<boolean>(false);
  const [repairNotes, setRepairNotes] = useState<string>('');
  // Vehicle / part image upload (stored in uploads/bookings/vehicles/ on ServEasy Media Server)
  const [vehicleImageUri, setVehicleImageUri] = useState<string | null>(null);
  const [vehicleImageBase64, setVehicleImageBase64] = useState<string | null>(null);
  const [vehicleImageUrl, setVehicleImageUrl] = useState<string | null>(null);
  const [uploadingVehicleImage, setUploadingVehicleImage] = useState<boolean>(false);
  // Track whether the phone was pre-filled from profile (so we only save when user typed it fresh)
  const [phoneWasFromProfile, setPhoneWasFromProfile] = useState(false);

  // Step 7: Addons (Dynamically loaded from database for selected provider & service)
  const [availableAddons, setAvailableAddons] = useState<VehicleWashAddon[]>([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  // Step 8: Customer Info (Pre-filled from logged-in account if authenticated and has phone)
  const [customerName, setCustomerName] = useState(
    currentUser?.name && currentUser.name !== 'Guest User' ? currentUser.name : 'Verified Customer'
  );
  // Only prefill if account has a real phone number (do NOT put email into phone field)
  const initialPhone = (() => {
    if (currentUser?.phone && !currentUser.phone.includes('@')) return currentUser.phone;
    if (currentUser?.identity && !currentUser.identity.includes('@')) return currentUser.identity;
    return '';
  })();
  const [customerPhone, setCustomerPhone] = useState(initialPhone);
  const [customerAltPhone, setCustomerAltPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(
    currentUser?.email || (currentUser?.identity?.includes('@') ? currentUser.identity : 'customer@serveasy.com')
  );

  // Step 10: Radar acceptance animation (30s live confirmation window)
  const LIVE_RADAR_TIMEOUT_SEC = 30;
  const radarSpinAnim = useRef(new Animated.Value(0)).current;
  const radarPulseAnim = useRef(new Animated.Value(1)).current;
  const [radarStatus, setRadarStatus] = useState<'searching' | 'timeout' | 'accepted' | 'rejected' | 'cancelled'>('searching');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [radarRetryCount, setRadarRetryCount] = useState(0);
  const [bookingDbId, setBookingDbId] = useState<number | null>(null);
  const [isSwitchingProvider, setIsSwitchingProvider] = useState(false);
  const [actionBusy, setActionBusy] = useState<'cancel' | 'reapply' | 'switch' | 'awaiting' | null>(null);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [awaitingModalVisible, setAwaitingModalVisible] = useState(false);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    variant: 'awaiting' | 'cancelled' | 'error';
    title: string;
    message: string;
    badgeText?: string;
    redirectingHome?: boolean;
  }>({ visible: false, variant: 'awaiting', title: '', message: '' });
  const autoHomeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [awaitingPresetMinutes, setAwaitingPresetMinutes] = useState<number>(30);
  const [customHoursInput, setCustomHoursInput] = useState<string>('0');
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('45');

  // Step 11: Payment (Strictly Pay After Service Completion)
  const [paymentMethod, setPaymentMethod] = useState<'COD'>('COD');

  // Step 12: Final Confirmation
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState<string>('');

  // Platform Convenience Fee setting from serveasy-admin
  const [platformFeeSetting, setPlatformFeeSetting] = useState<PlatformFeeSetting>({
    amount: 9,
    type: 'percentage',
    is_active: true,
    service_scope: 'all',
    applicable_services: [],
    currency_symbol: '₹',
    currency_code: 'INR',
  });

  // Initial load - Fetch real user addresses, active providers, dynamic addons, user profile, and fee settings
  useEffect(() => {
    async function loadData() {
      fetchPlatformFeeSettingApi().then(fee => setPlatformFeeSetting(fee)).catch(() => {});

      if (currentUser?.isLoggedIn && currentUser?.id) {
        const [addr, userProf] = await Promise.all([
          fetchSavedAddressesFromApi(currentUser.id),
          fetchFullUserProfileApi(currentUser.id).catch(() => null),
        ]);
        // Deduplicate saved addresses to guarantee single-selection and prevent ghost duplicates
        const uniqueAddresses: SavedAddress[] = [];
        const seenKeys = new Set<string>();
        for (const a of addr) {
          const key = `${a.id || ''}-${(a.address || '').trim().toLowerCase()}-${(a.pincode || '').trim()}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            uniqueAddresses.push(a);
          }
        }
        setSavedAddresses(uniqueAddresses);
        if (uniqueAddresses.length > 0) {
          setSelectedAddressId(uniqueAddresses[0].id);
          setCustomAddress(uniqueAddresses[0].address);
          setLandmark(uniqueAddresses[0].landmark || '');
          setPincode(uniqueAddresses[0].pincode || '');
          if (uniqueAddresses[0].latitude && !isNaN(Number(uniqueAddresses[0].latitude))) {
            setMapLatitude(Number(uniqueAddresses[0].latitude));
          }
          if (uniqueAddresses[0].longitude && !isNaN(Number(uniqueAddresses[0].longitude))) {
            setMapLongitude(Number(uniqueAddresses[0].longitude));
          }
        } else {
          setSelectedAddressId(null);
        }
        if (userProf?.user?.phone && !userProf.user.phone.includes('@')) {
          setCustomerPhone(userProf.user.phone.trim());
          setPhoneWasFromProfile(true); // phone came from DB, no need to re-save
        }
        if (userProf?.user?.fullName && userProf.user.fullName !== 'Guest User') {
          setCustomerName(userProf.user.fullName.trim());
        }
        // Load cached vehicle details for this user (blank for new users)
        const cachedVehicle = await getStoredVehicle(currentUser?.id);
        if (cachedVehicle) {
          if (cachedVehicle.brand)  setVehicleBrand(cachedVehicle.brand);
          if (cachedVehicle.model)  setVehicleModel(cachedVehicle.model);
          if (cachedVehicle.regNo)  setVehicleRegNo(cachedVehicle.regNo);
          if (cachedVehicle.color)  setVehicleColor(cachedVehicle.color);
        }
      } else {
        setSavedAddresses([]);
        // Even guest users can have cached vehicle data (guest key)
        const cachedVehicle = await getStoredVehicle(undefined);
        if (cachedVehicle) {
          if (cachedVehicle.brand)  setVehicleBrand(cachedVehicle.brand);
          if (cachedVehicle.model)  setVehicleModel(cachedVehicle.model);
          if (cachedVehicle.regNo)  setVehicleRegNo(cachedVehicle.regNo);
          if (cachedVehicle.color)  setVehicleColor(cachedVehicle.color);
        }
      }

      const provs = await fetchVehicleWashProvidersFromApi(true);
      setProviders(provs);
      setLoadingProviders(false);
    }
    loadData();
  }, [currentUser?.id, currentUser?.isLoggedIn]);

  // Whenever user arrives at Step 3 (Provider selection), re-verify live online/offline provider status
  useEffect(() => {
    if (currentStep === 3) {
      setLoadingProviders(true);
      fetchVehicleWashProvidersFromApi(true).then(provs => {
        setProviders(provs);
        setLoadingProviders(false);
      }).catch(() => setLoadingProviders(false));
    }
  }, [currentStep]);

  // Keep vehicleType synchronized if initialVehicleType changes from parent
  useEffect(() => {
    if (initialVehicleType) {
      setVehicleType(normalizeVehicleType(initialVehicleType));
    }
  }, [initialVehicleType]);

  // Adjust default model when vehicleType changes ONLY if vehicle fields are still blank
  // (i.e. user hasn't manually entered anything and no cache was loaded)
  useEffect(() => {
    if (vehicleBrand || vehicleModel || vehicleRegNo) {
      // User already has data (from cache or manual input) — don't overwrite
      return;
    }
    // All fields blank → no auto-suggestion needed; leave blank for user to fill
  }, [vehicleType]);

  // Keep customer fields synchronized with currentUser profile changes
  useEffect(() => {
    if (currentUser?.isLoggedIn) {
      if (currentUser.name && currentUser.name !== 'Guest User') {
        setCustomerName(currentUser.name);
      }
      if (currentUser.phone && !currentUser.phone.includes('@')) {
        setCustomerPhone(currentUser.phone);
      } else if (currentUser.identity && !currentUser.identity.includes('@')) {
        setCustomerPhone(currentUser.identity);
      }
      if (currentUser.email) {
        setCustomerEmail(currentUser.email);
      }
    }
  }, [currentUser]);

  // Filter providers that strictly offer services for the selected automotive mode & vehicle type
  const activeProviders = useMemo(() => {
    const isBike = vehicleType === 'Bike' || vehicleType === 'Scooter';
    return providers.filter(prov => {
      // Strictly exclude offline providers during live service booking
      if (prov.available === false) return false;
      if (!prov.services || prov.services.length === 0) return serviceMode === 'wash';
      return prov.services.some((srv: any) => {
        if (srv.is_active !== undefined && srv.is_active !== null && String(srv.is_active) !== '1' && srv.is_active !== true) {
          return false;
        }
        const subId = parseInt(srv.subcategory_id || '0');
        const nameLower = (srv.name || '').toLowerCase();
        const slugLower = (srv.slug || '').toLowerCase();
        if (!doesAutomotiveServiceMatchLocation(srv, locationOption)) {
          return false;
        }
        if (!doesAutomotiveServiceMatchVehicleType(srv, vehicleType)) {
          return false;
        }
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
    });
  }, [providers, vehicleType, serviceMode, locationOption]);

  // Force individual provider for At-Shop / Service Center visits; default back to 'all' for Doorstep
  useEffect(() => {
    if (locationOption === 'center') {
      setProviderSelectionMode('individual');
    } else {
      setProviderSelectionMode('all');
    }
  }, [locationOption]);

  const isBroadcastMode = locationOption === 'doorstep' && providerSelectionMode === 'all';

  // Pooled plans & price ranges across all active providers when broadcast mode is selected
  const pooledPlanRanges = useMemo(() => {
    const rangeMap = new Map<string, { min: number; max: number }>();
    if (!isBroadcastMode || activeProviders.length === 0) {
      return rangeMap;
    }
    for (const prov of activeProviders) {
      const provPkgs = getPlansForProvider(prov, vehicleType, serviceMode, partSource, locationOption);
      for (const pkg of provPkgs) {
        const key = (pkg.name || '').trim().toLowerCase();
        if (!key) continue;
        const cur = rangeMap.get(key);
        if (!cur) {
          rangeMap.set(key, { min: pkg.price, max: pkg.price });
        } else {
          rangeMap.set(key, { min: Math.min(cur.min, pkg.price), max: Math.max(cur.max, pkg.price) });
        }
      }
    }
    return rangeMap;
  }, [isBroadcastMode, activeProviders, vehicleType, serviceMode, partSource, locationOption]);

  // Keep selectedProvider aligned with active providers for current vehicle type
  useEffect(() => {
    if (activeProviders.length > 0) {
      if (!selectedProvider || !activeProviders.some(p => p.id === selectedProvider.id)) {
        const preferred = activeProviders[0];
        setSelectedProvider(preferred);
      }
    } else {
      setSelectedProvider(null);
    }
  }, [activeProviders, vehicleType]);

  // Update packages & dynamic addons when vehicleType, serviceMode, partSource, locationOption, mode, or selectedProvider changes
  useEffect(() => {
    if (isBroadcastMode && activeProviders.length > 0) {
      const seenPlans = new Map<string, VehicleWashPackage>();
      const addonMap = new Map<string, VehicleWashAddon>();
      for (const prov of activeProviders) {
        const provPkgs = getPlansForProvider(prov, vehicleType, serviceMode, partSource, locationOption);
        for (const p of provPkgs) {
          const key = (p.name || '').trim().toLowerCase();
          if (key && !seenPlans.has(key)) {
            seenPlans.set(key, p);
          }
          const dbAddons = getAddonsForProvider(prov, p.serviceId || prov.serviceId);
          for (const a of dbAddons) {
            const aKey = (a.name || '').trim().toLowerCase();
            if (aKey && !addonMap.has(aKey)) {
              addonMap.set(aKey, a);
            }
          }
        }
      }
      const pkgs = Array.from(seenPlans.values());
      setPackages(pkgs);
      if (pkgs.length > 0) {
        const match = pkgs.find(p => p.name.trim().toLowerCase() === (selectedPackage?.name || '').trim().toLowerCase()) || pkgs[0];
        setSelectedPackage(match);
      } else {
        setSelectedPackage(null);
      }
      const pooledAddons = Array.from(addonMap.values());
      setAvailableAddons(pooledAddons);
      setSelectedAddonIds(prev => prev.filter(id => pooledAddons.some(a => a.id === id)));
      return;
    }

    if (selectedProvider) {
      const pkgs = getPlansForProvider(selectedProvider, vehicleType, serviceMode, partSource, locationOption);
      setPackages(pkgs);
      let activePkg: VehicleWashPackage | null = null;
      if (pkgs.length > 0) {
        const match = pkgs.find(p => p.id === selectedPackage?.id);
        activePkg = match || pkgs[0];
        setSelectedPackage(activePkg);
      } else {
        setSelectedPackage(null);
      }
      const targetSrvId = activePkg?.serviceId || selectedProvider.serviceId;
      const dbAddons = getAddonsForProvider(selectedProvider, targetSrvId);
      setAvailableAddons(dbAddons);
      setSelectedAddonIds(prev => prev.filter(id => dbAddons.some(a => a.id === id)));
    } else {
      setPackages([]);
      setSelectedPackage(null);
      setAvailableAddons([]);
      setSelectedAddonIds([]);
    }
  }, [selectedProvider, activeProviders, isBroadcastMode, vehicleType, serviceMode, partSource, locationOption]);

  // Radar animation & 30s live confirmation controller for Step 10
  useEffect(() => {
    if (currentStep === 10) {
      setRadarStatus('searching');
      setElapsedSeconds(0);
      radarSpinAnim.setValue(0);
      radarPulseAnim.setValue(1);

      const spin = Animated.loop(
        Animated.timing(radarSpinAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      );
      spin.start();

      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(radarPulseAnim, {
            toValue: 1.4,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(radarPulseAnim, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();

      // 30-second live window counter: stops live radar after 30s and activates timeout actions
      const timerInterval = setInterval(() => {
        setElapsedSeconds(prev => {
          const next = prev + 1;
          if (next >= LIVE_RADAR_TIMEOUT_SEC) {
            spin.stop();
            pulse.stop();
            radarPulseAnim.setValue(1);
            clearInterval(timerInterval);
            setRadarStatus(cur => (cur === 'searching' ? 'timeout' : cur));
            return LIVE_RADAR_TIMEOUT_SEC;
          }
          return next;
        });
      }, 1000);

      // Real-time status polling: stays active through timeout too so a late accept still works
      let pollInterval: any = null;
      if (bookingDbId) {
        pollInterval = setInterval(async () => {
          try {
            const statusRes = await checkBookingStatusApi(bookingDbId, currentUser?.id || 8);
            if (statusRes.success) {
              const st = (statusRes.status || '').toLowerCase();
              if (st === 'accepted' || st === 'confirmed' || st === 'in_progress' || st === 'completed') {
                if (statusRes.providerName) setAcceptedWinnerName(statusRes.providerName);
                if (statusRes.totalAmount !== undefined && !Number.isNaN(statusRes.totalAmount)) {
                  setAcceptedFinalAmount(statusRes.totalAmount);
                }
                setRadarStatus('accepted');
                spin.stop();
                pulse.stop();
                clearInterval(timerInterval);
                clearInterval(pollInterval);
              } else if (st === 'rejected') {
                setRadarStatus('rejected');
                spin.stop();
                pulse.stop();
                clearInterval(timerInterval);
                clearInterval(pollInterval);
              } else if (st === 'cancelled') {
                setRadarStatus('cancelled');
                spin.stop();
                pulse.stop();
                clearInterval(timerInterval);
                clearInterval(pollInterval);
              }
            }
          } catch (e) {
            console.log('[Radar Poll] Error checking status:', e);
          }
        }, 1200);
      }

      return () => {
        spin.stop();
        pulse.stop();
        clearInterval(timerInterval);
        if (pollInterval) clearInterval(pollInterval);
      };
    }
  }, [currentStep, bookingDbId, radarRetryCount]);

  // Helper: compute chosen awaiting countdown in minutes
  const computeAwaitingMinutes = (): number => {
    if (awaitingPresetMinutes > 0) return awaitingPresetMinutes;
    const hrs = Math.max(0, parseInt(customHoursInput || '0', 10) || 0);
    const mins = Math.max(0, parseInt(customMinutesInput || '0', 10) || 0);
    return hrs * 60 + mins;
  };

  // Helper: parse slot end time (e.g. "01:00 PM – 02:00 PM" on scheduleDate) for skip-countdown preview
  const getScheduledDeadlinePreview = (): { isFuture: boolean; label: string } => {
    try {
      const slotEndRaw = (selectedSlot.split('–')[1] || selectedSlot.split('-')[1] || selectedSlot.split('–')[0] || '11:00 AM').trim();
      const m = slotEndRaw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      const dParts = scheduleDate.split('-').map(n => parseInt(n, 10));
      if (m && dParts.length === 3 && !dParts.some(Number.isNaN)) {
        let hour = parseInt(m[1], 10);
        const minute = parseInt(m[2], 10);
        const meridiem = m[3].toUpperCase();
        if (meridiem === 'PM' && hour < 12) hour += 12;
        if (meridiem === 'AM' && hour === 12) hour = 0;
        const target = new Date(dParts[0], dParts[1] - 1, dParts[2], hour, minute, 0, 0);
        const isFuture = target.getTime() > Date.now();
        const dateLabel = target.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        return { isFuture, label: `${dateLabel}, ${slotEndRaw}` };
      }
    } catch (_) {}
    return { isFuture: true, label: `${scheduleDate} (${selectedSlot})` };
  };

  useEffect(() => {
    return () => {
      if (autoHomeTimerRef.current) clearTimeout(autoHomeTimerRef.current);
    };
  }, []);

  const goHomeWithCleanWizard = () => {
    if (autoHomeTimerRef.current) {
      clearTimeout(autoHomeTimerRef.current);
      autoHomeTimerRef.current = null;
    }
    setResultModal(prev => ({ ...prev, visible: false }));
    setAwaitingModalVisible(false);
    setCancelModalVisible(false);
    setBookingDbId(null);
    setConfirmedBookingId('');
    setIsSwitchingProvider(false);
    setCurrentStep(1);
    onBack();
  };

  const handleCancelLiveBooking = () => {
    if (!bookingDbId || actionBusy) return;
    setCancelModalVisible(true);
  };

  const confirmCancelLiveBooking = async () => {
    if (!bookingDbId || actionBusy) return;
    setActionBusy('cancel');
    const ok = await cancelBookingApi(
      bookingDbId,
      currentUser?.id || 8,
      'Cancelled by customer during confirmation'
    );
    setActionBusy(null);
    if (ok) {
      setCancelModalVisible(false);
      setRadarStatus('cancelled');
      setBookingDbId(null);
      setConfirmedBookingId('');
      setIsSwitchingProvider(true);
      setCurrentStep(3);
    } else {
      setCancelModalVisible(false);
      setResultModal({
        visible: true,
        variant: 'error',
        title: 'Cancel Failed',
        message: 'Could not cancel booking right now. Please try again.',
      });
    }
  };

  const handleReapplyLiveBooking = async () => {
    if (!bookingDbId || actionBusy) return;
    setActionBusy('reapply');
    const res = await reapplyBookingApi(bookingDbId, currentUser?.id || 8);
    setActionBusy(null);
    if (res.success) {
      setRadarRetryCount(c => c + 1);
    } else {
      setResultModal({
        visible: true,
        variant: 'error',
        title: 'Cannot Retry Request',
        message: res.message || 'Please check the booking status or switch provider.',
      });
    }
  };

  const handleSwitchProviderFromRadar = async () => {
    if (actionBusy) return;
    if (bookingDbId && radarStatus !== 'rejected' && radarStatus !== 'cancelled') {
      setActionBusy('switch');
      await cancelBookingApi(
        bookingDbId,
        currentUser?.id || 8,
        'Customer switched to another provider'
      );
      setActionBusy(null);
    }
    setBookingDbId(null);
    setConfirmedBookingId('');
    setIsSwitchingProvider(true);
    setCurrentStep(3);
  };

  const handleConfirmAwaitingTimer = async (mode: 'countdown' | 'scheduled') => {
    if (!bookingDbId || actionBusy) return;
    const custId = currentUser?.id || 8;
    let countdownMinutes: number | undefined;
    if (mode === 'countdown') {
      countdownMinutes = computeAwaitingMinutes();
      if (countdownMinutes < 1 || countdownMinutes > 10080) {
        setResultModal({
          visible: true,
          variant: 'error',
          title: 'Invalid Timer',
          message: 'Please enter a valid countdown between 1 minute and 7 days.',
        });
        return;
      }
    }

    setActionBusy('awaiting');
    const res = await setBookingAwaitingExpiryApi(bookingDbId, custId, {
      mode,
      countdownMinutes,
      scheduleSlot: selectedSlot,
    });
    setActionBusy(null);

    if (!res.success) {
      setResultModal({
        visible: true,
        variant: 'error',
        title: 'Could Not Set Awaiting Mode',
        message: res.message || 'Please check your timer or booking slot.',
      });
      return;
    }

    setAwaitingModalVisible(false);
    const targetLabel = isBroadcastMode
      ? `all ${activeProviders.length} available providers`
      : (selectedProvider?.businessName || 'the provider');
    const deadlineMsg = res.expiresAt
      ? `Remains active for ${targetLabel}. Auto-cancels on ${res.expiresAt} if not accepted.`
      : `Remains active offline for ${targetLabel}.`;
    setResultModal({
      visible: true,
      variant: 'awaiting',
      title: 'Request Sent & Active',
      message: deadlineMsg,
      badgeText: confirmedBookingId || undefined,
      redirectingHome: true,
    });
    if (autoHomeTimerRef.current) clearTimeout(autoHomeTimerRef.current);
    autoHomeTimerRef.current = setTimeout(goHomeWithCleanWizard, 1600);
  };

  // Pricing calculations
  const packagePrice = selectedPackage?.price || 499;
  const addonsTotal = selectedAddonIds.reduce((sum, id) => {
    const found = availableAddons.find(a => a.id === id);
    return sum + (found ? found.price : 0);
  }, 0);
  const subtotal = packagePrice + addonsTotal;

  // Dynamic convenience fee from serveasy-admin.platform_settings
  let convenienceFee = 0;
  const isVehicleFeeInScope = platformFeeSetting.is_active && (
    platformFeeSetting.service_scope === 'all' ||
    platformFeeSetting.applicable_services.includes('car-wash') ||
    platformFeeSetting.applicable_services.includes('bike-wash') ||
    platformFeeSetting.applicable_services.includes('vehicle-repair') ||
    platformFeeSetting.applicable_services.includes('others-wash-services') ||
    platformFeeSetting.applicable_services.includes('1') ||
    platformFeeSetting.applicable_services.includes('2')
  );

  if (isVehicleFeeInScope) {
    if (platformFeeSetting.type === 'percentage') {
      convenienceFee = Math.round(((subtotal * platformFeeSetting.amount) / 100) * 100) / 100;
    } else {
      convenienceFee = platformFeeSetting.amount;
    }
  }

  const totalAmount = subtotal + convenienceFee;

  // Reverse geocode given coordinates to clean doorstep address, landmark, and pincode
  const reverseGeocodeCoords = async (lat: number, lng: number) => {
    try {
      const result = await reverseGeocodeDoorstepCoords(lat, lng);
      if (result.address) setCustomAddress(result.address);
      if (result.landmark) setLandmark(result.landmark);
      if (result.pincode) setPincode(result.pincode);
      return result;
    } catch (e) {
      console.log('[Geocode] Error:', e);
    }
    return null;
  };

  // Acquire live GPS position and auto-fill address details
  const handleUseLiveLocation = async () => {
    setIsLocating(true);
    try {
      const result = await acquireDeviceLocation();
      const lat = result.latitude;
      const lng = result.longitude;
      setMapLatitude(lat);
      setMapLongitude(lng);

      if (result.address) setCustomAddress(result.address);
      if (result.landmark) setLandmark(result.landmark);
      if (result.pincode) setPincode(result.pincode);

      setShowNewAddressInput(true);
      setShowPinMap(true);
      Alert.alert(
        'Live Location Set 📍',
        `Doorstep location detected:\n\n${result?.address || `${lat}, ${lng}`}\n\nLandmark: ${result?.landmark || 'Nearby'}\nPincode: ${result?.pincode || '6-digit'}`
      );
    } catch (e) {
      setShowNewAddressInput(true);
      Alert.alert('Live Location Set 📍', `Coordinates updated.`);
    } finally {
      setIsLocating(false);
    }
  };

  const handleNudgePin = async (dLat: number, dLng: number) => {
    const newLat = Number((mapLatitude + dLat).toFixed(6));
    const newLng = Number((mapLongitude + dLng).toFixed(6));
    setMapLatitude(newLat);
    setMapLongitude(newLng);
    setShowMapPopup(true);

    try {
      const res = await reverseGeocodeCoords(newLat, newLng);
      if (res?.address) setCustomAddress(res.address);
      if (res?.landmark) setLandmark(res.landmark);
      if (res?.pincode) setPincode(res.pincode);
    } catch (e) {}
  };

  const handleZoomIn = () => setMapZoom((prev) => Math.min(prev + 1, 19));
  const handleZoomOut = () => setMapZoom((prev) => Math.max(prev - 1, 12));
  const handleToggleLayer = () => setMapLayer((prev) => (prev === 'roadmap' ? 'satellite' : 'roadmap'));

  const handleApplyPinnedLocation = async () => {
    setIsLocating(true);
    try {
      const res = await reverseGeocodeCoords(mapLatitude, mapLongitude);
      setShowMapPopup(true);
      Alert.alert('Pin Location Applied 📍', `Doorstep address updated:\n\n${res?.address || `${mapLatitude}, ${mapLongitude}`}`);
    } finally {
      setIsLocating(false);
    }
  };

  const handleOpenExternalMap = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${mapLatitude},${mapLongitude}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Unable to open Google Maps.');
    });
  };

  // Save new custom address to MySQL serveasy.user_addresses
  const handleSaveNewAddress = async () => {
    if (!customAddress.trim() || !pincode.trim()) {
      Alert.alert('Required Fields', 'Please enter your street address and pincode.');
      return;
    }
    try {
      const saveRes = await saveUserAddressApi({
        userId: currentUser?.id || 8,
        label: addressLabel || 'Home',
        address: customAddress.trim(),
        landmark: landmark.trim(),
        pincode: pincode.trim(),
        latitude: mapLatitude,
        longitude: mapLongitude,
      });
      if (saveRes && saveRes.id) {
        setSavedAddresses(prev => {
          const filtered = prev.filter(
            a => a.id !== saveRes.id &&
                 !(a.address.trim().toLowerCase() === saveRes.address.trim().toLowerCase() && a.pincode === saveRes.pincode)
          );
          return [saveRes, ...filtered];
        });
        setSelectedAddressId(saveRes.id);
        setShowNewAddressInput(false);
        setShowPinMap(false);
        Alert.alert('Address Saved', 'Your address with map coordinates has been saved to your ServEasy account.');
      } else {
        setShowNewAddressInput(false);
        setShowPinMap(false);
      }
    } catch (e) {
      console.log('[Address Save] Error:', e);
      setShowNewAddressInput(false);
      setShowPinMap(false);
    }
  };

  // Next / Prev Navigation
  const handleNext = async () => {
    if (currentStep === 2) {
      if (showNewAddressInput) {
        if (!customAddress.trim() || !pincode.trim()) {
          Alert.alert('Required Fields', 'Please enter your street address and pincode.');
          return;
        }
        try {
          const saveRes = await saveUserAddressApi({
            userId: currentUser?.id || 8,
            label: 'Home',
            address: customAddress.trim(),
            landmark: landmark.trim(),
            pincode: pincode.trim(),
            latitude: mapLatitude,
            longitude: mapLongitude,
          });
          if (saveRes && saveRes.id) {
            setSavedAddresses(prev => {
              const filtered = prev.filter(
                a => a.id !== saveRes.id &&
                     !(a.address.trim().toLowerCase() === saveRes.address.trim().toLowerCase() && a.pincode === saveRes.pincode)
              );
              return [saveRes, ...filtered];
            });
            setSelectedAddressId(saveRes.id);
            setShowNewAddressInput(false);
            setShowPinMap(false);
          }
        } catch (e) {
          console.log('[Address Save] Error:', e);
        }
      }
    }

    if (currentStep === 3) {
      if (activeProviders.length === 0 || (!isBroadcastMode && !selectedProvider)) {
        Alert.alert(
          'Provider Offline',
          'There are currently no active service providers online for this service. Please wait until a provider goes online or check back soon.'
        );
        return;
      }
      if (isSwitchingProvider) {
        if (packages.length === 0) {
          Alert.alert(
            'No Plans Available',
            `${isBroadcastMode ? 'Available providers have' : `${selectedProvider?.businessName || 'Provider'} has`} no active plans for ${vehicleType}. Please choose another option.`
          );
          return;
        }
        setIsSwitchingProvider(false);
        setCurrentStep(9);
        return;
      }
    }

    if (currentStep === 5) {
      if (!selectedSlot) {
        Alert.alert('Select Time Slot', 'Please choose an available appointment time slot to proceed.');
        return;
      }
      if (isSingleProvider && bookedSlots.includes(selectedSlot)) {
        Alert.alert('Already Booked', 'This service provider is already booked at this time. Please choose another slot.');
        return;
      }
    }

    if (currentStep === 6) {
      if (!vehicleBrand.trim() || !vehicleModel.trim() || !vehicleRegNo.trim()) {
        Alert.alert('Required Fields', 'Please enter your vehicle brand, model, and registration number.');
        return;
      }
      if (needsFaultOrPartSection && !issueCategory.trim() && !repairNotes.trim() && !partName.trim()) {
        Alert.alert(
          isParts ? 'Part Details Required' : 'Details Required',
          isParts
            ? 'Please choose a part category or enter the spare part name.'
            : 'Please choose or describe the vehicle service / problem details.'
        );
        return;
      }
      // Save vehicle details to per-user cache for future pre-fill
      saveStoredVehicle(currentUser?.id, {
        brand: vehicleBrand.trim(),
        model: vehicleModel.trim(),
        regNo: vehicleRegNo.trim(),
        color: vehicleColor.trim(),
      });
    }

    if (currentStep === 8) {
      if (!customerName.trim()) {
        Alert.alert('Full Name Required', 'Please provide your full name.');
        return;
      }
      const cleanPhone = customerPhone.replace(/[\s\-+()]/g, '');
      const isEmail = customerPhone.includes('@');
      const isValidPhone = !isEmail && /^\d{10,12}$/.test(cleanPhone);
      if (!customerPhone.trim() || isEmail || !isValidPhone) {
        Alert.alert(
          'Valid Mobile Number Required',
          'Please enter a valid 10-digit mobile number to proceed to the next step.'
        );
        return;
      }
      // Auto-save phone to profile if it was freshly entered (not pre-loaded from DB)
      if (!phoneWasFromProfile && currentUser?.isLoggedIn && currentUser?.id) {
        updateUserProfileApi(currentUser.id, {
          fullName: customerName.trim() || 'User',
          email: currentUser.email || customerEmail || '',
          phone: customerPhone.trim(),
        })
          .then(res => {
            if (res.success) {
              // Mark as from-profile so we don't double-save on next step navigations
              setPhoneWasFromProfile(true);
            }
          })
          .catch(() => {}); // fire-and-forget, don't block navigation
      }
    }

    if (currentStep === 9) {
      if (bookingDbId) {
        setCurrentStep(10);
        return;
      }
      setIsSubmitting(true);
      const isBikeVehicle = vehicleType === 'Bike' || vehicleType === 'Scooter';
      const matchingProvService = (selectedProvider?.services || []).find((srv: any) => {
        if (!doesAutomotiveServiceMatchLocation(srv, locationOption)) {
          return false;
        }
        if (!doesAutomotiveServiceMatchVehicleType(srv, vehicleType)) {
          return false;
        }
        const subId = parseInt(srv.subcategory_id || '0', 10);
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
        return isBikeVehicle
          ? (subId === 2 || slugLower === 'bike-wash' || nameLower.includes('bike'))
          : (subId === 1 || slugLower === 'car-wash' || slugLower === 'vehicle-car-and-bike-wash' || nameLower.includes('car'));
      });
      const resolvedSubcategoryId =
        serviceMode === 'repair'
          ? 3
          : serviceMode === 'servicing'
            ? 6
            : serviceMode === 'parts'
              ? 7
              : (isBikeVehicle ? 2 : 1);
      const resolvedServiceType =
        serviceMode === 'repair'
          ? 'vehicle_repair'
          : serviceMode === 'servicing'
            ? 'vehicle_servicing'
            : serviceMode === 'parts'
              ? 'vehicle_parts'
              : (isBikeVehicle ? 'bike_wash' : 'car_wash');
      const resolvedServiceId =
        selectedPackage?.serviceId ||
        packages[0]?.serviceId ||
        (matchingProvService ? parseInt(matchingProvService.id, 10) : 0) ||
        selectedProvider?.serviceId ||
        (resolvedSubcategoryId === 3 ? 17 : (isBikeVehicle ? 19 : 2));
      const modeNotes = isParts
        ? `Plan: ${selectedPackage?.name || 'Vehicle Parts'} | Source: ${partSource === 'customer_owned' ? 'Own Part (Replace Only)' : 'Buy Part + Replace'} | Category: ${issueCategory || 'Spare Part'}${partName.trim() ? ' | Part: ' + partName.trim() : ''}${repairNotes.trim() ? ' | Notes: ' + repairNotes.trim() : ''}`
        : isServicing
          ? `Plan: ${selectedPackage?.name || 'Vehicle Servicing'} | Focus: ${issueCategory || 'Periodic Servicing'}${repairNotes.trim() ? ' | Notes: ' + repairNotes.trim() : ''}`
          : isRepair
            ? `Plan: ${selectedPackage?.name || 'Vehicle Repair'} | Issue: ${issueCategory || 'General Repair'}${isBreakdown ? ' (Breakdown / Non-Drivable)' : ' (Drivable)'}${repairNotes.trim() ? ' | Symptoms: ' + repairNotes.trim() : ''} | Vehicle Color: ${vehicleColor || 'N/A'}${customerAltPhone ? ' | Alt Contact: ' + customerAltPhone : ''}`
            : (repairNotes.trim() ? repairNotes.trim() : undefined);
      const metadataObj: Record<string, any> = {
        mode: serviceMode,
      };
      if (needsFaultOrPartSection) {
        metadataObj.issue_category = issueCategory;
      }
      if (isRepair) {
        metadataObj.is_breakdown = isBreakdown;
      }
      if (isParts) {
        metadataObj.part_source = partSource;
        if (partName.trim()) {
          metadataObj.part_name = partName.trim();
        }
      }
      if (repairNotes.trim()) {
        metadataObj.symptoms = repairNotes.trim();
      }
      if (vehicleImageUrl) {
        metadataObj.vehicle_image_url = vehicleImageUrl;
      }
      const targetPlanNameLower = (selectedPackage?.name || '').trim().toLowerCase();
      const candidateOffersPayload = isBroadcastMode
        ? activeProviders
            .map(prov => {
              const provPlans = getPlansForProvider(prov, vehicleType, serviceMode, partSource, locationOption);
              const matchedPkg =
                (targetPlanNameLower && provPlans.find(p => p.name.trim().toLowerCase() === targetPlanNameLower)) ||
                provPlans[0] ||
                null;
              const fallbackSrv = (prov.services || []).find(
                (srv: any) => doesAutomotiveServiceMatchLocation(srv, locationOption) && doesAutomotiveServiceMatchVehicleType(srv, vehicleType)
              );
              const candSrvId = matchedPkg?.serviceId || (fallbackSrv ? parseInt(fallbackSrv.id, 10) : 0) || prov.serviceId;
              if (!candSrvId) return null;
              return {
                provider_id: prov.id,
                service_id: candSrvId,
                package_id: (matchedPkg?.id ?? null) as string | number | null,
              };
            })
            .filter((item): item is { provider_id: number; service_id: number; package_id: string | number | null } => item !== null)
        : undefined;

      const payload: VehicleWashBookingPayload = {
        serviceId: resolvedServiceId,
        subcategoryId: resolvedSubcategoryId,
        serviceType: resolvedServiceType,
        vehicleType,
        locationOption,
        address: customAddress,
        landmark,
        pincode,
        providerId: isBroadcastMode ? 0 : (selectedProvider?.id || 0),
        providerName: isBroadcastMode ? `All Available Providers (${activeProviders.length})` : (selectedProvider?.businessName || 'Service Provider'),
        broadcastAll: isBroadcastMode,
        selectionMode: isBroadcastMode ? 'all' : 'individual',
        candidateOffers: candidateOffersPayload,
        selectedPackageName: selectedPackage?.name || modeCfg.headerDefaultTitle,
        packageId: selectedPackage?.id || null,
        packageName: selectedPackage?.name || modeCfg.headerDefaultTitle,
        packagePrice,
        scheduleDate,
        scheduleSlot: selectedSlot,
        vehicleBrand,
        vehicleModel,
        vehicleRegNo,
        vehicleColor,
        issueCategory: isParts ? (partName.trim() || issueCategory) : (needsFaultOrPartSection ? issueCategory : undefined),
        isBreakdown: isRepair ? isBreakdown : false,
        serviceMetadata: metadataObj,
        vehicleImageBase64: !vehicleImageUrl && vehicleImageBase64 ? vehicleImageBase64 : undefined,
        customNotes: modeNotes,
        addons: availableAddons.filter(a => selectedAddonIds.includes(a.id)),
        customerName,
        customerPhone,
        customerAltPhone,
        customerEmail,
        subtotal,
        convenienceFee,
        totalAmount,
        paymentMethod: 'Pay on Completion',
        customerId: currentUser?.id || 8,
        latitude: mapLatitude,
        longitude: mapLongitude,
      };

      const result = await submitVehicleWashBookingApi(payload);
      setIsSubmitting(false);

      if (result.success && result.bookingId) {
        setBookingDbId(result.bookingId);
        setConfirmedBookingId(result.bookingNumber);
        setCurrentStep(10);
      } else {
        const rawMsg = result.message || 'Could not place booking. Please check connection.';
        const isUnpaidDue = rawMsg.includes('UNPAID_BOOKING_DUE:');
        Alert.alert(
          isUnpaidDue ? 'Previous Payment Due' : 'Booking Notice',
          isUnpaidDue ? rawMsg.replace('UNPAID_BOOKING_DUE:', '').trim() : rawMsg
        );
      }
      return;
    }

    if (currentStep === 10) {
      if (radarStatus === 'rejected' || radarStatus === 'cancelled') {
        await handleSwitchProviderFromRadar();
        return;
      }
      if (radarStatus === 'accepted') {
        setCurrentStep(11);
        return;
      }
      return;
    }

    if (currentStep === 11) {
      setIsSubmitting(true);
      if (bookingDbId) {
        await updateBookingPaymentApi(bookingDbId, 'Pay on Completion', currentUser?.id || 8);
      }
      setIsSubmitting(false);
      setCurrentStep(12);
      if (onBookingComplete && confirmedBookingId) {
        onBookingComplete(confirmedBookingId);
      }
      return;
    }

    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep === 3 && isSwitchingProvider) {
      setIsSwitchingProvider(false);
    }
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    } else {
      onBack();
    }
  };

  const spinInterpolation = radarSpinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Mandatory Authentication Gate (matches Web version session check)
  if (!currentUser?.isLoggedIn) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: activeTheme.cardBorder }]}>
          <TouchableOpacity
            onPress={onBack}
            style={[styles.backButton, { backgroundColor: activeTheme.pillInactiveBg }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons name="arrow-left" size={20} color={activeTheme.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={[styles.headerTitle, { color: activeTheme.textPrimary }]}>Sign In Required</Text>
            <Text style={[styles.headerSubtitle, { color: activeTheme.textSecondary }]}>Account Verification</Text>
          </View>
        </View>

        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            backgroundColor: 'rgba(48, 209, 88, 0.12)',
            borderWidth: 1.5,
            borderColor: '#30D158',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 22,
          }}>
            <MaterialCommunityIcons name="shield-lock-outline" size={42} color="#30D158" />
          </View>

          <Text style={{ fontSize: 22, fontWeight: '800', color: activeTheme.textPrimary, textAlign: 'center', marginBottom: 10 }}>
            Login to Book Vehicle Wash
          </Text>
          <Text style={{ fontSize: 14, color: activeTheme.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 28, maxWidth: 320 }}>
            In accordance with ServEasy booking policies, you must be logged into your account to book doorstep vehicle wash and detailing services.
          </Text>

          <TouchableOpacity
            onPress={onRequireLogin}
            style={{
              width: '100%',
              maxWidth: 320,
              backgroundColor: '#30D158',
              borderRadius: 14,
              paddingVertical: 15,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
              shadowColor: '#30D158',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <MaterialCommunityIcons name="cellphone-check" size={20} color="#000" />
            <Text style={{ color: '#000', fontSize: 15, fontWeight: '700' }}>
              Sign In with Mobile OTP
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onBack}
            style={{
              marginTop: 14,
              paddingVertical: 12,
              paddingHorizontal: 24,
            }}
          >
            <Text style={{ color: activeTheme.textSecondary, fontSize: 14, fontWeight: '600' }}>
              Return to Explore
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isFirstLoad) {
    return <ServiceWizardSkeleton theme={theme} activeTheme={activeTheme} />;
  }

  return (
    <KeyboardView style={styles.container}>
      {/* ── TOP NAV BAR ── */}
      <View style={[styles.header, { borderBottomColor: activeTheme.cardBorder }]}>
        {currentStep === 10 ? (
          <View style={[styles.backButton, { backgroundColor: 'transparent' }]} />
        ) : (
          <TouchableOpacity
            onPress={handlePrev}
            style={[styles.backButton, { backgroundColor: activeTheme.pillInactiveBg }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons name="arrow-left" size={20} color={activeTheme.textPrimary} />
          </TouchableOpacity>
        )}
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { color: activeTheme.textPrimary }]} numberOfLines={1}>
            {(vehicleType === 'Bike' || vehicleType === 'Scooter') ? modeCfg.headerBikeTitle : modeCfg.headerDefaultTitle}
          </Text>
          <Text style={[styles.headerSubtitle, { color: activeTheme.textSecondary }]}>
            Step {currentStep} of {totalSteps}: {getStepName(currentStep)}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onBack}
          style={[styles.backButton, { backgroundColor: activeTheme.pillInactiveBg }]}
        >
          <MaterialCommunityIcons name="close" size={20} color={activeTheme.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* ── PROGRESS BAR ── */}
      <View style={styles.progressBarWrapper}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${(currentStep / totalSteps) * 100}%` },
          ]}
        />
      </View>

      {/* ── MAIN SCROLL CONTENT ── */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ========================================================
            STEP 1: SELECT VEHICLE TYPE
            ======================================================== */}
        {currentStep === 1 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Select Vehicle Type
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              {serviceMode === 'wash'
                ? 'Choose your vehicle class to customize treatments, chemical volumes, and pricing.'
                : 'Choose your vehicle type so technicians bring matching tools, fluids, and compatible spare parts.'}
            </Text>

            <View style={styles.cardsGrid}>
              {[
                { type: 'Bike', title: 'Bike', desc: 'Motorcycles & Cruisers', icon: 'motorbike' as const },
                { type: 'Scooter', title: 'Scooter', desc: 'Scootys & EV Mopeds', icon: 'scooter' as const },
                { type: 'Car', title: 'Car', desc: 'Hatchbacks & Sedans', icon: 'car-side' as const },
                { type: 'SUV', title: 'SUV', desc: 'SUVs & Compact MUVs', icon: 'car-estate' as const },
                { type: 'Luxury', title: 'Luxury Car', desc: 'Sports, German & Exotic Cars', icon: 'car-sports' as const },
              ].map(item => {
                const isSelected = vehicleType === item.type;
                return (
                  <TouchableOpacity
                    key={item.type}
                    onPress={() => setVehicleType(item.type as VehicleType)}
                    style={[
                      styles.selectionCard,
                      {
                        backgroundColor: isSelected ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                        borderColor: isSelected ? '#30D158' : activeTheme.cardBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: isSelected ? '#30D158' : 'rgba(255,255,255,0.06)' },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={item.icon}
                        size={28}
                        color={isSelected ? '#000' : '#30D158'}
                      />
                    </View>
                    <View style={{ flex: 1, justifyContent: 'center' }}>
                      <Text style={[styles.cardTitle, { color: activeTheme.textPrimary }]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.cardDesc, { color: activeTheme.textSecondary, marginTop: 2 }]}>
                        {item.desc}
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={styles.selectedBadge}>
                        <MaterialCommunityIcons name="check-circle" size={16} color="#30D158" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* ========================================================
            STEP 2: SERVICE LOCATION
            ======================================================== */}
        {currentStep === 2 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Choose Service Location
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              Opt for doorstep mobile spa or drop your car at a certified partner center.
            </Text>

            {/* Doorstep vs Center options */}
            <View style={styles.radioOptionRow}>
              <TouchableOpacity
                onPress={() => setLocationOption('doorstep')}
                style={[
                  styles.radioCard,
                  {
                    backgroundColor: locationOption === 'doorstep' ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                    borderColor: locationOption === 'doorstep' ? '#30D158' : activeTheme.cardBorder,
                  },
                ]}
              >
                <MaterialCommunityIcons name="home-map-marker" size={24} color="#30D158" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.radioCardTitle, { color: activeTheme.textPrimary }]}>{modeCfg.doorstepTitle}</Text>
                  <Text style={[styles.radioCardDesc, { color: activeTheme.textSecondary }]}>{modeCfg.doorstepDesc}</Text>
                </View>
                <MaterialCommunityIcons
                  name={locationOption === 'doorstep' ? 'radiobox-marked' : 'radiobox-blank'}
                  size={20}
                  color="#30D158"
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLocationOption('center')}
                style={[
                  styles.radioCard,
                  {
                    backgroundColor: locationOption === 'center' ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                    borderColor: locationOption === 'center' ? '#30D158' : activeTheme.cardBorder,
                  },
                ]}
              >
                <MaterialCommunityIcons name="garage-open" size={24} color="#0084FF" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.radioCardTitle, { color: activeTheme.textPrimary }]}>{modeCfg.centerTitle}</Text>
                  <Text style={[styles.radioCardDesc, { color: activeTheme.textSecondary }]}>{modeCfg.centerDesc}</Text>
                </View>
                <MaterialCommunityIcons
                  name={locationOption === 'center' ? 'radiobox-marked' : 'radiobox-blank'}
                  size={20}
                  color="#0084FF"
                />
              </TouchableOpacity>
            </View>

            {/* Saved Addresses List */}
            <Text style={[styles.sectionHeading, { color: activeTheme.textPrimary, marginTop: 20 }]}>
              Select Delivery Address
            </Text>

            {savedAddresses.map(addr => {
              const isSelected = selectedAddressId === addr.id && !showNewAddressInput;
              return (
                <TouchableOpacity
                  key={`addr-${addr.id}`}
                  onPress={() => {
                    setSelectedAddressId(addr.id);
                    setCustomAddress(addr.address);
                    setLandmark(addr.landmark || '');
                    setPincode(addr.pincode || '');
                    if (addr.latitude && !isNaN(Number(addr.latitude))) {
                      setMapLatitude(Number(addr.latitude));
                    }
                    if (addr.longitude && !isNaN(Number(addr.longitude))) {
                      setMapLongitude(Number(addr.longitude));
                    }
                    setShowNewAddressInput(false);
                    setShowPinMap(false);
                  }}
                  activeOpacity={0.8}
                  style={[
                    styles.addressItemCard,
                    {
                      backgroundColor: isSelected ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                      borderColor: isSelected ? '#30D158' : activeTheme.cardBorder,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={addr.label === 'Home' ? 'home-outline' : 'briefcase-outline'}
                    size={22}
                    color={isSelected ? '#30D158' : activeTheme.textSecondary}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.addrLabel, { color: activeTheme.textPrimary }]}>{addr.label}</Text>
                      {addr.isDefault && (
                        <View style={styles.defaultPill}>
                          <Text style={styles.defaultPillText}>DEFAULT</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.addrText, { color: activeTheme.textSecondary }]}>{addr.address}</Text>
                    <Text style={[styles.addrSub, { color: activeTheme.textSecondary }]}>
                      Landmark: {addr.landmark || 'N/A'} • PIN: {addr.pincode}
                    </Text>
                  </View>
                  <MaterialCommunityIcons
                    name={isSelected ? 'radiobox-marked' : 'radiobox-blank'}
                    size={22}
                    color={isSelected ? '#30D158' : '#8E8E93'}
                    style={{ alignSelf: 'center', marginLeft: 8 }}
                  />
                </TouchableOpacity>
              );
            })}

            {/* Add Custom / New Address button & form with Pin Map & Live Location */}
            {!showNewAddressInput ? (
              <View style={styles.addressButtonGroup}>
                <TouchableOpacity
                  onPress={() => {
                    setShowNewAddressInput(true);
                    setShowPinMap(true);
                    setCustomAddress('');
                    setLandmark('');
                    setPincode('');
                  }}
                  style={[styles.addAddressBtn, { borderColor: activeTheme.cardBorder, flex: 1 }]}
                >
                  <MaterialCommunityIcons name="plus-circle-outline" size={17} color="#30D158" />
                  <Text style={{ color: '#30D158', fontWeight: '700', fontSize: 13 }}>Add New Address</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleUseLiveLocation}
                  disabled={isLocating}
                  style={[styles.liveLocQuickBtn, { borderColor: 'rgba(0, 132, 255, 0.4)', backgroundColor: 'rgba(0, 132, 255, 0.1)' }]}
                >
                  {isLocating ? (
                    <ActivityIndicator size="small" color="#0084FF" />
                  ) : (
                    <MaterialCommunityIcons name="crosshairs-gps" size={17} color="#0084FF" />
                  )}
                  <Text style={{ color: '#0084FF', fontWeight: '700', fontSize: 13 }}>Use Live Location</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.newAddrBox, { backgroundColor: activeTheme.inputBg, borderColor: activeTheme.cardBorder }]}>
                {/* Pin Map / Live Location Action Toolbar */}
                <View style={styles.mapActionToolbar}>
                  <TouchableOpacity
                    onPress={handleUseLiveLocation}
                    disabled={isLocating}
                    style={[
                      styles.mapActionBtn,
                      {
                        backgroundColor: 'rgba(48, 209, 88, 0.12)',
                        borderColor: '#30D158',
                      },
                    ]}
                  >
                    {isLocating ? (
                      <ActivityIndicator size="small" color="#30D158" />
                    ) : (
                      <MaterialCommunityIcons name="crosshairs-gps" size={15} color="#30D158" />
                    )}
                    <Text style={[styles.mapActionBtnText, { color: '#30D158' }]}>
                      {isLocating ? 'Locating...' : 'Use Live Location'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setShowPinMap(prev => !prev)}
                    style={[
                      styles.mapActionBtn,
                      {
                        backgroundColor: showPinMap ? 'rgba(0, 132, 255, 0.22)' : 'rgba(0, 132, 255, 0.1)',
                        borderColor: '#0084FF',
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={showPinMap ? 'map-check' : 'map-marker-radius'}
                      size={15}
                      color="#0084FF"
                    />
                    <Text style={[styles.mapActionBtnText, { color: '#0084FF' }]}>
                      {showPinMap ? 'Hide Pin Map' : 'Pin Map Live'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Collapsible Interactive Pin Map Widget - Leaflet / Google Maps Pop-Up Style */}
                {showPinMap && (
                  <View style={[styles.leafletMapCanvas, { borderColor: activeTheme.cardBorder, marginBottom: 16 }]}>
                    {/* Real Google Maps Tile Background */}
                    <Image
                      source={{ uri: getGoogleMapTileUrl(mapLatitude, mapLongitude, mapZoom, mapLayer) }}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                    />

                    {/* Top Left: Leaflet Style Zoom Controls (+ / -) */}
                    <View style={styles.leafletZoomControl}>
                      <TouchableOpacity onPress={handleZoomIn} style={styles.leafletZoomBtn} activeOpacity={0.8}>
                        <Text style={styles.leafletZoomText}>+</Text>
                      </TouchableOpacity>
                      <View style={styles.leafletZoomDivider} />
                      <TouchableOpacity onPress={handleZoomOut} style={styles.leafletZoomBtn} activeOpacity={0.8}>
                        <Text style={styles.leafletZoomText}>−</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Top Right: Layer Switcher (Google Roadmap / Satellite) */}
                    <TouchableOpacity onPress={handleToggleLayer} style={styles.leafletLayerBtn} activeOpacity={0.8}>
                      <MaterialCommunityIcons
                        name={mapLayer === 'roadmap' ? 'layers-outline' : 'earth'}
                        size={18}
                        color="#1E293B"
                      />
                    </TouchableOpacity>

                    {/* Center Leaflet Blue Marker Pin with Floating Pop-Up Callout Bubble */}
                    <View style={styles.leafletCenterPinContainer} pointerEvents="box-none">
                      {/* Pop-Up Style Callout Bubble (Matching Web Screenshot) */}
                      {showMapPopup && (
                        <View style={styles.leafletPopupWrapper} pointerEvents="box-none">
                          <View style={styles.leafletPopupCard}>
                            <Text style={{ fontSize: 11, marginRight: 4 }}>📍</Text>
                            <Text style={styles.leafletPopupText} numberOfLines={2}>
                              {customAddress ? customAddress : `${mapLatitude.toFixed(5)}, ${mapLongitude.toFixed(5)}`}
                            </Text>
                            <TouchableOpacity
                              onPress={() => setShowMapPopup(false)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              style={{ marginLeft: 6 }}
                            >
                              <MaterialCommunityIcons name="close" size={13} color="#94A3B8" />
                            </TouchableOpacity>
                          </View>
                          {/* Downward triangle beak pointing directly to pin head */}
                          <View style={styles.leafletPopupBeak} />
                        </View>
                      )}

                      {/* Leaflet Blue Pin Marker */}
                      <TouchableOpacity onPress={() => setShowMapPopup(prev => !prev)} activeOpacity={0.9} style={styles.leafletPinTouch}>
                        <MaterialCommunityIcons name="map-marker" size={38} color="#0084FF" />
                        <View style={styles.leafletPinShadow} />
                      </TouchableOpacity>
                    </View>

                    {/* Fine-Tuning Nudge Controls Pad (Floating Bottom Right) */}
                    <View style={styles.leafletNudgePad}>
                      <TouchableOpacity
                        onPress={() => handleNudgePin(0.0005, 0)}
                        style={styles.leafletNudgeBtn}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <MaterialCommunityIcons name="chevron-up" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        <TouchableOpacity
                          onPress={() => handleNudgePin(0, -0.0005)}
                          style={styles.leafletNudgeBtn}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <MaterialCommunityIcons name="chevron-left" size={16} color="#FFFFFF" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleNudgePin(0, 0.0005)}
                          style={styles.leafletNudgeBtn}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <MaterialCommunityIcons name="chevron-right" size={16} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleNudgePin(-0.0005, 0)}
                        style={styles.leafletNudgeBtn}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <MaterialCommunityIcons name="chevron-down" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>

                    {/* Bottom Bar: Watermark & Coordinates (Matching Web Version) */}
                    <View style={styles.leafletBottomBar}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                        <MaterialCommunityIcons name="information" size={11} color="#94A3B8" />
                        <Text style={styles.leafletStatusText} numberOfLines={1}>Doorstep location pinned on map</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.leafletCoordsText}>
                          📍 {mapLatitude.toFixed(7)}, {mapLongitude.toFixed(7)}
                        </Text>
                        <Text style={styles.leafletWatermarkText}>Leaflet | © Google Maps</Text>
                      </View>
                    </View>
                  </View>
                )}

                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginBottom: 8 }]}>Address Label *</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  {(['Home', 'Work', 'Other'] as const).map(lbl => {
                    const isLblSelected = addressLabel === lbl;
                    return (
                      <TouchableOpacity
                        key={lbl}
                        onPress={() => setAddressLabel(lbl)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: 16,
                          paddingVertical: 9,
                          borderRadius: 12,
                          borderWidth: 1.5,
                          borderColor: isLblSelected ? '#30D158' : activeTheme.cardBorder,
                          backgroundColor: isLblSelected ? 'rgba(48, 209, 88, 0.15)' : activeTheme.cardBg,
                        }}
                      >
                        <MaterialCommunityIcons
                          name={lbl === 'Home' ? 'home' : (lbl === 'Work' ? 'briefcase' : 'map-marker')}
                          size={16}
                          color={isLblSelected ? '#30D158' : activeTheme.textSecondary}
                        />
                        <Text style={{
                          color: isLblSelected ? '#30D158' : activeTheme.textPrimary,
                          fontSize: 13,
                          fontWeight: isLblSelected ? '700' : '500'
                        }}>
                          {lbl}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary }]}>Full Street Address *</Text>
                <TextInput
                  style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
                  placeholder="House number, Street name, Area"
                  placeholderTextColor="#64748b"
                  value={customAddress}
                  onChangeText={setCustomAddress}
                />
                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 10 }]}>Landmark</Text>
                <TextInput
                  style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
                  placeholder="Near shopping mall / metro pillar"
                  placeholderTextColor="#64748b"
                  value={landmark}
                  onChangeText={setLandmark}
                />
                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 10 }]}>Pincode *</Text>
                <TextInput
                  style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
                  placeholder="6-digit pincode"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  value={pincode}
                  onChangeText={setPincode}
                />

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    onPress={handleSaveNewAddress}
                    style={{
                      flex: 1,
                      backgroundColor: '#30D158',
                      borderRadius: 10,
                      paddingVertical: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#000', fontWeight: '700', fontSize: 13 }}>Save & Use Address</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setShowNewAddressInput(false);
                      setShowPinMap(false);
                    }}
                    style={{
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: activeTheme.cardBorder,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: activeTheme.textSecondary, fontWeight: '600', fontSize: 13 }}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {/* ========================================================
            STEP 3: SELECT SERVICE PROVIDER
            ======================================================== */}
        {currentStep === 3 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Select Service Provider
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              {modeCfg.providerStepDesc}
            </Text>

            {isSwitchingProvider && (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(0, 132, 255, 0.12)',
                borderWidth: 1,
                borderColor: '#0084FF',
                borderRadius: 12,
                padding: 12,
                marginBottom: 14,
              }}>
                <MaterialCommunityIcons name="swap-horizontal-circle" size={20} color="#0084FF" />
                <Text style={{ flex: 1, fontSize: 12, color: activeTheme.textPrimary, lineHeight: 17 }}>
                  Your address, schedule, vehicle & contact details are saved. Select a new provider and tap <Text style={{ fontWeight: '700' }}>Order Summary</Text> to send your request.
                </Text>
              </View>
            )}

            {loadingProviders ? (
              <ActivityIndicator size="large" color="#30D158" style={{ marginTop: 40 }} />
            ) : activeProviders.length === 0 ? (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <MaterialCommunityIcons name="clock-alert-outline" size={44} color="#FF9F0A" />
                <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', marginTop: 12, fontSize: 16 }}>
                  No Providers Online
                </Text>
                <Text style={{ color: activeTheme.textSecondary, textAlign: 'center', marginTop: 6, fontSize: 13, lineHeight: 18 }}>
                  {modeCfg.emptyProviderDesc(vehicleType)}
                </Text>
              </View>
            ) : (
              <>
                {locationOption === 'doorstep' && (
                  <>
                    <TouchableOpacity
                      onPress={() => setProviderSelectionMode('all')}
                      style={[
                        styles.providerCard,
                        {
                          backgroundColor: isBroadcastMode ? 'rgba(48, 209, 88, 0.14)' : activeTheme.cardBg,
                          borderColor: isBroadcastMode ? '#30D158' : activeTheme.cardBorder,
                          borderWidth: isBroadcastMode ? 2 : 1,
                        },
                      ]}
                    >
                      <View style={[styles.provAvatar, { backgroundColor: '#30D158' }]}>
                        <MaterialCommunityIcons name="broadcast" size={22} color="#000" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <Text style={[styles.provName, { color: activeTheme.textPrimary, flex: 1 }]}>
                            All Available Providers
                          </Text>
                          <View style={[styles.verifiedChip, { backgroundColor: 'rgba(48, 209, 88, 0.22)' }]}>
                            <MaterialCommunityIcons name="lightning-bolt" size={12} color="#30D158" />
                            <Text style={styles.verifiedText}>Fastest (Default)</Text>
                          </View>
                        </View>
                        <Text style={[styles.provAddr, { color: activeTheme.textSecondary, marginTop: 4 }]}>
                          Sends your request to all {activeProviders.length} available provider{activeProviders.length > 1 ? 's' : ''} — whoever accepts first confirms immediately.
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 }}>
                          <MaterialCommunityIcons
                            name={isBroadcastMode ? 'radiobox-marked' : 'radiobox-blank'}
                            size={16}
                            color={isBroadcastMode ? '#30D158' : activeTheme.textSecondary}
                          />
                          <Text style={{ fontSize: 11, color: isBroadcastMode ? '#30D158' : activeTheme.textSecondary, fontWeight: '700' }}>
                            {isBroadcastMode ? 'Selected • First Accept Wins' : 'Tap to broadcast to all providers'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>

                    <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: activeTheme.textSecondary, marginTop: 6, marginBottom: 10, textTransform: 'uppercase' }}>
                      Or select an individual provider
                    </Text>
                  </>
                )}

                {activeProviders.map(prov => {
                  const isSelected = !isBroadcastMode && selectedProvider?.id === prov.id;
                  return (
                    <TouchableOpacity
                      key={prov.id}
                      onPress={() => {
                        setProviderSelectionMode('individual');
                        setSelectedProvider(prov);
                        const provPlans = getPlansForProvider(prov, vehicleType, serviceMode, partSource, locationOption);
                        setPackages(provPlans);
                        const prevName = selectedPackage?.name?.toLowerCase();
                        const matchedPlan = (prevName && provPlans.find(p => p.name.toLowerCase() === prevName)) || provPlans[0] || null;
                        setSelectedPackage(matchedPlan);
                        const srvId = matchedPlan?.serviceId || prov.serviceId;
                        const dbAddons = getAddonsForProvider(prov, srvId);
                        setAvailableAddons(dbAddons);
                        setSelectedAddonIds([]);
                      }}
                      style={[
                        styles.providerCard,
                        {
                          backgroundColor: isSelected ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                          borderColor: isSelected ? '#30D158' : activeTheme.cardBorder,
                        },
                      ]}
                    >
                      <View style={styles.provAvatar}>
                        <Text style={styles.provAvatarText}>{prov.avatar}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Text style={[styles.provName, { color: activeTheme.textPrimary }]}>{prov.businessName}</Text>
                          <View style={styles.ratingBadge}>
                            <MaterialCommunityIcons name="star" size={13} color="#FFD60A" />
                            <Text style={styles.ratingText}>{prov.rating}</Text>
                          </View>
                        </View>
                        <Text style={[styles.provAddr, { color: activeTheme.textSecondary }]}>
                          <MaterialCommunityIcons name="map-marker-distance" size={13} color="#30D158" /> {prov.distanceKm} • {prov.address}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
                          <View style={styles.verifiedChip}>
                            <MaterialCommunityIcons name="shield-check" size={12} color="#30D158" />
                            <Text style={styles.verifiedText}>ServEasy Verified</Text>
                          </View>
                          <Text style={{ fontSize: 11, color: '#30D158', fontWeight: '600' }}>Available Now</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
          </View>
        )}

        {/* ========================================================
            STEP 4: SELECT SERVICE PLAN
            ======================================================== */}
        {currentStep === 4 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Select Service Plan
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              {isBroadcastMode
                ? `Verified plans across ${activeProviders.length} available provider(s) for your ${vehicleType}. Final rate locks on first accept.`
                : `Verified plans from ${selectedProvider?.businessName || 'Provider'} for your ${vehicleType}.`}
            </Text>

            {isParts && (
              <View style={{ marginBottom: 14 }}>
                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginBottom: 8 }]}>
                  How do you want the spare part?
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    onPress={() => setPartSource('provider_supply')}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: partSource === 'provider_supply' ? '#30D158' : activeTheme.cardBorder,
                      backgroundColor: partSource === 'provider_supply' ? 'rgba(48, 209, 88, 0.14)' : activeTheme.cardBg,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: partSource === 'provider_supply' ? '#30D158' : activeTheme.textPrimary }}>
                      Buy Part + Replace
                    </Text>
                    <Text style={{ fontSize: 11, color: activeTheme.textSecondary, marginTop: 3 }}>
                      Provider supplies verified part & fits it
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setPartSource('customer_owned')}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: partSource === 'customer_owned' ? '#0084FF' : activeTheme.cardBorder,
                      backgroundColor: partSource === 'customer_owned' ? 'rgba(0, 132, 255, 0.14)' : activeTheme.cardBg,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: partSource === 'customer_owned' ? '#0084FF' : activeTheme.textPrimary }}>
                      Own Part (Replace Only)
                    </Text>
                    <Text style={{ fontSize: 11, color: activeTheme.textSecondary, marginTop: 3 }}>
                      Already bought your part? Request fitment only
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {packages.length === 0 ? (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <MaterialCommunityIcons name={isParts ? 'cog-outline' : isRepair || isServicing ? 'car-wrench' : 'car-wash'} size={40} color="#30D158" />
                <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', marginTop: 12, fontSize: 16 }}>
                  No Active Plans Found
                </Text>
                <Text style={{ color: activeTheme.textSecondary, textAlign: 'center', marginTop: 6, fontSize: 13 }}>
                  This service provider does not currently offer {modeCfg.planTypeWord} packages for {vehicleType}.
                </Text>
              </View>
            ) : (
              packages.map(pkg => {
                const isSelected = selectedPackage?.id === pkg.id;
              return (
                <TouchableOpacity
                  key={pkg.id}
                  onPress={() => {
                    setSelectedPackage(pkg);
                    const srvId = pkg.serviceId || selectedProvider?.serviceId;
                    const dbAddons = getAddonsForProvider(selectedProvider, srvId);
                    setAvailableAddons(dbAddons);
                    setSelectedAddonIds(prev => prev.filter(id => dbAddons.some(a => a.id === id)));
                  }}
                  style={[
                    styles.packageCard,
                    {
                      backgroundColor: isSelected ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                      borderColor: isSelected ? '#30D158' : activeTheme.cardBorder,
                    },
                  ]}
                >
                  {pkg.badge && (
                    <View style={styles.pkgBadge}>
                      <Text style={styles.pkgBadgeText}>{pkg.badge}</Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pkgName, { color: activeTheme.textPrimary }]}>{pkg.name}</Text>
                      <Text style={[styles.pkgDuration, { color: activeTheme.textSecondary }]}>
                        <MaterialCommunityIcons name="clock-outline" size={12} /> {pkg.duration}
                      </Text>
                    </View>
                    <Text style={styles.pkgPrice}>
                      {(() => {
                        const r = pooledPlanRanges.get((pkg.name || '').trim().toLowerCase());
                        if (isBroadcastMode && r && r.min !== r.max) {
                          return `₹${r.min}–₹${r.max}`;
                        }
                        return `₹${pkg.price}`;
                      })()}
                    </Text>
                  </View>

                  <View style={styles.featuresList}>
                    {pkg.features.map((feat, i) => (
                      <View key={i} style={styles.featureRow}>
                        <MaterialCommunityIcons name="check-circle" size={15} color="#30D158" />
                        <Text style={[styles.featureText, { color: activeTheme.textPrimary }]}>{feat}</Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
          </View>
        )}

        {/* ========================================================
            STEP 5: SCHEDULE DATE & TIME
            ======================================================== */}
        {currentStep === 5 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Schedule Date & Time
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              Pick an appointment slot convenient for your schedule.
            </Text>

            <Text style={[styles.sectionHeading, { color: activeTheme.textPrimary }]}>Service Date</Text>
            <View style={styles.dateChipsRow}>
              {[0, 1, 2, 3].map(days => {
                const d = new Date();
                d.setDate(d.getDate() + days);
                const dStr = d.toISOString().slice(0, 10);
                const isSelected = scheduleDate === dStr;
                const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                return (
                  <TouchableOpacity
                    key={dStr}
                    onPress={() => setScheduleDate(dStr)}
                    style={[
                      styles.dateChip,
                      {
                        backgroundColor: isSelected ? '#30D158' : activeTheme.inputBg,
                        borderColor: isSelected ? '#30D158' : activeTheme.cardBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.dateChipText, { color: isSelected ? '#000' : activeTheme.textPrimary }]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionHeading, { color: activeTheme.textPrimary, marginTop: 22 }]}>Available Time Slots</Text>
            <View style={styles.slotsGrid}>
              {timeSlots.map(slot => {
                const isSelected = selectedSlot === slot;
                const isBooked = isSingleProvider && bookedSlots.includes(slot);

                const handleSlotPress = () => {
                  if (isBooked) {
                    Alert.alert(
                      'Already Booked',
                      'This service provider is already booked at this time. Please choose another slot.',
                      [{ text: 'OK' }]
                    );
                    return;
                  }
                  setSelectedSlot(slot);
                };

                return (
                  <TouchableOpacity
                    key={slot}
                    onPress={handleSlotPress}
                    activeOpacity={isBooked ? 0.6 : 0.8}
                    style={[
                      styles.slotPill,
                      {
                        backgroundColor: isBooked
                          ? 'rgba(239, 68, 68, 0.08)'
                          : (isSelected ? 'rgba(48, 209, 88, 0.15)' : activeTheme.cardBg),
                        borderColor: isBooked
                          ? 'rgba(239, 68, 68, 0.4)'
                          : (isSelected ? '#30D158' : activeTheme.cardBorder),
                        opacity: isBooked ? 0.38 : 1.0,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={isBooked ? "calendar-remove-outline" : "clock-time-four-outline"}
                      size={14}
                      color={isBooked ? '#ef4444' : (isSelected ? '#30D158' : activeTheme.textSecondary)}
                    />
                    <Text
                      style={[
                        styles.slotPillText,
                        {
                          color: isBooked ? '#ef4444' : (isSelected ? '#30D158' : activeTheme.textPrimary),
                          textDecorationLine: isBooked ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {slot}
                    </Text>
                    {isBooked ? (
                      <View style={{ marginLeft: 6, backgroundColor: 'rgba(239, 68, 68, 0.25)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                        <Text style={{ fontSize: 9, fontWeight: '700', color: '#ef4444' }}>BOOKED</Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* ========================================================
            STEP 6: VEHICLE SPECIFICATIONS (& MODE-SPECIFIC DETAILS + PHOTO)
            ======================================================== */}
        {currentStep === 6 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              {modeCfg.step6Title}
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              {modeCfg.step6Desc}
            </Text>

            {needsFaultOrPartSection && (
              <View style={{ marginBottom: 16 }}>
                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginBottom: 8 }]}>
                  {isParts ? 'Select Part Category *' : isServicing ? 'Select Servicing Focus *' : 'Select Issue / Problem *'}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                  {(isParts ? PARTS_CATEGORY_OPTIONS : isServicing ? SERVICING_FOCUS_OPTIONS : REPAIR_ISSUE_OPTIONS).map(opt => {
                    const active = issueCategory === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setIssueCategory(opt)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 10,
                          borderWidth: 1,
                          backgroundColor: active ? 'rgba(48, 209, 88, 0.16)' : activeTheme.cardBg,
                          borderColor: active ? '#30D158' : activeTheme.cardBorder,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#30D158' : activeTheme.textPrimary }}>
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {isParts && (
                  <View style={{ marginBottom: 14 }}>
                    <Text style={[styles.inputLabel, { color: activeTheme.textPrimary }]}>
                      Exact Part Name / Description (Optional)
                    </Text>
                    <TextInput
                      style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
                      placeholder={partSource === 'customer_owned' ? 'e.g. Bosch Front Brake Pads (Self-Bought)' : 'e.g. Exide 12V Battery, Front Brake Pad'}
                      placeholderTextColor="#64748b"
                      value={partName}
                      onChangeText={setPartName}
                    />
                  </View>
                )}

                {isRepair && (
                  <>
                    <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginBottom: 8 }]}>
                      Vehicle Condition
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                      <TouchableOpacity
                        onPress={() => setIsBreakdown(false)}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          paddingHorizontal: 12,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: !isBreakdown ? '#30D158' : activeTheme.cardBorder,
                          backgroundColor: !isBreakdown ? 'rgba(48, 209, 88, 0.14)' : activeTheme.cardBg,
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: !isBreakdown ? '#30D158' : activeTheme.textPrimary }}>
                          Drivable / Normal Check
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setIsBreakdown(true)}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          paddingHorizontal: 12,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: isBreakdown ? '#FF453A' : activeTheme.cardBorder,
                          backgroundColor: isBreakdown ? 'rgba(255, 69, 58, 0.15)' : activeTheme.cardBg,
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: isBreakdown ? '#FF453A' : activeTheme.textPrimary }}>
                          Breakdown / Stranded
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                <Text style={[styles.inputLabel, { color: activeTheme.textPrimary }]}>
                  {isParts ? 'Fitment / Part Notes (Optional)' : isServicing ? 'Servicing Instructions (Optional)' : 'Describe Symptoms / Fault Notes (Optional)'}
                </Text>
                <TextInput
                  style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder, minHeight: 68, textAlignVertical: 'top' }]}
                  placeholder={isParts ? 'e.g. Right side indicator broken, need OEM fitment...' : isServicing ? 'e.g. Prefer synthetic oil, check chain slack...' : 'e.g. Clicking sound when turning key, brake squealing...'}
                  placeholderTextColor="#64748b"
                  multiline
                  value={repairNotes}
                  onChangeText={setRepairNotes}
                />
              </View>
            )}

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary }]}>Vehicle Brand *</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              placeholder="e.g. Honda, Hyundai, Suzuki, BMW"
              placeholderTextColor="#64748b"
              value={vehicleBrand}
              onChangeText={setVehicleBrand}
            />

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 12 }]}>Model Name *</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              placeholder="e.g. City, Creta, Swift, Activa 125"
              placeholderTextColor="#64748b"
              value={vehicleModel}
              onChangeText={setVehicleModel}
            />

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 12 }]}>Registration Number *</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              placeholder="e.g. WB02AK4521, MH12DE9876"
              placeholderTextColor="#64748b"
              autoCapitalize="characters"
              value={vehicleRegNo}
              onChangeText={setVehicleRegNo}
            />

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 12 }]}>Body Color (Optional)</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              placeholder="e.g. Matte Black, Pearl White, Red"
              placeholderTextColor="#64748b"
              value={vehicleColor}
              onChangeText={setVehicleColor}
            />

            {/* Upload Vehicle / Part Photo (Stored in uploads/bookings/vehicles/) */}
            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 16 }]}>
              {isParts ? 'Upload Vehicle / Part Photo (Optional)' : 'Upload Vehicle Photo (Optional)'}
            </Text>
            <View
              style={{
                borderRadius: 14,
                borderWidth: 1,
                borderColor: vehicleImageUri || vehicleImageUrl ? '#30D158' : activeTheme.cardBorder,
                backgroundColor: activeTheme.cardBg,
                padding: 12,
                marginTop: 6,
              }}
            >
              {(vehicleImageUri || vehicleImageUrl) ? (
                <View>
                  <Image
                    source={{ uri: vehicleImageUri || vehicleImageUrl || '' }}
                    style={{ width: '100%', height: 170, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.2)' }}
                    resizeMode="cover"
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {uploadingVehicleImage ? (
                        <ActivityIndicator size="small" color="#30D158" />
                      ) : (
                        <MaterialCommunityIcons name="check-circle" size={16} color="#30D158" />
                      )}
                      <Text style={{ fontSize: 12, color: activeTheme.textSecondary }}>
                        {uploadingVehicleImage
                          ? 'Uploading to bookings/vehicles...'
                          : vehicleImageUrl
                            ? 'Uploaded & ready'
                            : 'Attached (will upload on confirm)'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setVehicleImageUri(null);
                        setVehicleImageBase64(null);
                        setVehicleImageUrl(null);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                        backgroundColor: 'rgba(255, 69, 58, 0.14)',
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#FF453A' }}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[
                    { source: 'camera' as const, label: 'Take Photo', icon: 'camera-outline' as const },
                    { source: 'gallery' as const, label: 'Choose Gallery', icon: 'image-outline' as const },
                  ].map(btn => (
                    <TouchableOpacity
                      key={btn.source}
                      disabled={uploadingVehicleImage}
                      onPress={async () => {
                        let ImagePicker: any = null;
                        try {
                          ImagePicker = require('expo-image-picker');
                        } catch {
                          ImagePicker = null;
                        }
                        if (!ImagePicker || (!ImagePicker.launchImageLibraryAsync && !ImagePicker.launchCameraAsync)) {
                          Alert.alert(
                            'APK Update Required',
                            'Direct camera & gallery image upload requires the updated ServEasy Customer APK.'
                          );
                          return;
                        }
                        try {
                          let result: any;
                          if (btn.source === 'camera') {
                            const { status } = await ImagePicker.requestCameraPermissionsAsync();
                            if (status !== 'granted') {
                              Alert.alert('Permission Denied', 'Camera access is needed to snap your vehicle photo.');
                              return;
                            }
                            result = await ImagePicker.launchCameraAsync({
                              allowsEditing: false,
                              quality: 0.7,
                              base64: true,
                            });
                          } else {
                            if (ImagePicker.getMediaLibraryPermissionsAsync) {
                              const perm = await ImagePicker.getMediaLibraryPermissionsAsync();
                              if (!perm.granted && perm.canAskAgain && ImagePicker.requestMediaLibraryPermissionsAsync) {
                                await ImagePicker.requestMediaLibraryPermissionsAsync();
                              }
                            }
                            result = await ImagePicker.launchImageLibraryAsync({
                              mediaTypes: ImagePicker.MediaTypeOptions ? ImagePicker.MediaTypeOptions.Images : ['images'],
                              allowsEditing: false,
                              quality: 0.7,
                              base64: true,
                            });
                          }
                          if (!result || result.canceled || !result.assets || !result.assets[0]) return;
                          const asset = result.assets[0];
                          setVehicleImageUri(asset.uri || null);
                          setVehicleImageBase64(asset.base64 ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}` : null);
                          setVehicleImageUrl(null);
                          setUploadingVehicleImage(true);
                          const uploaded = await uploadVehicleBookingImageApi(
                            {
                              uri: asset.uri,
                              mimeType: asset.mimeType || 'image/jpeg',
                              fileName: asset.fileName || `vehicle_${Date.now()}.jpg`,
                              base64: asset.base64 || undefined,
                            },
                            currentUser?.id
                          );
                          setUploadingVehicleImage(false);
                          if (uploaded) {
                            setVehicleImageUrl(uploaded);
                          }
                        } catch (err) {
                          setUploadingVehicleImage(false);
                          Alert.alert('Upload Failed', 'Could not select vehicle image. You can still continue.');
                        }
                      }}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        paddingVertical: 14,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderStyle: 'dashed',
                        borderColor: '#30D158',
                        backgroundColor: 'rgba(48, 209, 88, 0.08)',
                      }}
                    >
                      <MaterialCommunityIcons name={btn.icon} size={18} color="#30D158" />
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#30D158' }}>{btn.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

        {/* ========================================================
            STEP 7: ADDONS / EXTRAS
            ======================================================== */}
        {currentStep === 7 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              {modeCfg.step7Title}
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              {modeCfg.step7Desc}
            </Text>

            {availableAddons.length === 0 ? (
              <View style={{
                padding: 32,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: activeTheme.cardBg,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: activeTheme.cardBorder,
                marginTop: 12,
              }}>
                <MaterialCommunityIcons name="layers-off-outline" size={42} color="#64748b" />
                <Text style={{
                  color: activeTheme.textSecondary,
                  fontSize: 14,
                  fontWeight: '500',
                  marginTop: 12,
                  textAlign: 'center',
                  fontStyle: 'italic',
                }}>
                  No additional small services/addons available for this plan.
                </Text>
              </View>
            ) : (
              availableAddons.map(addon => {
                const isSelected = selectedAddonIds.includes(addon.id);
                return (
                  <TouchableOpacity
                    key={addon.id}
                    onPress={() => {
                      setSelectedAddonIds(prev =>
                        prev.includes(addon.id) ? prev.filter(x => x !== addon.id) : [...prev, addon.id]
                      );
                    }}
                    style={[
                      styles.addonCard,
                      {
                        backgroundColor: isSelected ? 'rgba(48, 209, 88, 0.12)' : activeTheme.cardBg,
                        borderColor: isSelected ? '#30D158' : activeTheme.cardBorder,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={addon.icon || 'shield-plus'}
                      size={24}
                      color={isSelected ? '#30D158' : activeTheme.textSecondary}
                      style={{ marginTop: 2 }}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={[styles.addonName, { color: activeTheme.textPrimary }]}>{addon.name}</Text>
                        <Text style={styles.addonPrice}>+₹{addon.price}</Text>
                      </View>
                      <Text style={[styles.addonDesc, { color: activeTheme.textSecondary }]}>
                        {addon.description}
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name={isSelected ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                      size={22}
                      color={isSelected ? '#30D158' : '#64748b'}
                    />
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {/* ========================================================
            STEP 8: CUSTOMER INFORMATION
            ======================================================== */}
        {currentStep === 8 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Customer Information
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              Provide contact coordinates for booking tracking and updates.
            </Text>

            {currentUser?.isLoggedIn && (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: 'rgba(48, 209, 88, 0.12)',
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 8,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: 'rgba(48, 209, 88, 0.25)',
              }}>
                <MaterialCommunityIcons name="account-check" size={18} color="#30D158" />
                <Text style={{ color: '#30D158', fontSize: 12, fontWeight: '600', flex: 1 }}>
                  {customerPhone && !customerPhone.includes('@')
                    ? `Auto-filled from your verified profile (${customerPhone})`
                    : `Profile verified (${currentUser.email || (currentUser.identity && currentUser.identity.includes('@') ? currentUser.identity : 'Customer')}). Please enter your mobile number below.`}
                </Text>
              </View>
            )}

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary }]}>Full Name *</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Your full name"
              placeholderTextColor="#64748b"
            />

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 12 }]}>Primary Phone Number *</Text>
            <TextInput
              style={[
                styles.inputField,
                { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder },
                (customerPhone.includes('@') || (!customerPhone.trim() && currentStep === 8)) && { borderColor: '#FF9F0A' }
              ]}
              keyboardType="phone-pad"
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor="#64748b"
              value={customerPhone}
              onChangeText={setCustomerPhone}
              editable={true}
              maxLength={15}
            />
            {(!customerPhone.trim() || customerPhone.includes('@') || !/^\d{10,12}$/.test(customerPhone.replace(/[\s\-+()]/g, ''))) && (
              <Text style={{ fontSize: 11, color: '#FF9F0A', marginTop: 4, fontWeight: '500' }}>
                * Valid 10-digit mobile number required to proceed to next step
              </Text>
            )}

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 12 }]}>Alternative Mobile (Optional)</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              keyboardType="phone-pad"
              placeholder="+91 XXXXX XXXXX"
              placeholderTextColor="#64748b"
              value={customerAltPhone}
              onChangeText={setCustomerAltPhone}
            />

            <Text style={[styles.inputLabel, { color: activeTheme.textPrimary, marginTop: 12 }]}>Email Receipt (Optional)</Text>
            <TextInput
              style={[styles.inputField, { color: activeTheme.textPrimary, borderColor: activeTheme.cardBorder }]}
              keyboardType="email-address"
              value={customerEmail}
              onChangeText={setCustomerEmail}
            />
          </View>
        )}

        {/* ========================================================
            STEP 9: ORDER SUMMARY
            ======================================================== */}
        {currentStep === 9 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Order Summary
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              Double-check your service details and bill breakdown.
            </Text>

            <View style={[styles.summaryBox, { backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}>
              <Text style={styles.summarySectionTitle}>Vehicle & Location</Text>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Vehicle</Text>
                <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]}>
                  {vehicleType} • {vehicleBrand} {vehicleModel}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Reg Number</Text>
                <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]}>{vehicleRegNo}</Text>
              </View>
              {needsFaultOrPartSection && (
                <>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>
                      {isParts ? 'Part Category' : isServicing ? 'Servicing Focus' : 'Issue Category'}
                    </Text>
                    <Text style={[styles.sumVal, { color: '#FF9F0A' }]}>{issueCategory || modeCfg.headerDefaultTitle}</Text>
                  </View>
                  {isParts && (
                    <View style={styles.summaryRow}>
                      <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Part Option</Text>
                      <Text style={[styles.sumVal, { color: '#30D158' }]}>
                        {partSource === 'customer_owned' ? 'Own Part (Replace Only)' : 'Buy Part + Replace'}
                        {partName.trim() ? ` (${partName.trim()})` : ''}
                      </Text>
                    </View>
                  )}
                  {isRepair && (
                    <View style={styles.summaryRow}>
                      <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Condition</Text>
                      <Text style={[styles.sumVal, { color: isBreakdown ? '#FF453A' : '#30D158' }]}>
                        {isBreakdown ? 'Breakdown (Non-Drivable)' : 'Drivable'}
                      </Text>
                    </View>
                  )}
                </>
              )}
              {(vehicleImageUri || vehicleImageUrl) && (
                <View style={{ marginTop: 10, marginBottom: 6 }}>
                  <Text style={[styles.sumLabel, { color: activeTheme.textSecondary, marginBottom: 6 }]}>Vehicle Photo</Text>
                  <Image
                    source={{ uri: vehicleImageUri || vehicleImageUrl || '' }}
                    style={{ width: '100%', height: 130, borderRadius: 10 }}
                    resizeMode="cover"
                  />
                </View>
              )}
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Location Mode</Text>
                <Text style={[styles.sumVal, { color: '#30D158' }]}>
                  {locationOption === 'doorstep' ? modeCfg.doorstepTitle : modeCfg.centerTitle}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Address</Text>
                <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]} numberOfLines={2}>
                  {customAddress}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Schedule</Text>
                <Text style={[styles.sumVal, { color: '#0084FF' }]}>
                  {scheduleDate} • {selectedSlot}
                </Text>
              </View>

              <View style={styles.divider} />

              <Text style={styles.summarySectionTitle}>Service Plan & Provider</Text>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Dispatch Mode</Text>
                <Text style={[styles.sumVal, { color: isBroadcastMode ? '#30D158' : activeTheme.textPrimary }]}>
                  {isBroadcastMode
                    ? `All Available (${activeProviders.length} Providers • First Accept Wins)`
                    : (selectedProvider?.businessName || 'Provider')}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>{selectedPackage?.name}</Text>
                <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]}>₹{packagePrice}</Text>
              </View>

              {selectedAddonIds.map(id => {
                const add = availableAddons.find(a => a.id === id);
                if (!add) return null;
                return (
                  <View key={id} style={styles.summaryRow}>
                    <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>+ {add.name}</Text>
                    <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]}>₹{add.price}</Text>
                  </View>
                );
              })}

              <View style={styles.divider} />

              <Text style={styles.summarySectionTitle}>Bill Breakdown</Text>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>Service Provider Amount</Text>
                <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]}>₹{subtotal.toFixed(2)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.sumLabel, { color: activeTheme.textSecondary }]}>
                  Platform Charge {platformFeeSetting.type === 'percentage' && isVehicleFeeInScope ? `(${platformFeeSetting.amount}%)` : ''}
                </Text>
                <Text style={[styles.sumVal, { color: activeTheme.textPrimary }]}>+₹{convenienceFee.toFixed(2)}</Text>
              </View>
              <View style={[styles.summaryRow, { marginTop: 8 }]}>
                <Text style={[styles.sumTotalLabel, { color: activeTheme.textPrimary }]}>Total Amount (Paid by Customer)</Text>
                <Text style={styles.sumTotalVal}>₹{totalAmount.toFixed(2)}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ========================================================
            STEP 10: PROVIDER ACCEPTANCE RADAR (30s LIVE + ACTIONS)
            ======================================================== */}
        {currentStep === 10 && (() => {
          const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
          const secs = String(elapsedSeconds % 60).padStart(2, '0');
          const formattedTimer = `${mins}:${secs}`;
          const liveRemaining = Math.max(0, LIVE_RADAR_TIMEOUT_SEC - elapsedSeconds);
          const remainingSecsLabel = String(liveRemaining).padStart(2, '0');

          const isAccepted = radarStatus === 'accepted';
          const isFailed = radarStatus === 'rejected' || radarStatus === 'cancelled';
          const isTimedOut = radarStatus === 'timeout';

          const statusAccent = isAccepted
            ? '#30D158'
            : isFailed
            ? '#FF453A'
            : isTimedOut
            ? '#FF9F0A'
            : '#0084FF';

          const statusRingBg = isAccepted
            ? 'rgba(48, 209, 88, 0.12)'
            : isFailed
            ? 'rgba(255, 69, 58, 0.12)'
            : isTimedOut
            ? 'rgba(255, 159, 10, 0.12)'
            : activeTheme.inputBg;

          const statusBadgeBg = isAccepted
            ? 'rgba(48, 209, 88, 0.2)'
            : isFailed
            ? 'rgba(255, 69, 58, 0.2)'
            : isTimedOut
            ? 'rgba(255, 159, 10, 0.2)'
            : 'rgba(0, 132, 255, 0.18)';

          const totalCustomMins = computeAwaitingMinutes();
          const previewDeadlineDate = new Date(Date.now() + Math.max(1, totalCustomMins) * 60000);
          const customDeadlineLabel = previewDeadlineDate.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          });
          const scheduledDeadline = getScheduledDeadlinePreview();
          const modalBg = theme === 'dark' ? '#121621' : '#FFFFFF';
          const modalSurface = theme === 'dark' ? '#1B2130' : '#F3F5FA';
          const modalBorder = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)';

          return (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
                Provider Acceptance
              </Text>
              <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
                {isAccepted ? (
                  <>
                    Accepted by{' '}
                    <Text style={{ fontWeight: '700', color: '#30D158' }}>
                      {acceptedWinnerName || selectedProvider?.businessName || 'your provider'}
                    </Text>
                    {acceptedFinalAmount !== null ? ` • Final Total ₹${acceptedFinalAmount.toFixed(2)}` : ''}.
                  </>
                ) : isBroadcastMode ? (
                  <>
                    Broadcasting to{' '}
                    <Text style={{ fontWeight: '700', color: '#30D158' }}>
                      {activeProviders.length} available provider{activeProviders.length > 1 ? 's' : ''}
                    </Text>{' '}
                    — whoever accepts first confirms your booking.
                  </>
                ) : (
                  <>
                    We have sent your request to{' '}
                    <Text style={{ fontWeight: '700', color: '#0084FF' }}>
                      {selectedProvider?.businessName || 'the provider'}
                    </Text>{' '}
                    — waiting for confirmation.
                  </>
                )}
              </Text>

              <View style={[styles.radarContainer, { backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}>
                {/* Radar Circles */}
                <View style={styles.radarCircleWrapper}>
                  <Animated.View
                    style={[
                      styles.radarPulseRing,
                      {
                        borderColor: `${statusAccent}66`,
                        transform: [{ scale: radarPulseAnim }],
                      },
                    ]}
                  />
                  {radarStatus === 'searching' && (
                    <Animated.View
                      style={[
                        styles.radarScanLine,
                        {
                          backgroundColor: '#0084FF',
                          transform: [{ rotate: spinInterpolation }],
                        },
                      ]}
                    />
                  )}
                  <View
                    style={[
                      styles.radarCenterHub,
                      {
                        borderColor: statusAccent,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={
                        isAccepted
                          ? 'check-circle'
                          : isFailed
                          ? 'close-circle'
                          : isTimedOut
                          ? 'timer-off-outline'
                          : 'radio-tower'
                      }
                      size={30}
                      color={statusAccent}
                    />
                  </View>
                </View>

                {/* Provider Live Preview Card */}
                <View
                  style={[
                    styles.radarProviderPreviewCard,
                    {
                      backgroundColor: statusRingBg,
                      borderColor: radarStatus === 'searching' ? activeTheme.cardBorder : statusAccent,
                    },
                  ]}
                >
                  <View style={styles.provAvatar}>
                    <Text style={styles.provAvatarText}>
                      {(isAccepted && acceptedWinnerName)
                        ? acceptedWinnerName.charAt(0).toUpperCase()
                        : isBroadcastMode
                        ? String(activeProviders.length)
                        : (selectedProvider?.avatar || selectedProvider?.businessName?.charAt(0) || 'P')}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.previewProvName, { color: activeTheme.textPrimary }]}>
                      {isAccepted && acceptedWinnerName
                        ? acceptedWinnerName
                        : isBroadcastMode
                        ? `All Available Providers (${activeProviders.length})`
                        : selectedProvider?.businessName}
                    </Text>
                    <Text style={[styles.previewProvService, { color: activeTheme.textSecondary }]}>
                      {vehicleType} • {selectedPackage?.name}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.radarLiveBadge,
                      { backgroundColor: statusBadgeBg },
                    ]}
                  >
                    <View
                      style={[
                        styles.radarPingDot,
                        { backgroundColor: statusAccent },
                      ]}
                    />
                    <Text
                      style={[
                        styles.radarLiveBadgeText,
                        { color: statusAccent },
                      ]}
                    >
                      {isAccepted
                        ? 'Accepted'
                        : radarStatus === 'rejected'
                        ? 'Declined'
                        : radarStatus === 'cancelled'
                        ? 'Cancelled'
                        : isTimedOut
                        ? 'Timed Out'
                        : 'Connecting...'}
                    </Text>
                  </View>
                </View>

                {/* Waiting Elapsed Timer (No countdown / pause clutter) */}
                <View style={styles.radarTimerBox}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color={statusAccent} />
                  <Text style={[styles.radarTimerText, { color: activeTheme.textSecondary }]}>
                    Waiting elapsed:{' '}
                    <Text style={{ fontWeight: '800', color: activeTheme.textPrimary }}>
                      {formattedTimer}
                    </Text>
                  </Text>
                </View>

                {/* Status Heading & Description */}
                <Text style={[styles.radarStatusHeading, { color: activeTheme.textPrimary }]}>
                  {isAccepted
                    ? 'Request Accepted!'
                    : radarStatus === 'rejected'
                    ? 'Request Declined'
                    : radarStatus === 'cancelled'
                    ? 'Booking Cancelled'
                    : isTimedOut
                    ? 'Awaiting Action'
                    : 'Awaiting Provider Response...'}
                </Text>
                <Text style={[styles.radarStatusSub, { color: activeTheme.textSecondary }]}>
                  {isAccepted
                    ? `${acceptedWinnerName || selectedProvider?.businessName || 'Your provider'} has accepted your booking! Tap Continue to view/confirm payment details.`
                    : radarStatus === 'rejected'
                    ? `${isBroadcastMode ? 'No providers accepted your request for' : `${selectedProvider?.businessName || 'The provider'} is currently unavailable for`} this time slot.`
                    : radarStatus === 'cancelled'
                    ? 'This booking request has been cancelled.'
                    : isTimedOut
                    ? 'Providers have not responded yet. Retry sending the request, keep it awaiting offline, switch provider, or cancel.'
                    : isBroadcastMode
                    ? `All ${activeProviders.length} eligible providers were notified simultaneously. Whoever accepts first wins your booking.`
                    : 'The service provider has been instantly notified of your request and schedule.'}
                </Text>

                {/* LIVE 0–30s CONTROLS: Cancel always works; Awaiting faded/disabled until 30s (no countdown label) */}
                {radarStatus === 'searching' && (
                  <View style={{ width: '100%', flexDirection: 'row', gap: 10, marginTop: 18 }}>
                    <TouchableOpacity
                      onPress={handleCancelLiveBooking}
                      disabled={actionBusy !== null}
                      style={{
                        flex: 1,
                        paddingVertical: 11,
                        paddingHorizontal: 10,
                        borderRadius: 12,
                        backgroundColor: 'rgba(255, 69, 58, 0.14)',
                        borderWidth: 1,
                        borderColor: '#FF453A',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      {actionBusy === 'cancel' ? (
                        <ActivityIndicator size="small" color="#FF453A" />
                      ) : (
                        <>
                          <MaterialCommunityIcons name="close-circle-outline" size={16} color="#FF453A" />
                          <Text style={{ color: '#FF453A', fontWeight: '700', fontSize: 12 }}>
                            Cancel Booking
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={true}
                      style={{
                        flex: 1,
                        paddingVertical: 11,
                        paddingHorizontal: 10,
                        borderRadius: 12,
                        backgroundColor: activeTheme.inputBg,
                        borderWidth: 1,
                        borderColor: activeTheme.cardBorder,
                        opacity: 0.42,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <MaterialCommunityIcons name="timer-sand" size={16} color={activeTheme.textSecondary} />
                      <Text style={{ color: activeTheme.textSecondary, fontWeight: '700', fontSize: 12 }}>
                        Keep Awaiting
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* AFTER 30s TIMEOUT: 4 WORKABLE ACTIONS */}
                {isTimedOut && (
                  <View style={{ width: '100%', gap: 10, marginTop: 18 }}>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={handleReapplyLiveBooking}
                        disabled={actionBusy !== null}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 10,
                          borderRadius: 12,
                          backgroundColor: 'rgba(48, 209, 88, 0.16)',
                          borderWidth: 1,
                          borderColor: '#30D158',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                        }}
                      >
                        {actionBusy === 'reapply' ? (
                          <ActivityIndicator size="small" color="#30D158" />
                        ) : (
                          <>
                            <MaterialCommunityIcons name="refresh" size={16} color="#30D158" />
                            <Text style={{ color: '#30D158', fontWeight: '700', fontSize: 12 }}>
                              Retry Live Request
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => setAwaitingModalVisible(true)}
                        disabled={actionBusy !== null}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 10,
                          borderRadius: 12,
                          backgroundColor: 'rgba(255, 159, 10, 0.16)',
                          borderWidth: 1,
                          borderColor: '#FF9F0A',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                        }}
                      >
                        <MaterialCommunityIcons name="timer-outline" size={16} color="#FF9F0A" />
                        <Text style={{ color: '#FF9F0A', fontWeight: '700', fontSize: 12 }}>
                          Keep Request Awaiting
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={handleSwitchProviderFromRadar}
                        disabled={actionBusy !== null}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 10,
                          borderRadius: 12,
                          backgroundColor: 'rgba(0, 132, 255, 0.15)',
                          borderWidth: 1,
                          borderColor: '#0084FF',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                        }}
                      >
                        {actionBusy === 'switch' ? (
                          <ActivityIndicator size="small" color="#0084FF" />
                        ) : (
                          <>
                            <MaterialCommunityIcons name="swap-horizontal" size={16} color="#0084FF" />
                            <Text style={{ color: '#0084FF', fontWeight: '700', fontSize: 12 }}>
                              Switch Provider
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleCancelLiveBooking}
                        disabled={actionBusy !== null}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 10,
                          borderRadius: 12,
                          backgroundColor: 'rgba(255, 69, 58, 0.14)',
                          borderWidth: 1,
                          borderColor: '#FF453A',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                        }}
                      >
                        {actionBusy === 'cancel' ? (
                          <ActivityIndicator size="small" color="#FF453A" />
                        ) : (
                          <>
                            <MaterialCommunityIcons name="close-circle-outline" size={16} color="#FF453A" />
                            <Text style={{ color: '#FF453A', fontWeight: '700', fontSize: 12 }}>
                              Cancel Booking
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {isFailed && (
                  <TouchableOpacity
                    onPress={handleSwitchProviderFromRadar}
                    disabled={actionBusy !== null}
                    style={{
                      marginTop: 16,
                      paddingHorizontal: 18,
                      paddingVertical: 10,
                      borderRadius: 12,
                      backgroundColor: 'rgba(0, 132, 255, 0.15)',
                      borderWidth: 1,
                      borderColor: '#0084FF',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <MaterialCommunityIcons name="swap-horizontal" size={16} color="#0084FF" />
                    <Text style={{ color: '#0084FF', fontWeight: '700', fontSize: 13 }}>
                      Switch Provider
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* PRETTY SOLID AWAITING COUNTDOWN MODAL */}
              <Modal
                transparent
                visible={awaitingModalVisible}
                animationType="fade"
                onRequestClose={() => setAwaitingModalVisible(false)}
              >
                <KeyboardView style={{
                  flex: 1,
                  backgroundColor: 'rgba(5, 8, 16, 0.82)',
                }}>
                  <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{
                      flexGrow: 1,
                      justifyContent: 'center',
                      alignItems: 'center',
                      padding: 18,
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                  >
                  <View style={{
                    width: '100%',
                    maxWidth: 400,
                    backgroundColor: modalBg,
                    borderWidth: 1,
                    borderColor: modalBorder,
                    borderRadius: 24,
                    padding: 22,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 14 },
                    shadowOpacity: 0.45,
                    shadowRadius: 24,
                    elevation: 16,
                  }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                        <View style={{
                          width: 44,
                          height: 44,
                          borderRadius: 14,
                          backgroundColor: 'rgba(255, 159, 10, 0.16)',
                          borderWidth: 1,
                          borderColor: 'rgba(255, 159, 10, 0.4)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <MaterialCommunityIcons name="timer-cog-outline" size={22} color="#FF9F0A" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 17, fontWeight: '800', color: activeTheme.textPrimary }}>
                            Keep Request Awaiting
                          </Text>
                          <Text style={{ fontSize: 11.5, color: activeTheme.textSecondary, marginTop: 1 }}>
                            To {selectedProvider?.businessName || 'Service Provider'}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => setAwaitingModalVisible(false)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: modalSurface,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MaterialCommunityIcons name="close" size={18} color={activeTheme.textSecondary} />
                      </TouchableOpacity>
                    </View>

                    <Text style={{ fontSize: 12.5, color: activeTheme.textSecondary, lineHeight: 18, marginBottom: 14 }}>
                      Keep your request pending offline. Pick how long to wait before it automatically cancels:
                    </Text>

                    {/* Preset Duration Chips */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                      {[
                        { label: '15 min', mins: 15 },
                        { label: '30 min', mins: 30 },
                        { label: '1 hr', mins: 60 },
                        { label: '2 hrs', mins: 120 },
                        { label: 'Custom', mins: -1 },
                      ].map(opt => {
                        const active = awaitingPresetMinutes === opt.mins;
                        return (
                          <TouchableOpacity
                            key={opt.label}
                            onPress={() => setAwaitingPresetMinutes(opt.mins)}
                            style={{
                              paddingHorizontal: 14,
                              paddingVertical: 9,
                              borderRadius: 12,
                              borderWidth: 1.5,
                              borderColor: active ? '#FF9F0A' : modalBorder,
                              backgroundColor: active ? 'rgba(255, 159, 10, 0.20)' : modalSurface,
                            }}
                          >
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: active ? '#FF9F0A' : activeTheme.textPrimary }}>
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Custom Hours + Minutes Input */}
                    {awaitingPresetMinutes === -1 && (
                      <View style={{
                        flexDirection: 'row',
                        gap: 10,
                        marginBottom: 14,
                        backgroundColor: modalSurface,
                        padding: 12,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: modalBorder,
                      }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: activeTheme.textSecondary, marginBottom: 5 }}>
                            Hours
                          </Text>
                          <TextInput
                            value={customHoursInput}
                            onChangeText={t => setCustomHoursInput(t.replace(/[^0-9]/g, ''))}
                            keyboardType="number-pad"
                            placeholder="0"
                            placeholderTextColor={activeTheme.textSecondary}
                            style={{
                              backgroundColor: modalBg,
                              borderWidth: 1,
                              borderColor: modalBorder,
                              borderRadius: 10,
                              paddingHorizontal: 12,
                              paddingVertical: 9,
                              color: activeTheme.textPrimary,
                              fontWeight: '700',
                              fontSize: 14,
                            }}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: activeTheme.textSecondary, marginBottom: 5 }}>
                            Minutes
                          </Text>
                          <TextInput
                            value={customMinutesInput}
                            onChangeText={t => setCustomMinutesInput(t.replace(/[^0-9]/g, ''))}
                            keyboardType="number-pad"
                            placeholder="45"
                            placeholderTextColor={activeTheme.textSecondary}
                            style={{
                              backgroundColor: modalBg,
                              borderWidth: 1,
                              borderColor: modalBorder,
                              borderRadius: 10,
                              paddingHorizontal: 12,
                              paddingVertical: 9,
                              color: activeTheme.textPrimary,
                              fontWeight: '700',
                              fontSize: 14,
                            }}
                          />
                        </View>
                      </View>
                    )}

                    {/* Auto-cancel Preview Box */}
                    <View style={{
                      backgroundColor: modalSurface,
                      borderWidth: 1,
                      borderColor: 'rgba(255, 159, 10, 0.32)',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}>
                      <MaterialCommunityIcons name="calendar-clock" size={18} color="#FF9F0A" />
                      <Text style={{ flex: 1, fontSize: 12, color: activeTheme.textPrimary, lineHeight: 17 }}>
                        Auto-cancels if not approved by{' '}
                        <Text style={{ fontWeight: '800', color: '#FF9F0A' }}>{customDeadlineLabel}</Text>
                      </Text>
                    </View>

                    {/* Primary: Set Custom/Preset Countdown */}
                    <TouchableOpacity
                      onPress={() => handleConfirmAwaitingTimer('countdown')}
                      disabled={actionBusy !== null}
                      style={{
                        borderRadius: 14,
                        overflow: 'hidden',
                        marginBottom: 10,
                      }}
                    >
                      <LinearGradient
                        colors={['#FF9F0A', '#FF7A00']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{
                          paddingVertical: 14,
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                          gap: 8,
                        }}
                      >
                        {actionBusy === 'awaiting' ? (
                          <ActivityIndicator size="small" color="#000" />
                        ) : (
                          <>
                            <MaterialCommunityIcons name="check-circle-outline" size={18} color="#000" />
                            <Text style={{ color: '#000', fontWeight: '800', fontSize: 13.5 }}>
                              Confirm Timer & Keep Awaiting
                            </Text>
                          </>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>

                    {/* Secondary: Skip Countdown (Auto-cancel after scheduled booking date & time) */}
                    <TouchableOpacity
                      onPress={() => handleConfirmAwaitingTimer('scheduled')}
                      disabled={actionBusy !== null || !scheduledDeadline.isFuture}
                      style={{
                        backgroundColor: modalSurface,
                        borderWidth: 1.5,
                        borderColor: scheduledDeadline.isFuture ? '#0084FF' : modalBorder,
                        borderRadius: 14,
                        paddingVertical: 13,
                        paddingHorizontal: 12,
                        alignItems: 'center',
                        opacity: scheduledDeadline.isFuture ? 1 : 0.45,
                      }}
                    >
                      <Text style={{ color: scheduledDeadline.isFuture ? '#0084FF' : activeTheme.textSecondary, fontWeight: '700', fontSize: 12.5, textAlign: 'center', lineHeight: 18 }}>
                        {scheduledDeadline.isFuture
                          ? `Skip Timer • Auto-Cancel After Slot (${scheduledDeadline.label})`
                          : `Booking Time Passed (${scheduledDeadline.label}) — Set Timer Above`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  </ScrollView>
                </KeyboardView>
              </Modal>

              {/* PRETTY SOLID CANCEL BOOKING MODAL */}
              <Modal
                transparent
                visible={cancelModalVisible}
                animationType="fade"
                onRequestClose={() => setCancelModalVisible(false)}
              >
                <View style={{
                  flex: 1,
                  backgroundColor: 'rgba(5, 8, 16, 0.82)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 20,
                }}>
                  <View style={{
                    width: '100%',
                    maxWidth: 380,
                    backgroundColor: modalBg,
                    borderWidth: 1,
                    borderColor: modalBorder,
                    borderRadius: 24,
                    padding: 22,
                    alignItems: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 14 },
                    shadowOpacity: 0.45,
                    shadowRadius: 24,
                    elevation: 16,
                  }}>
                    <View style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      backgroundColor: 'rgba(255, 69, 58, 0.14)',
                      borderWidth: 1.5,
                      borderColor: 'rgba(255, 69, 58, 0.45)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}>
                      <MaterialCommunityIcons name="close-circle-outline" size={32} color="#FF453A" />
                    </View>

                    <Text style={{ fontSize: 18, fontWeight: '800', color: activeTheme.textPrimary, textAlign: 'center', marginBottom: 6 }}>
                      Cancel Booking Request?
                    </Text>
                    <Text style={{ fontSize: 13, color: activeTheme.textSecondary, textAlign: 'center', lineHeight: 19, marginBottom: 16 }}>
                      Cancel your request with{' '}
                      <Text style={{ fontWeight: '700', color: activeTheme.textPrimary }}>
                        {selectedProvider?.businessName || 'this provider'}
                      </Text>
                      {' '}and choose another provider? Your details stay saved.
                    </Text>

                    <View style={{
                      width: '100%',
                      backgroundColor: modalSurface,
                      borderWidth: 1,
                      borderColor: modalBorder,
                      borderRadius: 14,
                      padding: 12,
                      marginBottom: 18,
                      gap: 4,
                    }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: activeTheme.textPrimary }}>
                        {vehicleType} • {selectedPackage?.name || 'Service'}
                      </Text>
                      <Text style={{ fontSize: 12, color: activeTheme.textSecondary }}>
                        {scheduleDate} • {selectedSlot}
                      </Text>
                    </View>

                    <View style={{ width: '100%', flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => setCancelModalVisible(false)}
                        disabled={actionBusy === 'cancel'}
                        style={{
                          flex: 1,
                          backgroundColor: modalSurface,
                          borderWidth: 1,
                          borderColor: modalBorder,
                          borderRadius: 14,
                          paddingVertical: 13,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', fontSize: 13.5 }}>
                          Keep Request
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={confirmCancelLiveBooking}
                        disabled={actionBusy === 'cancel'}
                        style={{
                          flex: 1,
                          borderRadius: 14,
                          overflow: 'hidden',
                        }}
                      >
                        <LinearGradient
                          colors={['#FF453A', '#D70015']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={{
                            paddingVertical: 13,
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                            gap: 6,
                          }}
                        >
                          {actionBusy === 'cancel' ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <>
                              <MaterialCommunityIcons name="check" size={16} color="#fff" />
                              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13.5 }}>
                                Yes, Cancel
                              </Text>
                            </>
                          )}
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </Modal>

              {/* PRETTY SOLID RESULT / FEEDBACK MODAL (REPLACES NATIVE ALERT + AUTO-OPENS HOME) */}
              <Modal
                transparent
                visible={resultModal.visible}
                animationType="fade"
                onRequestClose={() => {
                  if (resultModal.redirectingHome) {
                    goHomeWithCleanWizard();
                  } else {
                    setResultModal(prev => ({ ...prev, visible: false }));
                  }
                }}
              >
                <View style={{
                  flex: 1,
                  backgroundColor: 'rgba(5, 8, 16, 0.84)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 22,
                }}>
                  <View style={{
                    width: '100%',
                    maxWidth: 380,
                    backgroundColor: modalBg,
                    borderWidth: 1,
                    borderColor: modalBorder,
                    borderRadius: 24,
                    padding: 24,
                    alignItems: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 14 },
                    shadowOpacity: 0.45,
                    shadowRadius: 24,
                    elevation: 18,
                  }}>
                    <View style={{
                      width: 62,
                      height: 62,
                      borderRadius: 31,
                      backgroundColor:
                        resultModal.variant === 'awaiting'
                          ? 'rgba(48, 209, 88, 0.16)'
                          : resultModal.variant === 'cancelled'
                          ? 'rgba(255, 159, 10, 0.16)'
                          : 'rgba(255, 69, 58, 0.16)',
                      borderWidth: 1.5,
                      borderColor:
                        resultModal.variant === 'awaiting'
                          ? '#30D158'
                          : resultModal.variant === 'cancelled'
                          ? '#FF9F0A'
                          : '#FF453A',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}>
                      <MaterialCommunityIcons
                        name={
                          resultModal.variant === 'awaiting'
                            ? 'check-circle-outline'
                            : resultModal.variant === 'cancelled'
                            ? 'close-circle-outline'
                            : 'alert-circle-outline'
                        }
                        size={34}
                        color={
                          resultModal.variant === 'awaiting'
                            ? '#30D158'
                            : resultModal.variant === 'cancelled'
                            ? '#FF9F0A'
                            : '#FF453A'
                        }
                      />
                    </View>

                    <Text style={{ fontSize: 18.5, fontWeight: '800', color: activeTheme.textPrimary, textAlign: 'center', marginBottom: 6 }}>
                      {resultModal.title}
                    </Text>

                    {!!resultModal.badgeText && (
                      <View style={{
                        backgroundColor: modalSurface,
                        borderWidth: 1,
                        borderColor: modalBorder,
                        borderRadius: 999,
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        marginBottom: 10,
                      }}>
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0084FF' }}>
                          {resultModal.badgeText}
                        </Text>
                      </View>
                    )}

                    <Text style={{ fontSize: 13, color: activeTheme.textSecondary, textAlign: 'center', lineHeight: 19, marginBottom: 18 }}>
                      {resultModal.message}
                    </Text>

                    {resultModal.redirectingHome && (
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 14,
                        backgroundColor: modalSurface,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 12,
                      }}>
                        <ActivityIndicator size="small" color="#30D158" />
                        <Text style={{ fontSize: 12, fontWeight: '600', color: activeTheme.textSecondary }}>
                          Opening Home page automatically...
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => {
                        if (resultModal.redirectingHome) {
                          goHomeWithCleanWizard();
                        } else {
                          setResultModal(prev => ({ ...prev, visible: false }));
                        }
                      }}
                      style={{ width: '100%', borderRadius: 14, overflow: 'hidden' }}
                    >
                      <LinearGradient
                        colors={
                          resultModal.variant === 'error'
                            ? ['#FF453A', '#D70015']
                            : ['#30D158', '#0084FF']
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{
                          paddingVertical: 13.5,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>
                          {resultModal.redirectingHome ? 'Go to Home Now' : 'OK'}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>
            </View>
          );
        })()}

        {/* ========================================================
            STEP 11: PAYMENT ON COMPLETION
            ======================================================== */}
        {currentStep === 11 && (
          <View style={styles.stepContainer}>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              Pay After Service Completion
            </Text>
            <Text style={[styles.stepDesc, { color: activeTheme.textSecondary }]}>
              Amount Payable on Completion: ₹{(acceptedFinalAmount ?? totalAmount).toFixed(2)}
              {isBroadcastMode && acceptedWinnerName ? ` (${acceptedWinnerName})` : ''}
            </Text>

            <View style={styles.payMethodsGrid}>
              <TouchableOpacity
                onPress={() => setPaymentMethod('COD')}
                activeOpacity={0.9}
                style={[
                  styles.payCard,
                  {
                    backgroundColor: 'rgba(48, 209, 88, 0.12)',
                    borderColor: '#30D158',
                  },
                ]}
              >
                <MaterialCommunityIcons name="cash-multiple" size={28} color="#30D158" />
                <Text style={[styles.payTitle, { color: activeTheme.textPrimary }]}>Pay on Completion (Cash / UPI / Online)</Text>
                <Text style={[styles.payDesc, { color: activeTheme.textSecondary }]}>
                  {modeCfg.payDesc}
                </Text>
              </TouchableOpacity>

              <View
                style={[
                  styles.payCard,
                  {
                    backgroundColor: 'rgba(0, 132, 255, 0.08)',
                    borderColor: 'rgba(0, 132, 255, 0.35)',
                  },
                ]}
              >
                <MaterialCommunityIcons name="shield-check" size={24} color="#0084FF" />
                <Text style={[styles.payTitle, { color: activeTheme.textPrimary, fontSize: 14 }]}>No Advance Payment Required</Text>
                <Text style={[styles.payDesc, { color: activeTheme.textSecondary }]}>
                  Online payment is unlocked only after the provider marks your service as completed, keeping you 100% protected if a service is cancelled or fails.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ========================================================
            STEP 12: BOOKING CONFIRMATION & LIVE TRACKER
            ======================================================== */}
        {currentStep === 12 && (
          <View style={styles.stepContainer}>
            <View style={styles.successIconBadge}>
              <MaterialCommunityIcons name="check-circle" size={54} color="#30D158" />
            </View>
            <Text style={[styles.successHeading, { color: activeTheme.textPrimary }]}>
              Booking Confirmed!
            </Text>
            <Text style={[styles.successSub, { color: activeTheme.textSecondary }]}>
              {modeCfg.confirmDesc}
            </Text>

            <View style={[styles.bookingRefCard, { backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}>
              <Text style={styles.bookingRefLabel}>BOOKING REFERENCE NUMBER</Text>
              <Text style={styles.bookingRefNumber}>{confirmedBookingId || 'SRV-20261026-98421'}</Text>

              <View style={styles.trackerStepper}>
                {(isParts
                  ? [
                      { label: 'Booking Confirmed', done: true, active: false, time: 'Just now' },
                      { label: 'Specialist Dispatched', done: true, active: false, time: 'Scheduled for ' + selectedSlot },
                      { label: partSource === 'customer_owned' ? 'Own Part Inspection' : 'Spare Part Verification', done: false, active: true, time: 'Pending arrival' },
                      { label: 'Part Replaced & Fitted', done: false, active: false, time: '--' },
                      { label: 'Tested & Signed Off', done: false, active: false, time: '--' },
                    ]
                  : isServicing
                    ? [
                        { label: 'Booking Confirmed', done: true, active: false, time: 'Just now' },
                        { label: 'Technician Dispatched', done: true, active: false, time: 'Scheduled for ' + selectedSlot },
                        { label: 'Periodic Multi-Point Check', done: false, active: true, time: 'Pending arrival' },
                        { label: 'Oil, Filter & Tune-Up Done', done: false, active: false, time: '--' },
                        { label: 'Inspected & Signed Off', done: false, active: false, time: '--' },
                      ]
                    : isRepair
                      ? [
                          { label: 'Booking Confirmed', done: true, active: false, time: 'Just now' },
                          { label: 'Mechanic Dispatched', done: true, active: false, time: 'Scheduled for ' + selectedSlot },
                          { label: 'Diagnostic & Fault Check', done: false, active: true, time: 'Pending arrival' },
                          { label: 'Repair & Testing Completed', done: false, active: false, time: '--' },
                          { label: 'Inspected & Signed Off', done: false, active: false, time: '--' },
                        ]
                      : [
                          { label: 'Booking Confirmed', done: true, active: false, time: 'Just now' },
                          { label: 'Detailer Dispatched', done: true, active: false, time: 'Scheduled for ' + selectedSlot },
                          { label: 'Water & Power Setup', done: false, active: true, time: 'Pending arrival' },
                          { label: 'Foam & Wash Completed', done: false, active: false, time: '--' },
                          { label: 'Inspected & Signed Off', done: false, active: false, time: '--' },
                        ]
                ).map((st, idx) => (
                  <View key={idx} style={styles.trackerStepRow}>
                    <View
                      style={[
                        styles.trackerCircle,
                        {
                          backgroundColor: st.done ? '#30D158' : st.active ? '#0084FF' : '#334155',
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={st.done ? 'check' : 'circle-slice-8'}
                        size={14}
                        color="#fff"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.trackerStepLabel, { color: activeTheme.textPrimary }]}>{st.label}</Text>
                      <Text style={{ fontSize: 11, color: activeTheme.textSecondary }}>{st.time}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── BOTTOM ACTION BAR ── */}
      <View style={[styles.bottomBar, { backgroundColor: activeTheme.cardBg, borderTopColor: activeTheme.cardBorder }]}>
        {currentStep > 1 && currentStep !== 10 && currentStep < 12 && (
          <TouchableOpacity
            onPress={handlePrev}
            style={[styles.prevButton, { borderColor: activeTheme.cardBorder }]}
          >
            <MaterialCommunityIcons name="arrow-left" size={18} color={activeTheme.textPrimary} />
            <Text style={[styles.prevButtonText, { color: activeTheme.textPrimary }]}>Back</Text>
          </TouchableOpacity>
        )}

        {currentStep < 12 ? (
          <TouchableOpacity
            onPress={handleNext}
            disabled={
              isSubmitting ||
              actionBusy !== null ||
              (currentStep === 10 && (radarStatus === 'searching' || radarStatus === 'timeout')) ||
              (currentStep === 8 && (
                !customerName.trim() ||
                !customerPhone.trim() ||
                customerPhone.includes('@') ||
                !/^\d{10,12}$/.test(customerPhone.replace(/[\s\-+()]/g, ''))
              ))
            }
            style={[
              styles.nextButton,
              {
                opacity:
                  isSubmitting ||
                  actionBusy !== null ||
                  (currentStep === 10 && (radarStatus === 'searching' || radarStatus === 'timeout')) ||
                  (currentStep === 8 && (
                    !customerName.trim() ||
                    !customerPhone.trim() ||
                    customerPhone.includes('@') ||
                    !/^\d{10,12}$/.test(customerPhone.replace(/[\s\-+()]/g, ''))
                  ))
                    ? 0.55
                    : 1,
                marginLeft: (currentStep === 1 || currentStep === 10) ? 0 : 12,
              },
            ]}
          >
            <LinearGradient
              colors={
                currentStep === 10 && (radarStatus === 'rejected' || radarStatus === 'cancelled')
                  ? ['#FF453A', '#FF9F0A']
                  : currentStep === 10 && radarStatus === 'timeout'
                  ? ['#FF9F0A', '#0084FF']
                  : ['#30D158', '#0084FF']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientBtn}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Text style={styles.nextButtonText}>
                    {currentStep === 3 && isSwitchingProvider
                      ? 'Go to Order Summary'
                      : currentStep === 9
                      ? 'Proceed to Provider Confirmation'
                      : currentStep === 10
                      ? radarStatus === 'accepted'
                        ? 'Continue to Confirmation'
                        : radarStatus === 'rejected' || radarStatus === 'cancelled'
                        ? 'Switch Provider'
                        : radarStatus === 'timeout'
                        ? 'Choose Action Above'
                        : 'Waiting for Provider...'
                      : currentStep === 11
                      ? `Confirm & Book (₹${totalAmount})`
                      : 'Continue'}
                  </Text>
                  <MaterialCommunityIcons
                    name={
                      currentStep === 10 && (radarStatus === 'rejected' || radarStatus === 'cancelled')
                        ? 'swap-horizontal'
                        : 'arrow-right'
                    }
                    size={18}
                    color="#fff"
                  />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={onBack}
            style={[styles.nextButton, { marginLeft: 0 }]}
          >
            <LinearGradient
              colors={['#30D158', '#0084FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientBtn}
            >
              <Text style={styles.nextButtonText}>Return to Home</Text>
              <MaterialCommunityIcons name="home" size={18} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardView>
  );
};

function getStepName(step: number): string {
  switch (step) {
    case 1: return 'Vehicle Type';
    case 2: return 'Service Location';
    case 3: return 'Service Provider';
    case 4: return 'Service Plan';
    case 5: return 'Schedule Slot';
    case 6: return 'Vehicle Specs';
    case 7: return 'Premium Extras';
    case 8: return 'Customer Info';
    case 9: return 'Order Summary';
    case 10: return 'Provider Radar';
    case 11: return 'Payment';
    case 12: return 'Confirmation';
    default: return 'Booking';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  progressBarWrapper: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#30D158',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  stepContainer: {
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  stepDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  cardsGrid: {
    gap: 12,
  },
  selectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  selectedBadge: {
    marginLeft: 'auto',
  },
  radioOptionRow: {
    gap: 10,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  radioCardTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  radioCardDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  addressItemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  addrLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  defaultPill: {
    backgroundColor: 'rgba(48, 209, 88, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  defaultPillText: {
    color: '#30D158',
    fontSize: 9,
    fontWeight: '800',
  },
  addrText: {
    fontSize: 12,
    marginTop: 3,
  },
  addrSub: {
    fontSize: 11,
    marginTop: 2,
  },
  addressButtonGroup: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  addAddressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
  },
  liveLocQuickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 12,
  },
  mapActionToolbar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  mapActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  mapActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mapContainerCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
    backgroundColor: '#0b1120',
  },
  mapTopBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  mapLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#30D158',
  },
  mapCoordsText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  mapPreviewCanvas: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  leafletMapCanvas: {
    height: 230,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: '#E2E8F0',
  },
  leafletZoomControl: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    overflow: 'hidden',
  },
  leafletZoomBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leafletZoomDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  leafletZoomText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  leafletLayerBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  leafletCenterPinContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  leafletPopupWrapper: {
    alignItems: 'center',
    marginBottom: -4,
    zIndex: 25,
  },
  leafletPopupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    maxWidth: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  leafletPopupText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E293B',
    flexShrink: 1,
  },
  leafletPopupBeak: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 0,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFFFFF',
    marginTop: -1,
  },
  leafletPinTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  leafletPinShadow: {
    width: 14,
    height: 4,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    marginTop: -4,
  },
  leafletNudgePad: {
    position: 'absolute',
    bottom: 24,
    right: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    padding: 3,
    borderRadius: 8,
    alignItems: 'center',
    gap: 3,
    zIndex: 20,
  },
  leafletNudgeBtn: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leafletBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    zIndex: 15,
  },
  leafletStatusText: {
    color: '#94A3B8',
    fontSize: 8.5,
    fontWeight: '600',
  },
  leafletCoordsText: {
    color: '#38BDF8',
    fontSize: 8.5,
    fontWeight: '700',
  },
  leafletWatermarkText: {
    color: '#64748B',
    fontSize: 7.5,
    fontWeight: '500',
  },
  mapGridLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.12,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  mapPulseRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
  },
  mapCenterPin: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapHintText: {
    position: 'absolute',
    bottom: 6,
    fontSize: 10,
    color: '#64748b',
    fontWeight: '500',
  },
  mapBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
  },
  nudgePad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nudgeBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyPinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#30D158',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  applyPinBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#000000',
  },
  newAddrBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  providerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  provAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0084FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  provAvatarText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  provName: {
    fontSize: 14,
    fontWeight: '700',
  },
  provAddr: {
    fontSize: 11,
    marginTop: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 214, 10, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  ratingText: {
    color: '#FFD60A',
    fontSize: 11,
    fontWeight: '700',
  },
  verifiedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(48, 209, 88, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  verifiedText: {
    color: '#30D158',
    fontSize: 10,
    fontWeight: '700',
  },
  packageCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 12,
    position: 'relative',
  },
  pkgBadge: {
    position: 'absolute',
    top: -9,
    right: 14,
    backgroundColor: '#30D158',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pkgBadgeText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '900',
  },
  pkgName: {
    fontSize: 16,
    fontWeight: '800',
  },
  pkgDuration: {
    fontSize: 11,
    marginTop: 2,
  },
  pkgPrice: {
    fontSize: 20,
    fontWeight: '900',
    color: '#30D158',
  },
  featuresList: {
    marginTop: 12,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 10,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 12,
  },
  dateChipsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  dateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  dateChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  slotPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  addonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  addonName: {
    fontSize: 13,
    fontWeight: '700',
  },
  addonPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#30D158',
  },
  addonDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  summaryBox: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  summarySectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#30D158',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  sumLabel: {
    fontSize: 12,
  },
  sumVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 12,
  },
  sumTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  sumTotalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#30D158',
  },
  radarContainer: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },
  radarCircleWrapper: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    position: 'relative',
  },
  radarPulseRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderColor: 'rgba(48, 209, 88, 0.4)',
  },
  radarScanLine: {
    position: 'absolute',
    width: 130,
    height: 2,
    backgroundColor: '#30D158',
  },
  radarCenterHub: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#30D158',
  },
  radarStatusHeading: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
  radarStatusSub: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 260,
  },
  radarProviderPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    padding: 12,
    borderRadius: 14,
    width: '100%',
    marginVertical: 12,
  },
  previewProvName: {
    fontSize: 14,
    fontWeight: '700',
  },
  previewProvService: {
    fontSize: 11,
    marginTop: 2,
  },
  radarLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  radarPingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  radarLiveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  radarTimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  radarTimerText: {
    fontSize: 12,
  },
  acceptedProviderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(48, 209, 88, 0.15)',
    borderWidth: 1,
    borderColor: '#30D158',
    padding: 12,
    borderRadius: 12,
    width: '100%',
    marginTop: 18,
  },
  payMethodsGrid: {
    gap: 12,
  },
  payCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 6,
  },
  payTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  payDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  cardFormBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 14,
  },
  successIconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  successHeading: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  successSub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  bookingRefCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
  },
  bookingRefLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    textAlign: 'center',
  },
  bookingRefNumber: {
    fontSize: 20,
    fontWeight: '900',
    color: '#30D158',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
    letterSpacing: 1,
  },
  trackerStepper: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingTop: 14,
    gap: 14,
  },
  trackerStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trackerCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackerStepLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  prevButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  prevButtonText: {
    fontWeight: '700',
    fontSize: 14,
  },
  nextButton: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  gradientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
  },
  nextButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
});
