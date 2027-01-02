import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption } from './shared/DomainBookingWizard';

const HOME_SUB_OPTIONS: DomainSubOption[] = [
  { id: 4, name: 'Room Cleaning', slug: 'room-cleaning', defaultPrice: 40, icon: 'broom' },
  { id: 12, name: 'Deep Cleaning', slug: 'deep-cleaning', defaultPrice: 75, icon: 'sparkles' as any },
  { id: 10, name: 'Bathroom Wash', slug: 'bathroom-wash', defaultPrice: 25, icon: 'shower' },
  { id: 11, name: 'Kitchen Wash', slug: 'kitchen-wash', defaultPrice: 35, icon: 'stove' },
  { id: 13, name: 'Room Decor', slug: 'room-decor', defaultPrice: 45, icon: 'palette-outline' },
  { id: 9, name: 'Home Maintenance', slug: 'home-maintenance', defaultPrice: 35, icon: 'wrench-outline' },
  { id: 14, name: 'AC Service', slug: 'ac-service', defaultPrice: 30, icon: 'air-conditioner' },
  { id: 15, name: 'Fridge Repair', slug: 'fridge-repair', defaultPrice: 35, icon: 'fridge-outline' },
  { id: 16, name: 'Washer Repair', slug: 'washer-repair', defaultPrice: 30, icon: 'washing-machine' },
  { id: 17, name: 'Laundry Washing', slug: 'laundry-washing', defaultPrice: 12, icon: 'tshirt-crew-outline' },
  { id: 18, name: 'Dry Cleaning', slug: 'dry-cleaning', defaultPrice: 18, icon: 'hanger' },
];

export const HomeLivingServices: React.FC<any> = (props) => {
  return (
    <DomainBookingWizard
      {...props}
      bookingDomain="home_service"
      title="Home & Living Services"
      subtitle="Cleaning, Room Decor, Home Repairs, Appliances & Laundry"
      accentColor="#8B5CF6"
      subOptions={HOME_SUB_OPTIONS}
      defaultBroadcast={true}
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => {
        const sid = selectedOption.id;
        const isLaundry = sid === 17 || sid === 18;
        const isAppliance = [9, 14, 15, 16].includes(sid);

        if (isLaundry) {
          return (
            <View>
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Garment Count</Text>
              <TextInput keyboardType="number-pad" value={String(details.garment_count ?? '10')} onChangeText={v => setField('garment_count', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Approx Weight (Kg)</Text>
              <TextInput keyboardType="decimal-pad" value={String(details.weight_kg ?? '4.0')} onChangeText={v => setField('weight_kg', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Wash & Care Type</Text>
              <View style={st.row}>
                {['wash_fold', 'wash_iron', 'dry_clean'].map(m => (
                  <TouchableOpacity key={m} onPress={() => setField('wash_care_type', m)} style={[st.pill, { borderColor: (details.wash_care_type || 'wash_fold') === m ? '#8B5CF6' : activeTheme.cardBorder }]}>
                    <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{m.replace('_', ' & ').toUpperCase()}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        }

        if (isAppliance) {
          return (
            <View>
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Appliance / Work Type</Text>
              <TextInput value={String(details.appliance_type ?? selectedOption.name)} onChangeText={v => setField('appliance_type', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Brand & Model</Text>
              <TextInput placeholder="e.g. LG / Daikin / Voltas" placeholderTextColor={activeTheme.textSecondary} value={String(details.appliance_brand ?? '')} onChangeText={v => setField('appliance_brand', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Issue / Fault</Text>
              <TextInput placeholder="e.g. Not cooling / water leak / wiring fault" placeholderTextColor={activeTheme.textSecondary} value={String(details.issue_category ?? '')} onChangeText={v => setField('issue_category', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Spare Parts</Text>
              <View style={st.row}>
                {['none', 'provider_supply', 'customer_owned'].map(sp => (
                  <TouchableOpacity key={sp} onPress={() => setField('spare_part_source', sp)} style={[st.pill, { borderColor: (details.spare_part_source || 'none') === sp ? '#8B5CF6' : activeTheme.cardBorder }]}>
                    <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{sp === 'none' ? 'Service Only' : sp === 'provider_supply' ? 'Buy + Fit' : 'Own Part'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        }

        return (
          <View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Property Type</Text>
            <View style={st.row}>
              {['apartment', 'independent_house', 'villa', 'office'].map(pt => (
                <TouchableOpacity key={pt} onPress={() => setField('property_type', pt)} style={[st.pill, { borderColor: (details.property_type || 'apartment') === pt ? '#8B5CF6' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{pt.replace('_', ' ').toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Rooms Count</Text>
            <TextInput keyboardType="number-pad" value={String(details.room_count ?? '2')} onChangeText={v => setField('room_count', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Bathrooms Count</Text>
            <TextInput keyboardType="number-pad" value={String(details.bathroom_count ?? '1')} onChangeText={v => setField('bathroom_count', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
            {sid === 13 ? (
              <>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Decor Occasion</Text>
                <TextInput placeholder="Birthday / Anniversary / Festival" placeholderTextColor={activeTheme.textSecondary} value={String(details.decor_occasion ?? '')} onChangeText={v => setField('decor_occasion', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              </>
            ) : null}
          </View>
        );
      }}
      summarizeDetails={(opt, d) => {
        if (opt.id === 17 || opt.id === 18) return `${d.garment_count || 10} garments • ${d.weight_kg || 4} kg`;
        if ([9, 14, 15, 16].includes(opt.id)) return `${d.appliance_type || opt.name} • ${d.issue_category || 'Service'}`;
        return `${d.property_type || 'apartment'} • ${d.room_count || 2} rooms`;
      }}
    />
  );
};

const st = StyleSheet.create({
  lbl: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
});
