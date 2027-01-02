import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption, QuantityStepper } from './shared/DomainBookingWizard';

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
      getPriceMultiplier={(opt, d) => {
        const sid = opt.id;
        if (sid === 11) return { count: Math.max(1, Number(d.kitchen_count || d.unit_count || 1)), unitLabel: 'kitchen' };
        if (sid === 10) return { count: Math.max(1, Number(d.bathroom_count || 1)), unitLabel: 'bathroom' };
        if ([4, 12, 13].includes(sid)) return { count: Math.max(1, Number(d.room_count || 1)), unitLabel: 'room' };
        if ([9, 14, 15, 16].includes(sid)) return { count: Math.max(1, Number(d.unit_count || 1)), unitLabel: sid === 9 ? 'task' : 'unit' };
        if (sid === 17) return { count: Math.max(1, Number(d.weight_kg || 1)), unitLabel: 'kg' };
        if (sid === 18) return { count: Math.max(1, Number(d.garment_count || 1)), unitLabel: 'garment' };
        return { count: 1, unitLabel: 'unit' };
      }}
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => {
        const sid = selectedOption.id;
        const isLaundry = sid === 17 || sid === 18;
        const isAppliance = [9, 14, 15, 16].includes(sid);

        if (isLaundry) {
          return (
            <View>
              <QuantityStepper
                label={sid === 17 ? 'Load Weight (Kg)' : 'Garments Count'}
                value={sid === 17 ? (details.weight_kg ?? 1) : (details.garment_count ?? 1)}
                min={1}
                onChange={(v) => setField(sid === 17 ? 'weight_kg' : 'garment_count', v)}
                accentColor="#8B5CF6"
                activeTheme={activeTheme}
              />
              {sid === 17 ? (
                <QuantityStepper
                  label="Approx Clothes Count"
                  value={details.garment_count ?? 1}
                  min={1}
                  onChange={(v) => setField('garment_count', v)}
                  accentColor="#8B5CF6"
                  activeTheme={activeTheme}
                />
              ) : null}
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Wash & Care Type</Text>
              <View style={st.row}>
                {['wash_fold', 'wash_iron', 'dry_clean'].map(m => (
                  <TouchableOpacity key={m} onPress={() => setField('wash_care_type', m)} style={[st.pill, { borderColor: (details.wash_care_type || (sid === 18 ? 'dry_clean' : 'wash_fold')) === m ? '#8B5CF6' : activeTheme.cardBorder }]}>
                    <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{m.replace('_', ' & ').toUpperCase()}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        }

        if (isAppliance) {
          const unitLabel = sid === 14 ? 'AC Units Count' : sid === 15 ? 'Fridges Count' : sid === 16 ? 'Washers Count' : 'Work Points / Tasks Count';
          return (
            <View>
              <QuantityStepper
                label={unitLabel}
                value={details.unit_count ?? 1}
                min={1}
                onChange={(v) => { setField('unit_count', v); setField('appliance_type', selectedOption.name); }}
                accentColor="#8B5CF6"
                activeTheme={activeTheme}
              />
              {sid === 9 ? (
                <>
                  <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Maintenance Category</Text>
                  <View style={st.row}>
                    {['Plumbing', 'Electrical', 'Carpentry', 'Wall Fix', 'General'].map(tc => (
                      <TouchableOpacity key={tc} onPress={() => { setField('trade_category', tc); setField('appliance_type', tc); }} style={[st.pill, { borderColor: (details.trade_category || 'General') === tc ? '#8B5CF6' : activeTheme.cardBorder }]}>
                        <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{tc}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : (
                <>
                  <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Brand & Model</Text>
                  <TextInput placeholder="e.g. LG / Daikin / Voltas" placeholderTextColor={activeTheme.textSecondary} value={String(details.appliance_brand ?? '')} onChangeText={v => { setField('appliance_brand', v); setField('appliance_type', selectedOption.name); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
                </>
              )}
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Issue / Fault</Text>
              <TextInput placeholder="e.g. Not cooling / leak / wiring fault" placeholderTextColor={activeTheme.textSecondary} value={String(details.issue_category ?? '')} onChangeText={v => setField('issue_category', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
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

        // Tailored Cleaning / Wash / Decor fields per subcategory (NO irrelevant Rooms or Bathrooms!)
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

            {sid === 11 ? (
              <QuantityStepper
                label="Kitchens Count"
                value={details.kitchen_count ?? details.unit_count ?? 1}
                min={1}
                onChange={(v) => { setField('kitchen_count', v); setField('unit_count', v); }}
                accentColor="#8B5CF6"
                activeTheme={activeTheme}
              />
            ) : null}

            {sid === 10 ? (
              <QuantityStepper
                label="Bathrooms Count"
                value={details.bathroom_count ?? 1}
                min={1}
                onChange={(v) => { setField('bathroom_count', v); setField('unit_count', v); }}
                accentColor="#8B5CF6"
                activeTheme={activeTheme}
              />
            ) : null}

            {[4, 12, 13].includes(sid) ? (
              <QuantityStepper
                label="Rooms Count"
                value={details.room_count ?? 1}
                min={1}
                onChange={(v) => { setField('room_count', v); setField('unit_count', v); }}
                accentColor="#8B5CF6"
                activeTheme={activeTheme}
              />
            ) : null}

            {sid === 12 ? (
              <QuantityStepper
                label="Bathrooms Included"
                value={details.bathroom_count ?? 1}
                min={1}
                onChange={(v) => setField('bathroom_count', v)}
                accentColor="#8B5CF6"
                activeTheme={activeTheme}
              />
            ) : null}

            {sid === 13 ? (
              <>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Decor Occasion</Text>
                <TextInput placeholder="Birthday / Anniversary / Festival" placeholderTextColor={activeTheme.textSecondary} value={String(details.decor_occasion ?? '')} onChangeText={v => setField('decor_occasion', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              </>
            ) : (
              <>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Cleaning Supplies</Text>
                <View style={st.row}>
                  {['provider_brings', 'customer_supplied'].map(cs => (
                    <TouchableOpacity key={cs} onPress={() => setField('cleaning_supplies_source', cs)} style={[st.pill, { borderColor: (details.cleaning_supplies_source || 'provider_brings') === cs ? '#8B5CF6' : activeTheme.cardBorder }]}>
                      <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{cs === 'provider_brings' ? 'Provider Supplies' : 'Own Supplies'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </View>
        );
      }}
      summarizeDetails={(opt, d) => {
        if (opt.id === 17) return `${Math.max(1, Number(d.weight_kg || 1))} kg • ${Math.max(1, Number(d.garment_count || 1))} garment(s)`;
        if (opt.id === 18) return `${Math.max(1, Number(d.garment_count || 1))} garment(s) • Dry Clean`;
        if ([9, 14, 15, 16].includes(opt.id)) return `${Math.max(1, Number(d.unit_count || 1))}x ${d.appliance_type || opt.name} • ${d.issue_category || 'Service'}`;
        if (opt.id === 11) return `${d.property_type || 'apartment'} • ${Math.max(1, Number(d.kitchen_count || 1))} kitchen(s)`;
        if (opt.id === 10) return `${d.property_type || 'apartment'} • ${Math.max(1, Number(d.bathroom_count || 1))} bathroom(s)`;
        return `${d.property_type || 'apartment'} • ${Math.max(1, Number(d.room_count || 1))} room(s)`;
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
