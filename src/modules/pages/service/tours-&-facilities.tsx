import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption } from './shared/DomainBookingWizard';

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
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Baggage Count</Text>
              <TextInput keyboardType="number-pad" value={String(details.baggage_count ?? '2')} onChangeText={v => setField('baggage_count', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
            </View>
          );
        }
        return (
          <View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Visitor Count</Text>
            <TextInput keyboardType="number-pad" value={String(details.visitor_count ?? '2')} onChangeText={v => { setField('booking_subtype', selectedOption.id === 34 ? 'heritage_guide' : 'sightseeing_tour'); setField('visitor_count', v); setField('adult_count', v); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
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
      summarizeDetails={(opt, d) => opt.id === 35 ? `${d.locker_size || 'Medium'} Locker • ${d.baggage_count || 2} bag(s)` : `${d.visitor_count || 2} Visitors • ${d.guide_language || 'English'}`}
    />
  );
};

const st = StyleSheet.create({
  lbl: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
});
