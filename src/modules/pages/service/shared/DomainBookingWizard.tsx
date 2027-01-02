import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { KeyboardView } from '../../../../components/KeyboardView';
import {
  BookingDomainKey,
  DomainProviderOfferItem,
  TradeDispatchPreview,
  SavedAddress,
  fetchDomainProvidersApi,
  fetchTradeProvidersPreviewApi,
  fetchSavedAddressesFromApi,
  fetchPlatformFeeSettingApi,
  submitDomainBookingApi,
  checkBookingStatusApi,
  cancelBookingApi,
  PlatformFeeSetting,
} from '../../../../services/api';
import { acquireDeviceLocation } from '../../../../services/locationHelper';

export interface DomainSubOption {
  id: number;
  name: string;
  slug: string;
  desc?: string;
  defaultPrice: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  allowBroadcast?: boolean;
}

export interface DomainWizardProps {
  theme: 'dark' | 'light';
  activeTheme: any;
  bookingDomain: BookingDomainKey;
  title: string;
  subtitle: string;
  accentColor: string;
  subOptions: DomainSubOption[];
  initialSubSlug?: string;
  defaultBroadcast?: boolean;
  allowBroadcast?: boolean;
  currentUser?: any;
  onBack: () => void;
  onRequireLogin?: () => void;
  onBookingComplete?: (bookingNumber: string) => void;
  renderDetailsStep: (ctx: {
    selectedOption: DomainSubOption;
    details: Record<string, any>;
    setField: (key: string, val: any) => void;
    activeTheme: any;
    theme: 'dark' | 'light';
  }) => React.ReactNode;
  validateDetailsStep?: (selectedOption: DomainSubOption, details: Record<string, any>) => string | null;
  summarizeDetails?: (selectedOption: DomainSubOption, details: Record<string, any>) => string;
  getPriceMultiplier?: (selectedOption: DomainSubOption, details: Record<string, any>) => { count: number; unitLabel: string };
}

