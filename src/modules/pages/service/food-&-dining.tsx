import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption, QuantityStepper } from './shared/DomainBookingWizard';

const FOOD_SUB_OPTIONS: DomainSubOption[] = [
  { id: 37, name: 'Home Food Delivery', slug: 'home-food-delivery', defaultPrice: 4, icon: 'food-takeout-box-outline', allowBroadcast: true },
  { id: 36, name: 'Restaurant Orders & Dining', slug: 'restaurant-orders-dining', defaultPrice: 5, icon: 'silverware-fork-knife', allowBroadcast: false },
];

export const FoodDiningBooking: React.FC<any> = (props) => {
  return (
    <DomainBookingWizard
      {...props}
      bookingDomain="food_dining"
      title="Food Delivery & Dining"
      subtitle="Fresh Home Tiffins & Partner Restaurant Table Bookings"
      accentColor="#F97316"
      subOptions={FOOD_SUB_OPTIONS}
      defaultBroadcast={false}
      getPriceMultiplier={(_, d) => ({ count: Math.max(1, Number(d.item_count || 1)), unitLabel: 'portion' })}
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => (
        <View>
          <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Order Type</Text>
          <View style={st.row}>
            {(selectedOption.id === 36 ? ['dine_in', 'takeaway_pickup'] : ['home_delivery', 'tiffin_subscription']).map(om => (
              <TouchableOpacity key={om} onPress={() => setField('order_mode', om)} style={[st.pill, { borderColor: (details.order_mode || (selectedOption.id === 36 ? 'dine_in' : 'home_delivery')) === om ? '#F97316' : activeTheme.cardBorder }]}>
                <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{om.replace('_', ' ').toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Meal / Dishes Requested</Text>
          <TextInput
            value={String(details._dish_name ?? 'Homestyle Deluxe Thali')}
            onChangeText={v => {
              setField('_dish_name', v);
              setField('items_json', JSON.stringify([{ name: v, qty: Math.max(1, Number(details.item_count || 1)) }]));
            }}
            style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]}
          />
          <QuantityStepper
            label={selectedOption.id === 36 ? 'Guests / Seats Count' : 'Portions / Meals Count'}
            value={details.item_count ?? 1}
            min={1}
            onChange={(qty) => {
              setField('item_count', qty);
              if (selectedOption.id === 36) setField('table_guest_count', qty);
              setField('items_json', JSON.stringify([{ name: details._dish_name || 'Standard Meal', qty }]));
            }}
            accentColor="#F97316"
            activeTheme={activeTheme}
          />
          <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Dietary & Spice</Text>
          <View style={st.row}>
            {['Veg', 'Non-Veg', 'Jain', 'Vegan'].map(dt => (
              <TouchableOpacity key={dt} onPress={() => setField('dietary_type', dt)} style={[st.pill, { borderColor: (details.dietary_type || 'Veg') === dt ? '#F97316' : activeTheme.cardBorder }]}>
                <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{dt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
      summarizeDetails={(_, d) => `${Math.max(1, Number(d.item_count || 1))}x ${d._dish_name || 'Meal'} (${d.dietary_type || 'Veg'})`}
    />
  );
};

const st = StyleSheet.create({
  lbl: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
});
