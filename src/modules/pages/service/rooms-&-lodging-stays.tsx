import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption, QuantityStepper } from './shared/DomainBookingWizard';

const LODGING_SUB_OPTIONS: DomainSubOption[] = [
  { id: 29, name: 'One Night Room', slug: 'one-night-room', defaultPrice: 25, icon: 'bed-outline', allowBroadcast: false },
  { id: 30, name: 'Short-Period Rooms', slug: 'short-period-rooms', defaultPrice: 18, icon: 'clock-time-four-outline', allowBroadcast: false },
  { id: 31, name: 'Paying Guest (PG) Stays', slug: 'paying-guest-pg-stays', defaultPrice: 120, icon: 'office-building-outline', allowBroadcast: false },
  { id: 32, name: 'Shared Accommodation', slug: 'shared-accommodation', defaultPrice: 80, icon: 'account-multiple-outline', allowBroadcast: false },
];

export const RoomsLodgingStays: React.FC<any> = (props) => {
  return (
    <DomainBookingWizard
      {...props}
      bookingDomain="lodging_stay"
      title="Rooms & Lodging Stays"
      subtitle="Hourly Transit Rooms, One-Night Stays, PG & Shared Flats"
      accentColor="#F59E0B"
      subOptions={LODGING_SUB_OPTIONS}
      defaultBroadcast={false}
      allowBroadcast={false}
      getPriceMultiplier={(opt, d) => {
        const beds = Math.max(1, Number(d.guest_count || d.beds_booked || 1));
        const dur = opt.id === 30
          ? Math.max(1, Number(d.duration_hours || 1))
          : (opt.id === 31 || opt.id === 32)
            ? Math.max(1, Number(d.months_count || 1))
            : Math.max(1, Number(d.nights_count || 1));
        return { count: Math.max(1, beds * dur), unitLabel: 'stay-unit' };
      }}
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => {
        const sid = selectedOption.id;
        const stayType = sid === 30 ? 'short_period_hourly' : sid === 31 ? 'pg_stay' : sid === 32 ? 'shared_accommodation' : 'one_night';
        const durKey = sid === 30 ? 'duration_hours' : (sid === 31 || sid === 32) ? 'months_count' : 'nights_count';
        const durLabel = sid === 30 ? 'Duration (Hours)' : (sid === 31 || sid === 32) ? 'Months Count' : 'Nights Count';
        return (
          <View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Room Category</Text>
            <View style={st.row}>
              {['Private AC Room', 'Non-AC Room', 'Twin Sharing', 'Dorm'].map(rc => (
                <TouchableOpacity key={rc} onPress={() => { setField('stay_type', stayType); setField('room_category', rc); }} style={[st.pill, { borderColor: (details.room_category || 'Private AC Room') === rc ? '#F59E0B' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{rc}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <QuantityStepper
              label="Guests / Beds Count"
              value={details.guest_count ?? 1}
              min={1}
              max={10}
              onChange={(v) => { setField('stay_type', stayType); setField('guest_count', v); setField('beds_booked', v); }}
              accentColor="#F59E0B"
              activeTheme={activeTheme}
            />
            <QuantityStepper
              label={durLabel}
              value={details[durKey] ?? 1}
              min={1}
              max={30}
              onChange={(v) => { setField('stay_type', stayType); setField(durKey, v); }}
              accentColor="#F59E0B"
              activeTheme={activeTheme}
            />
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Gender / Stay Preference</Text>
            <View style={st.row}>
              {['Any', 'Male', 'Female', 'Couples'].map(gp => (
                <TouchableOpacity key={gp} onPress={() => setField('gender_preference', gp)} style={[st.pill, { borderColor: (details.gender_preference || 'Any') === gp ? '#F59E0B' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{gp}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Meals Plan</Text>
            <View style={st.row}>
              {['none', 'breakfast_only', 'two_meals', 'three_meals'].map(mp => (
                <TouchableOpacity key={mp} onPress={() => setField('meals_plan', mp)} style={[st.pill, { borderColor: (details.meals_plan || 'none') === mp ? '#F59E0B' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{mp.replace('_', ' ').toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      }}
      summarizeDetails={(opt, d) => {
        const beds = Math.max(1, Number(d.guest_count || 1));
        const dur = opt.id === 30 ? `${Math.max(1, Number(d.duration_hours || 1))} hr(s)` : (opt.id === 31 || opt.id === 32) ? `${Math.max(1, Number(d.months_count || 1))} mo(s)` : `${Math.max(1, Number(d.nights_count || 1))} night(s)`;
        return `${d.room_category || 'Private AC Room'} • ${beds} guest(s) • ${dur}`;
      }}
    />
  );
};

const st = StyleSheet.create({
  lbl: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
});