export const QuantityStepper: React.FC<{
  label: string;
  value: any;
  onChange: (nextVal: number) => void;
  min?: number;
  max?: number;
  accentColor: string;
  activeTheme: any;
  unitPrice?: number;
  unitName?: string;
}> = ({ label, value, onChange, min = 1, max = 99, accentColor, activeTheme, unitPrice, unitName }) => {
  const numVal = Math.max(min, Math.min(max, Math.round(Number(value) || min)));
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: activeTheme.textPrimary }}>{label}</Text>
        {unitPrice && unitPrice > 0 ? (
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#30D158' }}>
            ₹{unitPrice.toFixed(0)}/{unitName || 'unit'} × {numVal} = ₹{(unitPrice * numVal).toFixed(0)}
          </Text>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TouchableOpacity
          onPress={() => onChange(Math.max(min, numVal - 1))}
          disabled={numVal <= min}
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: numVal <= min ? activeTheme.cardBorder : accentColor,
            backgroundColor: activeTheme.cardBg,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: numVal <= min ? 0.45 : 1,
          }}
        >
          <MaterialCommunityIcons name="minus" size={18} color={activeTheme.textPrimary} />
        </TouchableOpacity>
        <TextInput
          keyboardType="number-pad"
          value={String(numVal)}
          onChangeText={(txt) => {
            const cleaned = txt.replace(/[^0-9]/g, '');
            if (!cleaned) {
              onChange(min);
              return;
            }
            const parsed = parseInt(cleaned, 10);
            onChange(Math.max(min, Math.min(max, isNaN(parsed) ? min : parsed)));
          }}
          style={{
            flex: 1,
            height: 42,
            borderWidth: 1,
            borderRadius: 12,
            textAlign: 'center',
            fontSize: 15,
            fontWeight: '800',
            color: activeTheme.textPrimary,
            backgroundColor: activeTheme.cardBg,
            borderColor: activeTheme.cardBorder,
          }}
        />
        <TouchableOpacity
          onPress={() => onChange(Math.min(max, numVal + 1))}
          disabled={numVal >= max}
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: accentColor,
            backgroundColor: `${accentColor}20`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialCommunityIcons name="plus" size={18} color={accentColor} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const DomainBookingWizard: React.FC<DomainWizardProps> = ({
  theme,
  activeTheme,
  bookingDomain,
  title,
  subtitle,
  accentColor,
  subOptions,
  initialSubSlug,
  defaultBroadcast = true,
  allowBroadcast = true,
  currentUser,
  onBack,
  onRequireLogin,
  onBookingComplete,
  renderDetailsStep,
  validateDetailsStep,
  summarizeDetails,
  getPriceMultiplier,
}) => {
  const initialMatched = useMemo(() => {
    if (!initialSubSlug) return null;
    const slugL = initialSubSlug.toLowerCase();
    return subOptions.find(
      o => o.slug.toLowerCase() === slugL || slugL.includes(o.slug.toLowerCase()) || o.name.toLowerCase().includes(slugL.replace(/-/g, ' '))
    ) || null;
  }, [initialSubSlug, subOptions]);

  const [step, setStep] = useState<number>(initialMatched ? 2 : 1);
  const [selectedOption, setSelectedOption] = useState<DomainSubOption>(initialMatched || subOptions[0]);

  useEffect(() => {
    if (initialMatched) {
      setSelectedOption(initialMatched);
      setStep(2);
    } else {
      setStep(1);
    }
  }, [initialMatched]);

  const [details, setDetails] = useState<Record<string, any>>({});
  const setField = (key: string, val: any) => setDetails(prev => ({ ...prev, [key]: val }));

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [scheduleSlot, setScheduleSlot] = useState('10:00 AM');
  const [notes, setNotes] = useState('');

  const [providers, setProviders] = useState<DomainProviderOfferItem[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const effectiveAllowBroadcast = selectedOption.allowBroadcast !== undefined ? selectedOption.allowBroadcast : allowBroadcast;
  const [selectionMode, setSelectionMode] = useState<'all' | 'individual'>(effectiveAllowBroadcast && defaultBroadcast ? 'all' : 'individual');
  const [selectedProvider, setSelectedProvider] = useState<DomainProviderOfferItem | null>(null);

  useEffect(() => {
    setSelectionMode(effectiveAllowBroadcast && defaultBroadcast ? 'all' : 'individual');
    setDetails({});
  }, [selectedOption.id, effectiveAllowBroadcast, defaultBroadcast]);

  const [feeSetting, setFeeSetting] = useState<PlatformFeeSetting>({
    amount: 20,
    type: 'fixed',
    is_active: true,
    service_scope: 'all',
    applicable_services: [],
    currency_symbol: '₹',
    currency_code: 'INR',
  });

  const [submitting, setSubmitting] = useState(false);
  const [bookingDbId, setBookingDbId] = useState<number | null>(null);
  const [bookingRef, setBookingRef] = useState('');
  const [tradePreview, setTradePreview] = useState<TradeDispatchPreview | null>(null);
  const [loadingTrades, setLoadingTrades] = useState(false);
  const [dispatchPreference, setDispatchPreference] = useState<'auto' | 'combo'>('auto');
  const [comboProviderId, setComboProviderId] = useState<number | null>(null);
  const [groupPaymentMode, setGroupPaymentMode] = useState<'online_consolidated' | 'cod_per_job'>('online_consolidated');
  const [childSummaryList, setChildSummaryList] = useState<any[]>([]);
  const [radarStatus, setRadarStatus] = useState<'searching' | 'accepted' | 'rejected' | 'cancelled'>('searching');
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [winnerAmount, setWinnerAmount] = useState<number | null>(null);

  useEffect(() => {
    fetchPlatformFeeSettingApi().then(setFeeSetting).catch(() => {});
    fetchSavedAddressesFromApi(currentUser?.id).then(list => {
      setSavedAddresses(list);
      if (list.length > 0 && !address) {
        setAddress(list[0].address || '');
        setLandmark(list[0].landmark || '');
        setPincode(list[0].pincode || '');
      }
    }).catch(() => {});
    setLoadingProviders(true);
    fetchDomainProvidersApi(subOptions.map(s => s.id))
      .then(list => {
        setProviders(list);
        if (list.length > 0) setSelectedProvider(list[0]);
      })
      .finally(() => setLoadingProviders(false));
  }, [currentUser?.id]);

  const matchingProviders = useMemo(() => {
    return providers.filter(p => p.subcategoryId === selectedOption.id);
  }, [providers, selectedOption.id]);

  useEffect(() => {
    if (matchingProviders.length > 0) {
      if (!selectedProvider || !matchingProviders.some(p => p.providerId === selectedProvider.providerId && p.serviceId === selectedProvider.serviceId)) {
        setSelectedProvider(matchingProviders[0]);
      }
    } else {
      setSelectedProvider(null);
    }
  }, [matchingProviders]);

  const isBroadcastMode = effectiveAllowBroadcast && selectionMode === 'all' && matchingProviders.length > 0;

  const tradeItemsList: Array<{ trade: string; qty: number; note?: string }> = useMemo(() => {
    if (Array.isArray(details.trade_items) && details.trade_items.length > 0) {
      return details.trade_items;
    }
    if (selectedOption.id === 9) {
      return [{ trade: 'Plumbing', qty: Math.max(1, Number(details.unit_count || 1)) }];
    }
    return [];
  }, [selectedOption.id, details.trade_items, details.unit_count]);

  const isMultiTradeSplit = tradeItemsList.length >= 2;
  const activeTradeKey = tradeItemsList.map(t => `${t.trade}:${t.qty}`).join('|');

  useEffect(() => {
    if (selectedOption.id !== 9 || tradeItemsList.length === 0) {
      setTradePreview(null);
      return;
    }
    let alive = true;
    setLoadingTrades(true);
    fetchTradeProvidersPreviewApi(selectedOption.id, tradeItemsList)
      .then((res) => {
        if (!alive) return;
        setTradePreview(res);
        if (res && res.combo_providers.length > 0 && comboProviderId === null) {
          setComboProviderId(res.combo_providers[0].provider_id);
        }
      })
      .finally(() => { if (alive) setLoadingTrades(false); });
    return () => { alive = false; };
  }, [selectedOption.id, activeTradeKey]);

  const multInfo = useMemo(() => {
    const raw = getPriceMultiplier ? getPriceMultiplier(selectedOption, details) : { count: 1, unitLabel: 'unit' };
    return {
      count: Math.max(1, Math.round(Number(raw?.count) || 1)),
      unitLabel: raw?.unitLabel || 'unit',
    };
  }, [selectedOption, details, getPriceMultiplier]);

  const singleTradeProviders = useMemo(() => {
    if (tradeItemsList.length === 1 && tradePreview && tradePreview.per_trade.length > 0) {
      return tradePreview.per_trade[0].providers;
    }
    return null;
  }, [tradeItemsList.length, tradePreview]);

  const tradeSubtotalCalc = useMemo(() => {
    if (isMultiTradeSplit && tradePreview && tradePreview.per_trade.length > 0) {
      if (dispatchPreference === 'combo' && tradePreview.combo_providers.length > 0) {
        const cp = tradePreview.combo_providers.find(c => c.provider_id === comboProviderId) || tradePreview.combo_providers[0];
        const sum = tradeItemsList.reduce((acc, ti) => acc + (Number(cp.trade_prices[ti.trade] || selectedOption.defaultPrice) * ti.qty), 0);
        return +sum.toFixed(2);
      }
      const sum = tradePreview.per_trade.reduce((acc, pt) => {
        const minRate = pt.providers.length > 0 ? Math.min(...pt.providers.map(p => Number(p.unit_price || selectedOption.defaultPrice))) : selectedOption.defaultPrice;
        return acc + (minRate * pt.qty);
      }, 0);
      return +sum.toFixed(2);
    }
    if (singleTradeProviders && singleTradeProviders.length > 0) {
      const rate = isBroadcastMode
        ? Math.min(...singleTradeProviders.map(p => p.unit_price))
        : (singleTradeProviders.find(p => p.provider_id === selectedProvider?.providerId)?.unit_price ?? singleTradeProviders[0].unit_price);
      return +(rate * multInfo.count).toFixed(2);
    }
    return null;
  }, [isMultiTradeSplit, tradePreview, dispatchPreference, comboProviderId, tradeItemsList, singleTradeProviders, isBroadcastMode, selectedProvider, multInfo.count, selectedOption.defaultPrice]);

  const unitPrice = singleTradeProviders && singleTradeProviders.length > 0
    ? (isBroadcastMode ? Math.min(...singleTradeProviders.map(p => p.unit_price)) : (singleTradeProviders.find(p => p.provider_id === selectedProvider?.providerId)?.unit_price ?? singleTradeProviders[0].unit_price))
    : (isBroadcastMode
        ? (matchingProviders.length > 0 ? Math.min(...matchingProviders.map(p => p.basePrice)) : selectedOption.defaultPrice)
        : (selectedProvider?.basePrice || selectedOption.defaultPrice));

  const basePrice = tradeSubtotalCalc !== null ? tradeSubtotalCalc : +(unitPrice * multInfo.count).toFixed(2);

  const platformFee = feeSetting.is_active
    ? (feeSetting.type === 'percentage' ? Math.round(basePrice * feeSetting.amount) / 100 : feeSetting.amount)
    : 0;
  const totalAmount = +(basePrice + platformFee).toFixed(2);

  useEffect(() => {
    if (step !== 6 || !bookingDbId) return;
    setRadarStatus('searching');
    const timer = setInterval(async () => {
      try {
        const res = await checkBookingStatusApi(bookingDbId, currentUser?.id || 8, bookingDomain);
        if (res.success) {
          const st = (res.status || '').toLowerCase();
          if (['accepted', 'confirmed', 'in_progress', 'completed'].includes(st)) {
            if (res.providerName) setWinnerName(res.providerName);
            if (res.totalAmount !== undefined) setWinnerAmount(res.totalAmount);
            setRadarStatus('accepted');
            clearInterval(timer);
          } else if (st === 'rejected' || st === 'cancelled') {
            setRadarStatus(st as any);
            clearInterval(timer);
          }
        }
      } catch {}
    }, 1500);
    return () => clearInterval(timer);
  }, [step, bookingDbId, bookingDomain]);

  const handleUseGPS = async () => {
    setLocating(true);
    try {
      const r = await acquireDeviceLocation();
      if (r.address) setAddress(r.address);
      if (r.landmark) setLandmark(r.landmark);
      if (r.pincode) setPincode(r.pincode);
      setLatitude(r.latitude);
      setLongitude(r.longitude);
    } catch {
      Alert.alert('Location Notice', 'Could not detect GPS location automatically. Please type your address.');
    } finally {
      setLocating(false);
    }
  };

  const handleNext = async () => {
    if (step === 2 && validateDetailsStep) {
      const err = validateDetailsStep(selectedOption, details);
      if (err) {
        Alert.alert('Required Details', err);
        return;
      }
    }
    if (step === 3 && !address.trim()) {
      Alert.alert('Address Required', 'Please enter your service address.');
      return;
    }
    if (step === 4) {
      if (!isMultiTradeSplit && matchingProviders.length === 0) {
        Alert.alert('No Providers Available', `No active approved service providers are currently online for ${selectedOption.name}.`);
        return;
      }
      if (!isMultiTradeSplit && !isBroadcastMode && !selectedProvider && matchingProviders.length > 0) {
        Alert.alert('Select Provider', 'Please choose a service provider.');
        return;
      }
    }
    if (step === 5) {
      if (!currentUser?.isLoggedIn && onRequireLogin) {
        onRequireLogin();
        return;
      }
      if (isMultiTradeSplit && tradePreview) {
        const missing = tradePreview.per_trade.find(pt => pt.providers.length === 0);
        if (missing) {
          Alert.alert('No Provider Available', `No active provider found covering ${missing.trade} right now.`);
          return;
        }
      }
      setSubmitting(true);
      const offers = isMultiTradeSplit
        ? undefined
        : (isBroadcastMode
            ? matchingProviders.map(p => {
                const pSub = +(p.basePrice * multInfo.count).toFixed(2);
                const pFee = feeSetting.is_active
                  ? (feeSetting.type === 'percentage' ? Math.round(pSub * feeSetting.amount) / 100 : feeSetting.amount)
                  : 0;
                return {
                  provider_id: p.providerId,
                  service_id: p.serviceId,
                  quoted_amount: +(pSub + pFee).toFixed(2),
                };
              })
            : undefined);

      const res = await submitDomainBookingApi(bookingDomain, {
        customer_id: currentUser?.id || 8,
        subcategory_id: selectedOption.id,
        service_id: isBroadcastMode ? matchingProviders[0]?.serviceId : selectedProvider?.serviceId,
        service_type: selectedOption.slug.replace(/-/g, '_'),
        provider_id: isMultiTradeSplit ? (dispatchPreference === 'combo' ? comboProviderId : null) : (isBroadcastMode ? null : selectedProvider?.providerId),
        broadcast_all: isMultiTradeSplit ? (dispatchPreference === 'combo' && comboProviderId ? 0 : 1) : (isBroadcastMode ? 1 : 0),
        dispatch_preference: isMultiTradeSplit ? dispatchPreference : 'auto',
        payment_mode: isMultiTradeSplit ? groupPaymentMode : 'cod_per_job',
        trade_items: tradeItemsList.length > 0 ? tradeItemsList : undefined,
        booking_quantity: multInfo.count,
        candidate_offers: offers,
        schedule_date: scheduleDate,
        schedule_time: scheduleSlot,
        address: address.trim(),
        landmark: landmark.trim(),
        pincode: pincode.trim(),
        latitude,
        longitude,
        notes: notes.trim(),
        total_amount: totalAmount,
        ...details,
      });
      setSubmitting(false);
      if (res.success && res.bookingId) {
        setBookingDbId(res.bookingId);
        setBookingRef(res.orderNumber || res.bookingNumber);
        setChildSummaryList(res.childBookings || []);
        setStep(6);
        onBookingComplete?.(res.orderNumber || res.bookingNumber);
      } else {
        Alert.alert('Booking Error', res.message || 'Failed to dispatch booking.');
      }
      return;
    }
    setStep(s => Math.min(6, s + 1));
  };

  return (
    <KeyboardView style={styles.container}>
      <View style={[styles.header, { borderBottomColor: activeTheme.cardBorder }]}>
        <TouchableOpacity
          onPress={() => (step > 1 && step < 6 ? setStep(s => s - 1) : onBack())}
          style={[styles.backBtn, { backgroundColor: activeTheme.pillInactiveBg }]}
        >
          <MaterialCommunityIcons name="arrow-left" size={20} color={activeTheme.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: activeTheme.textPrimary }]} numberOfLines={1}>{title}</Text>
          <Text style={{ fontSize: 11, color: activeTheme.textSecondary }}>Step {step} of 6 • {selectedOption.name}</Text>
        </View>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: activeTheme.cardBorder }]}>
        <View style={[styles.progressFill, { width: `${(step / 6) * 100}%`, backgroundColor: accentColor }]} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <View>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>Choose Specific Service</Text>
            <Text style={[styles.stepSub, { color: activeTheme.textSecondary }]}>{subtitle}</Text>
            {subOptions.map(opt => {
              const sel = selectedOption.id === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setSelectedOption(opt)}
                  style={[
                    styles.card,
                    {
                      backgroundColor: sel ? `${accentColor}20` : activeTheme.cardBg,
                      borderColor: sel ? accentColor : activeTheme.cardBorder,
                    },
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: `${accentColor}26` }]}>
                    <MaterialCommunityIcons name={opt.icon} size={22} color={accentColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: activeTheme.textPrimary }]}>{opt.name}</Text>
                    {opt.desc ? <Text style={{ fontSize: 12, color: activeTheme.textSecondary, marginTop: 2 }}>{opt.desc}</Text> : null}
                    <Text style={{ fontSize: 12, color: '#30D158', fontWeight: '700', marginTop: 4 }}>Starts ₹{opt.defaultPrice}</Text>
                  </View>
                  <MaterialCommunityIcons name={sel ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={sel ? accentColor : activeTheme.textSecondary} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {step === 2 && (
          <View>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>{selectedOption.name} Details</Text>
            <Text style={[styles.stepSub, { color: activeTheme.textSecondary }]}>Enter specific information for your {selectedOption.name.toLowerCase()} booking.</Text>
            {renderDetailsStep({ selectedOption, details, setField, activeTheme, theme })}
          </View>
        )}

        {step === 3 && (
          <View>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>Address & Schedule</Text>
            <TouchableOpacity
              onPress={handleUseGPS}
              disabled={locating}
              style={[styles.gpsBtn, { borderColor: accentColor, backgroundColor: `${accentColor}15` }]}
            >
              {locating ? <ActivityIndicator size="small" color={accentColor} /> : <MaterialCommunityIcons name="crosshairs-gps" size={18} color={accentColor} />}
              <Text style={{ color: accentColor, fontWeight: '700', fontSize: 13 }}>Use Current GPS Location</Text>
            </TouchableOpacity>

            {savedAddresses.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {savedAddresses.map(a => (
                  <TouchableOpacity
                    key={a.id}
                    onPress={() => { setAddress(a.address); setLandmark(a.landmark || ''); setPincode(a.pincode || ''); }}
                    style={[styles.addrChip, { backgroundColor: activeTheme.cardBg, borderColor: address === a.address ? accentColor : activeTheme.cardBorder }]}
                  >
                    <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', fontSize: 12 }}>{a.label || 'Saved'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={[styles.label, { color: activeTheme.textPrimary }]}>Full Address *</Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              multiline
              placeholder="House / Street / Locality"
              placeholderTextColor={activeTheme.textSecondary}
              style={[styles.input, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder, minHeight: 70 }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: activeTheme.textPrimary }]}>Landmark</Text>
                <TextInput value={landmark} onChangeText={setLandmark} placeholder="Near gate" placeholderTextColor={activeTheme.textSecondary} style={[styles.input, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              </View>
              <View style={{ width: 110 }}>
                <Text style={[styles.label, { color: activeTheme.textPrimary }]}>Pincode</Text>
                <TextInput value={pincode} onChangeText={setPincode} keyboardType="number-pad" placeholder="700001" placeholderTextColor={activeTheme.textSecondary} style={[styles.input, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              </View>
            </View>

            <Text style={[styles.label, { color: activeTheme.textPrimary, marginTop: 8 }]}>Date & Time Slot</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {[0, 1, 2].map(dOff => {
                const dt = new Date(Date.now() + dOff * 86400000).toISOString().slice(0, 10);
                const active = scheduleDate === dt;
                return (
                  <TouchableOpacity key={dt} onPress={() => setScheduleDate(dt)} style={[styles.pill, { borderColor: active ? '#30D158' : activeTheme.cardBorder, backgroundColor: active ? 'rgba(48,209,88,0.16)' : activeTheme.cardBg }]}>
                    <Text style={{ color: active ? '#30D158' : activeTheme.textPrimary, fontWeight: '700', fontSize: 12 }}>{dOff === 0 ? 'Today' : dOff === 1 ? 'Tomorrow' : dt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {['09:00 AM', '10:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'].map(sl => {
                const active = scheduleSlot === sl;
                return (
                  <TouchableOpacity key={sl} onPress={() => setScheduleSlot(sl)} style={[styles.pill, { borderColor: active ? accentColor : activeTheme.cardBorder, backgroundColor: active ? `${accentColor}20` : activeTheme.cardBg }]}>
                    <Text style={{ color: active ? accentColor : activeTheme.textPrimary, fontWeight: '600', fontSize: 12 }}>{sl}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {step === 4 && (
          <View>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>
              {isMultiTradeSplit ? 'Trade Specialist Matching' : 'Select Service Provider'}
            </Text>
            <Text style={[styles.stepSub, { color: activeTheme.textSecondary }]}>
              {isMultiTradeSplit
                ? 'Specialists are matched strictly by trade skill. Different trades auto-split into separate specialist requests under 1 checkout.'
                : (effectiveAllowBroadcast ? 'Default sends request to all active providers — first to accept wins!' : 'Choose a specific verified listing/provider.')}
            </Text>

            {isMultiTradeSplit ? (
              loadingTrades ? (
                <ActivityIndicator size="large" color={accentColor} style={{ marginTop: 30 }} />
              ) : (
                <View>
                  <TouchableOpacity
                    onPress={() => setDispatchPreference('auto')}
                    style={[styles.card, { borderColor: dispatchPreference === 'auto' ? '#30D158' : activeTheme.cardBorder, backgroundColor: dispatchPreference === 'auto' ? 'rgba(48,209,88,0.14)' : activeTheme.cardBg, borderWidth: dispatchPreference === 'auto' ? 2 : 1 }]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: '#30D158' }]}>
                      <MaterialCommunityIcons name="account-multiple-check-outline" size={22} color="#000" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: activeTheme.textPrimary }]}>Auto-Split Per Trade (Recommended)</Text>
                      <Text style={{ fontSize: 12, color: activeTheme.textSecondary, marginTop: 3 }}>
                        Dispatches each trade independently to matched specialists — Plumber sees Plumbing, Electrician sees Electrical.
                      </Text>
                    </View>
                    <MaterialCommunityIcons name={dispatchPreference === 'auto' ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={dispatchPreference === 'auto' ? '#30D158' : activeTheme.textSecondary} />
                  </TouchableOpacity>

                  {tradePreview?.per_trade.map((pt) => {
                    const minRate = pt.providers.length > 0 ? Math.min(...pt.providers.map(p => p.unit_price)) : selectedOption.defaultPrice;
                    return (
                      <View key={pt.trade} style={[styles.summaryBox, { marginBottom: 10, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ color: activeTheme.textPrimary, fontWeight: '800' }}>{pt.trade} • {pt.qty} work(s)</Text>
                          <Text style={{ color: '#30D158', fontWeight: '800' }}>Est. ₹{(minRate * pt.qty).toFixed(0)}</Text>
                        </View>
                        <Text style={{ fontSize: 12, color: pt.providers.length > 0 ? activeTheme.textSecondary : '#FF453A' }}>
                          {pt.providers.length > 0
                            ? `Broadcasting to ${pt.providers.length} matched ${pt.trade} specialist(s)`
                            : `No active ${pt.trade} provider online right now`}
                        </Text>
                      </View>
                    );
                  })}

                  {tradePreview && tradePreview.combo_providers.length > 0 ? (
                    <View style={{ marginTop: 8 }}>
                      <Text style={[styles.label, { color: activeTheme.textPrimary }]}>Or Choose 1 Multi-Trade Combo Provider</Text>
                      {tradePreview.combo_providers.map((cp) => {
                        const sel = dispatchPreference === 'combo' && comboProviderId === cp.provider_id;
                        const comboSum = tradeItemsList.reduce((acc, ti) => acc + (Number(cp.trade_prices[ti.trade] || selectedOption.defaultPrice) * ti.qty), 0);
                        return (
                          <TouchableOpacity
                            key={cp.provider_id}
                            onPress={() => { setDispatchPreference('combo'); setComboProviderId(cp.provider_id); }}
                            style={[styles.card, { borderColor: sel ? accentColor : activeTheme.cardBorder, backgroundColor: sel ? `${accentColor}18` : activeTheme.cardBg }]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.cardTitle, { color: activeTheme.textPrimary }]}>{cp.provider_name} (All Selected Trades)</Text>
                              <Text style={{ fontSize: 12, color: activeTheme.textSecondary }}>{cp.provider_address}</Text>
                            </View>
                            <Text style={{ color: '#30D158', fontWeight: '800', fontSize: 15 }}>₹{comboSum.toFixed(0)}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              )
            ) : loadingProviders ? (
              <ActivityIndicator size="large" color={accentColor} style={{ marginTop: 30 }} />
            ) : matchingProviders.length === 0 ? (
              <Text style={{ color: activeTheme.textSecondary, marginTop: 20 }}>No active approved providers found in this subcategory yet.</Text>
            ) : (
              <>
                {effectiveAllowBroadcast && (
                  <TouchableOpacity
                    onPress={() => setSelectionMode('all')}
                    style={[styles.card, { borderColor: isBroadcastMode ? '#30D158' : activeTheme.cardBorder, backgroundColor: isBroadcastMode ? 'rgba(48,209,88,0.14)' : activeTheme.cardBg, borderWidth: isBroadcastMode ? 2 : 1 }]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: '#30D158' }]}>
                      <MaterialCommunityIcons name="broadcast" size={22} color="#000" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: activeTheme.textPrimary }]}>All Available Providers (Fastest • Default)</Text>
                      <Text style={{ fontSize: 12, color: activeTheme.textSecondary, marginTop: 3 }}>
                        Sends to all {(singleTradeProviders || matchingProviders).length} matched provider(s) at once — whoever accepts first confirms immediately.
                      </Text>
                    </View>
                    <MaterialCommunityIcons name={isBroadcastMode ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={isBroadcastMode ? '#30D158' : activeTheme.textSecondary} />
                  </TouchableOpacity>
                )}

                {(singleTradeProviders
                  ? singleTradeProviders.map(sp => ({ providerId: sp.provider_id, serviceId: sp.service_id, providerName: sp.provider_name, serviceName: selectedOption.name, providerAddress: sp.provider_address, basePrice: sp.unit_price }))
                  : matchingProviders
                ).map(p => {
                  const sel = !isBroadcastMode && selectedProvider?.providerId === p.providerId;
                  return (
                    <TouchableOpacity
                      key={`${p.providerId}-${p.serviceId}`}
                      onPress={() => { setSelectionMode('individual'); setSelectedProvider(p as any); }}
                      style={[styles.card, { borderColor: sel ? accentColor : activeTheme.cardBorder, backgroundColor: sel ? `${accentColor}18` : activeTheme.cardBg }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: activeTheme.textPrimary }]}>{p.providerName}</Text>
                        <Text style={{ fontSize: 11, color: accentColor, fontWeight: '700', marginTop: 1 }}>{p.serviceName || selectedOption.name}</Text>
                        <Text style={{ fontSize: 12, color: activeTheme.textSecondary }}>{p.providerAddress}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ color: '#30D158', fontWeight: '800', fontSize: 15 }}>
                          ₹{(p.basePrice * multInfo.count).toFixed(0)}
                        </Text>
                        {multInfo.count > 1 ? (
                          <Text style={{ fontSize: 10, color: activeTheme.textSecondary }}>
                            ₹{p.basePrice.toFixed(0)} × {multInfo.count}
                          </Text>
                        ) : (
                          <Text style={{ fontSize: 10, color: activeTheme.textSecondary }}>
                            per {multInfo.unitLabel}
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
          </View>
        )}

        {step === 5 && (
          <View>
            <Text style={[styles.stepTitle, { color: activeTheme.textPrimary }]}>Order Summary</Text>
            <View style={[styles.summaryBox, { backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}>
              <View style={styles.sumRow}><Text style={{ color: activeTheme.textSecondary }}>Service</Text><Text style={{ color: activeTheme.textPrimary, fontWeight: '700' }}>{selectedOption.name}</Text></View>
              {summarizeDetails ? <View style={styles.sumRow}><Text style={{ color: activeTheme.textSecondary }}>Specs</Text><Text style={{ color: activeTheme.textPrimary, fontWeight: '600', maxWidth: '62%', textAlign: 'right' }}>{summarizeDetails(selectedOption, details)}</Text></View> : null}
              <View style={styles.sumRow}><Text style={{ color: activeTheme.textSecondary }}>Dispatch</Text><Text style={{ color: '#30D158', fontWeight: '700' }}>{isBroadcastMode ? `All Available (${matchingProviders.length})` : selectedProvider?.providerName}</Text></View>
              <View style={styles.sumRow}><Text style={{ color: activeTheme.textSecondary }}>Schedule</Text><Text style={{ color: activeTheme.textPrimary }}>{scheduleDate} • {scheduleSlot}</Text></View>
              <View style={styles.sumRow}>
                <Text style={{ color: activeTheme.textSecondary }}>Provider Unit Price</Text>
                <Text style={{ color: activeTheme.textPrimary }}>₹{unitPrice.toFixed(2)} / {multInfo.unitLabel}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={{ color: activeTheme.textSecondary }}>Quantity</Text>
                <Text style={{ color: activeTheme.textPrimary, fontWeight: '700' }}>× {multInfo.count} {multInfo.unitLabel}(s)</Text>
              </View>
              <View style={styles.sumRow}><Text style={{ color: activeTheme.textSecondary }}>Service Subtotal</Text><Text style={{ color: activeTheme.textPrimary }}>₹{basePrice.toFixed(2)}</Text></View>
              <View style={styles.sumRow}><Text style={{ color: activeTheme.textSecondary }}>Platform Charge</Text><Text style={{ color: activeTheme.textPrimary }}>+₹{platformFee.toFixed(2)}</Text></View>
              <View style={[styles.sumRow, { borderBottomWidth: 0, paddingTop: 10 }]}>
                <Text style={{ color: activeTheme.textPrimary, fontWeight: '800', fontSize: 15 }}>Pay After Completion</Text>
                <Text style={{ color: '#30D158', fontWeight: '900', fontSize: 18 }}>₹{totalAmount.toFixed(2)}</Text>
              </View>
            </View>
            {isMultiTradeSplit && (
              <View style={{ marginTop: 12 }}>
                <Text style={[styles.label, { color: activeTheme.textPrimary }]}>Payment Schedule for Split Specialists</Text>
                <TouchableOpacity
                  onPress={() => setGroupPaymentMode('online_consolidated')}
                  style={[styles.card, { padding: 12, borderColor: groupPaymentMode === 'online_consolidated' ? '#30D158' : activeTheme.cardBorder, backgroundColor: groupPaymentMode === 'online_consolidated' ? 'rgba(48,209,88,0.12)' : activeTheme.cardBg }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', fontSize: 13 }}>1 Consolidated Online Payment (Recommended)</Text>
                    <Text style={{ color: activeTheme.textSecondary, fontSize: 11, marginTop: 2 }}>
                      Unlocks once all specialists complete their jobs — pay ₹{totalAmount.toFixed(0)} once and ServEasy splits payouts automatically.
                    </Text>
                  </View>
                  <MaterialCommunityIcons name={groupPaymentMode === 'online_consolidated' ? 'radiobox-marked' : 'radiobox-blank'} size={18} color={groupPaymentMode === 'online_consolidated' ? '#30D158' : activeTheme.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setGroupPaymentMode('cod_per_job')}
                  style={[styles.card, { padding: 12, borderColor: groupPaymentMode === 'cod_per_job' ? accentColor : activeTheme.cardBorder, backgroundColor: groupPaymentMode === 'cod_per_job' ? `${accentColor}16` : activeTheme.cardBg }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', fontSize: 13 }}>Cash on Completion per Specialist</Text>
                    <Text style={{ color: activeTheme.textSecondary, fontSize: 11, marginTop: 2 }}>
                      Pay each visiting specialist their exact trade amount after they finish.
                    </Text>
                  </View>
                  <MaterialCommunityIcons name={groupPaymentMode === 'cod_per_job' ? 'radiobox-marked' : 'radiobox-blank'} size={18} color={groupPaymentMode === 'cod_per_job' ? accentColor : activeTheme.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
            <Text style={[styles.label, { color: activeTheme.textPrimary, marginTop: 12 }]}>Notes (Optional)</Text>
            <TextInput value={notes} onChangeText={setNotes} placeholder="Special instructions..." placeholderTextColor={activeTheme.textSecondary} style={[styles.input, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
          </View>
        )}

        {step === 6 && (
          <View style={{ alignItems: 'center', paddingVertical: 28 }}>
            <View style={[styles.radarRing, { borderColor: radarStatus === 'accepted' ? '#30D158' : radarStatus === 'rejected' || radarStatus === 'cancelled' ? '#FF453A' : accentColor }]}>
              <MaterialCommunityIcons
                name={radarStatus === 'accepted' ? 'check-circle' : radarStatus === 'searching' ? 'radio-tower' : 'close-circle'}
                size={42}
                color={radarStatus === 'accepted' ? '#30D158' : radarStatus === 'searching' ? accentColor : '#FF453A'}
              />
            </View>
            <Text style={{ color: activeTheme.textPrimary, fontSize: 20, fontWeight: '800', marginTop: 14 }}>
              {radarStatus === 'accepted' ? 'Booking Confirmed!' : radarStatus === 'searching' ? 'Awaiting First Accept...' : `Booking ${radarStatus.toUpperCase()}`}
            </Text>
            <Text style={{ color: activeTheme.textSecondary, textAlign: 'center', marginTop: 6, fontSize: 13 }}>
              {radarStatus === 'accepted'
                ? `${winnerName || 'Service Provider'} accepted your booking! Final: ₹${(winnerAmount ?? totalAmount).toFixed(2)}`
                : radarStatus === 'searching'
                ? (isBroadcastMode ? `Broadcasting to ${matchingProviders.length} providers simultaneously...` : 'Waiting for provider confirmation...')
                : 'This request was closed.'}
            </Text>
            {bookingRef ? <Text style={{ color: accentColor, fontWeight: '800', marginTop: 12 }}>Ref: {bookingRef}</Text> : null}
            {childSummaryList.length > 0 && (
              <View style={[styles.summaryBox, { width: '100%', marginTop: 14, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}>
                <Text style={{ color: activeTheme.textPrimary, fontWeight: '700', fontSize: 12, marginBottom: 6 }}>Linked Specialist Tickets:</Text>
                {childSummaryList.map((ch: any) => (
                  <View key={ch.id} style={styles.sumRow}>
                    <Text style={{ color: activeTheme.textSecondary, fontSize: 12 }}>{ch.trade_label} ({ch.booking_number})</Text>
                    <Text style={{ color: '#30D158', fontWeight: '700', fontSize: 12 }}>₹{Number(ch.total_amount || 0).toFixed(2)}</Text>
                  </View>
                ))}
              </View>
            )}
            {radarStatus === 'searching' && bookingDbId ? (
              <TouchableOpacity
                onPress={async () => { await cancelBookingApi(bookingDbId, currentUser?.id || 8, 'Cancelled by customer', bookingDomain); setRadarStatus('cancelled'); }}
                style={{ marginTop: 18, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#FF453A' }}
              >
                <Text style={{ color: '#FF453A', fontWeight: '700' }}>Cancel Request</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: activeTheme.cardBorder, backgroundColor: activeTheme.cardBg }]}>
        {step < 6 ? (
          <TouchableOpacity
            onPress={handleNext}
            disabled={submitting}
            style={[styles.primaryBtn, { backgroundColor: accentColor }]}
          >
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>{step === 5 ? `Confirm Booking (₹${totalAmount.toFixed(0)})` : 'Continue'}</Text>}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={onBack} style={[styles.primaryBtn, { backgroundColor: '#30D158' }]}>
            <Text style={styles.primaryBtnText}>Done • Return Home</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  progressTrack: { height: 4, width: '100%' },
  progressFill: { height: '100%' },
  scrollBody: { padding: 16, paddingBottom: 32 },
  stepTitle: { fontSize: 19, fontWeight: '800', marginBottom: 4 },
  stepSub: { fontSize: 13, marginBottom: 16 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1.5, marginBottom: 10 },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 11, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  addrChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginRight: 8 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  summaryBox: { borderRadius: 14, borderWidth: 1, padding: 14 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(148,163,184,0.16)' },
  radarRing: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(48,209,88,0.08)' },
  footer: { padding: 14, borderTopWidth: 1 },
  primaryBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
