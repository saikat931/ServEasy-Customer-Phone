import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption, QuantityStepper } from './shared/DomainBookingWizard';

const TOURS_SUB_OPTIONS: DomainSubOption[] = [
  { id: 33, name: 'Sightseeing & Tours', slug: 'sightseeing-tours', defaultPrice: 35, icon: 'compass-outline', allowBroadcast: true },
  { id: 34, name: 'Heritage Guide', slug: 'heritage-guide', defaultPrice: 20, icon: 'map-marker-path', allowBroadcast: true },
  { id: 35, name: 'Restroom & Locker Search', slug: 'restroom-locker-search', defaultPrice: 5, icon: 'locker-multiple', allowBroadcast: false },
];

export const ToursFacilitiesBooking: React.FC<any> = (props) => {
  return (
    <DomainBookingWizard
      {...props}
      bookingDomain="tour_facility"
      title="Tours, Guides & Lockers"
      subtitle="Guided Heritage Walks, Sightseeing & Verified Luggage Lockers"
      accentColor="#06B6D4"
      subOptions={TOURS_SUB_OPTIONS}
      defaultBroadcast={true}
      getPriceMultiplier={(opt, d) =>
        opt.id === 35
          ? { count: Math.max(1, Number(d.baggage_count || 1)), unitLabel: 'locker' }
          : { count: Math.max(1, Number(d.visitor_count || 1)), unitLabel: 'visitor' }
      }
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => {
        if (selectedOption.id === 35) {
          return (
            <View>
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Locker Size</Text>
              <View style={st.row}>
                {['Small', 'Medium', 'Large', 'XL'].map(ls => (
                  <TouchableOpacity key={ls} onPress={() => { setField('booking_subtype', 'luggage_locker'); setField('locker_size', ls); }} style={[st.pill, { borderColor: (details.locker_size || 'Medium') === ls ? '#06B6D4' : activeTheme.cardBorder }]}>
                    <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{ls}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <QuantityStepper
                label="Lockers / Baggage Count"
                value={details.baggage_count ?? 1}
                min={1}
                onChange={(v) => { setField('booking_subtype', 'luggage_locker'); setField('baggage_count', v); }}
                accentColor="#06B6D4"
                activeTheme={activeTheme}
              />
            </View>
          );
        }
        return (
          <View>
            <QuantityStepper
              label="Visitors Count"
              value={details.visitor_count ?? 1}
              min={1}
              onChange={(v) => { setField('booking_subtype', selectedOption.id === 34 ? 'heritage_guide' : 'sightseeing_tour'); setField('visitor_count', v); setField('adult_count', v); }}
              accentColor="#06B6D4"
              activeTheme={activeTheme}
            />
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Guide Language</Text>
            <View style={st.row}>
              {['English', 'Hindi', 'Bengali'].map(lg => (
                <TouchableOpacity key={lg} onPress={() => setField('guide_language', lg)} style={[st.pill, { borderColor: (details.guide_language || 'English') === lg ? '#06B6D4' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{lg}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      }}
      summarizeDetails={(opt, d) => opt.id === 35 ? `${d.locker_size || 'Medium'} Locker • ${Math.max(1, Number(d.baggage_count || 1))} locker(s)` : `${Math.max(1, Number(d.visitor_count || 1))} Visitor(s) • ${d.guide_language || 'English'}`}
    />
  );
};

const st = StyleSheet.create({
  lbl: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
});
