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
        if (sid === 9) {
          const items = Array.isArray(d.trade_items) && d.trade_items.length > 0
            ? d.trade_items
            : [{ trade: d.trade_category || 'Plumbing', qty: Math.max(1, Number(d.unit_count || 1)) }];
          const sumQty = items.reduce((s: number, it: any) => s + Math.max(1, Number(it.qty || 1)), 0);
          return { count: Math.max(1, sumQty), unitLabel: 'work' };
        }
        if (sid === 11) return { count: Math.max(1, Number(d.kitchen_count || d.unit_count || 1)), unitLabel: 'kitchen' };
        if (sid === 10) return { count: Math.max(1, Number(d.bathroom_count || 1)), unitLabel: 'bathroom' };
        if ([4, 12, 13].includes(sid)) return { count: Math.max(1, Number(d.room_count || 1)), unitLabel: 'room' };
        if ([14, 15, 16].includes(sid)) return { count: Math.max(1, Number(d.unit_count || 1)), unitLabel: 'unit' };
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
          if (sid === 9) {
            const activeItems: Array<{ trade: string; qty: number; note?: string }> =
              Array.isArray(details.trade_items) && details.trade_items.length > 0
                ? details.trade_items
                : [{ trade: 'Plumbing', qty: 1, note: '' }];
            const syncTrades = (nextList: Array<{ trade: string; qty: number; note?: string }>) => {
              const totalWorks = nextList.reduce((acc, it) => acc + Math.max(1, it.qty), 0);
              setField('trade_items', nextList);
              setField('trade_category', nextList.map(i => i.trade).join(', '));
              setField('appliance_type', nextList.map(i => i.trade).join(', '));
              setField('unit_count', Math.max(1, totalWorks));
            };
            const toggleTrade = (tradeName: string) => {
              const exists = activeItems.some(i => i.trade === tradeName);
              if (exists) {
                if (activeItems.length <= 1) return; // Keep at least 1 selected trade
                syncTrades(activeItems.filter(i => i.trade !== tradeName));
              } else {
                syncTrades([...activeItems, { trade: tradeName, qty: 1, note: '' }]);
              }
            };
            return (
              <View>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Select Needed Trades (Pick 1 or More)</Text>
                <View style={st.row}>
                  {['Plumbing', 'Electrical', 'Carpentry', 'Wall Fix', 'General'].map(tc => {
                    const isOn = activeItems.some(i => i.trade === tc);
                    return (
                      <TouchableOpacity
                        key={tc}
                        onPress={() => toggleTrade(tc)}
                        style={[st.pill, { borderColor: isOn ? '#8B5CF6' : activeTheme.cardBorder, backgroundColor: isOn ? 'rgba(139,92,246,0.16)' : 'transparent' }]}
                      >
                        <Text style={{ color: isOn ? '#A78BFA' : activeTheme.textPrimary, fontSize: 12, fontWeight: isOn ? '700' : '500' }}>
                          {isOn ? `✓ ${tc}` : tc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {activeItems.map((it) => (
                  <View key={it.trade} style={{ borderWidth: 1, borderColor: activeTheme.cardBorder, backgroundColor: activeTheme.cardBg, borderRadius: 12, padding: 12, marginBottom: 12 }}>
                    <QuantityStepper
                      label={`${it.trade} Works Count`}
                      value={it.qty}
                      min={1}
                      onChange={(nextQty) => {
                        syncTrades(activeItems.map(x => (x.trade === it.trade ? { ...x, qty: Math.max(1, nextQty) } : x)));
                      }}
                      accentColor="#8B5CF6"
                      activeTheme={activeTheme}
                    />
                    <TextInput
                      placeholder={`${it.trade} issue note (optional, e.g. tap leak / switch)`}
                      placeholderTextColor={activeTheme.textSecondary}
                      value={String(it.note ?? '')}
                      onChangeText={(txt) => {
                        syncTrades(activeItems.map(x => (x.trade === it.trade ? { ...x, note: txt } : x)));
                      }}
                      style={[st.inp, { marginBottom: 0, color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}
                    />
                  </View>
                ))}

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

          const unitLabel = sid === 14 ? 'AC Units Count' : sid === 15 ? 'Fridges Count' : 'Washers Count';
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
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Brand & Model</Text>
              <TextInput placeholder="e.g. LG / Daikin / Voltas" placeholderTextColor={activeTheme.textSecondary} value={String(details.appliance_brand ?? '')} onChangeText={v => { setField('appliance_brand', v); setField('appliance_type', selectedOption.name); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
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
        if (opt.id === 9) {
          const items = Array.isArray(d.trade_items) && d.trade_items.length > 0
            ? d.trade_items
            : [{ trade: d.trade_category || 'Plumbing', qty: Math.max(1, Number(d.unit_count || 1)) }];
          return items.map((i: any) => `${i.trade} x${Math.max(1, Number(i.qty || 1))}`).join(' + ');
        }
        if (opt.id === 17) return `${Math.max(1, Number(d.weight_kg || 1))} kg • ${Math.max(1, Number(d.garment_count || 1))} garment(s)`;
        if (opt.id === 18) return `${Math.max(1, Number(d.garment_count || 1))} garment(s) • Dry Clean`;
        if ([14, 15, 16].includes(opt.id)) return `${Math.max(1, Number(d.unit_count || 1))}x ${d.appliance_type || opt.name} • ${d.issue_category || 'Service'}`;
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
