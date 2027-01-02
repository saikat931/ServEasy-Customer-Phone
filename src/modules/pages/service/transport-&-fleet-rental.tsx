import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption, QuantityStepper } from './shared/DomainBookingWizard';

const TRANSPORT_SUB_OPTIONS: DomainSubOption[] = [
  { id: 23, name: 'Scooter Rental', slug: 'scooter-rental', defaultPrice: 12, icon: 'scooter' },
  { id: 24, name: 'Car Rental', slug: 'car-rental', defaultPrice: 20, icon: 'car-side' },
  { id: 25, name: 'Cargo Bike Express', slug: 'cargo-bike', defaultPrice: 5, icon: 'motorbike' },
  { id: 26, name: 'Goods & Cargo Carrier', slug: 'goods-cargo-carrier', defaultPrice: 8, icon: 'truck-delivery-outline' },
  { id: 27, name: 'Bus Ticket Booking', slug: 'bus-ticket-booking', defaultPrice: 15, icon: 'bus', allowBroadcast: false },
  { id: 28, name: 'Bus Seat Reservation', slug: 'bus-seat-reservation', defaultPrice: 10, icon: 'seat-passenger', allowBroadcast: false },
];

export const TransportFleetRental: React.FC<any> = (props) => {
  return (
    <DomainBookingWizard
      {...props}
      bookingDomain="transport_rental"
      title="Transport, Rentals & Cargo"
      subtitle="Self-Drive Rentals, Express Cargo & Intercity Bus Seats"
      accentColor="#0EA5E9"
      subOptions={TRANSPORT_SUB_OPTIONS}
      defaultBroadcast={true}
      getPriceMultiplier={(opt, d) => {
        const sid = opt.id;
        if (sid === 27 || sid === 28) return { count: Math.max(1, Number(d.passenger_count || 1)), unitLabel: 'seat' };
        if (sid === 25 || sid === 26) return { count: Math.max(1, Number(d.unit_count || 1)), unitLabel: 'trip' };
        const days = Math.max(1, Math.ceil(Math.max(1, Number(d.rental_hours || 24)) / 24));
        return { count: days, unitLabel: 'day' };
      }}
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => {
        const sid = selectedOption.id;
        if (sid === 25 || sid === 26) {
          return (
            <View>
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Dropoff Address *</Text>
              <TextInput placeholder="Destination street / warehouse" placeholderTextColor={activeTheme.textSecondary} value={String(details.dropoff_address ?? '')} onChangeText={v => { setField('booking_subtype', 'cargo_delivery'); setField('dropoff_address', v); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Parcel / Goods Category</Text>
              <TextInput placeholder="Documents / Boxes / Furniture" placeholderTextColor={activeTheme.textSecondary} value={String(details.parcel_category ?? '')} onChangeText={v => setField('parcel_category', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <QuantityStepper
                label="Trips / Carrier Units"
                value={details.unit_count ?? 1}
                min={1}
                onChange={(v) => setField('unit_count', v)}
                accentColor="#0EA5E9"
                activeTheme={activeTheme}
              />
              <QuantityStepper
                label="Cargo Weight (Kg)"
                value={details.cargo_weight_kg ?? 5}
                min={1}
                max={2000}
                onChange={(v) => setField('cargo_weight_kg', v)}
                accentColor="#0EA5E9"
                activeTheme={activeTheme}
              />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Receiver Name & Phone</Text>
              <TextInput placeholder="Receiver Name" placeholderTextColor={activeTheme.textSecondary} value={String(details.receiver_name ?? '')} onChangeText={v => setField('receiver_name', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <TextInput keyboardType="phone-pad" placeholder="Receiver Mobile" placeholderTextColor={activeTheme.textSecondary} value={String(details.receiver_phone ?? '')} onChangeText={v => setField('receiver_phone', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
            </View>
          );
        }
        if (sid === 27 || sid === 28) {
          return (
            <View>
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>From City / Stop *</Text>
              <TextInput placeholder="Origin stop" placeholderTextColor={activeTheme.textSecondary} value={String(details.route_origin ?? '')} onChangeText={v => { setField('booking_subtype', sid === 28 ? 'bus_seat' : 'bus_ticket'); setField('route_origin', v); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>To City / Destination *</Text>
              <TextInput placeholder="Destination stop" placeholderTextColor={activeTheme.textSecondary} value={String(details.route_destination ?? '')} onChangeText={v => setField('route_destination', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              <QuantityStepper
                label="Passengers / Seats Count"
                value={details.passenger_count ?? 1}
                min={1}
                onChange={(v) => { setField('booking_subtype', sid === 28 ? 'bus_seat' : 'bus_ticket'); setField('passenger_count', v); }}
                accentColor="#0EA5E9"
                activeTheme={activeTheme}
              />
            </View>
          );
        }
        const rentalOpts = sid === 23 ? ['Scooter'] : ['Hatchback', 'Sedan', 'SUV'];
        const rentalDays = Math.max(1, Math.ceil(Math.max(1, Number(details.rental_hours || 24)) / 24));
        return (
          <View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>{sid === 23 ? 'Two-Wheeler Option' : 'Car Option'}</Text>
            <View style={st.row}>
              {rentalOpts.map(vt => (
                <TouchableOpacity key={vt} onPress={() => { setField('booking_subtype', 'vehicle_rental'); setField('rental_vehicle_type', vt); }} style={[st.pill, { borderColor: (details.rental_vehicle_type || rentalOpts[0]) === vt ? '#0EA5E9' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{vt}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <QuantityStepper
              label="Rental Duration (Days)"
              value={rentalDays}
              min={1}
              max={30}
              onChange={(days) => { setField('booking_subtype', 'vehicle_rental'); setField('rental_hours', days * 24); }}
              accentColor="#0EA5E9"
              activeTheme={activeTheme}
            />
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Driving License No</Text>
            <TextInput placeholder="DL-1420110012345" placeholderTextColor={activeTheme.textSecondary} value={String(details.driving_license_no ?? '')} onChangeText={v => setField('driving_license_no', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
          </View>
        );
      }}
      summarizeDetails={(opt, d) => {
        if (opt.id === 25 || opt.id === 26) return `${Math.max(1, Number(d.unit_count || 1))} trip(s) • ${Math.max(1, Number(d.cargo_weight_kg || 5))}kg -> ${d.dropoff_address || 'Drop'}`;
        if (opt.id === 27 || opt.id === 28) return `${Math.max(1, Number(d.passenger_count || 1))} seat(s) • ${d.route_origin || 'Origin'} -> ${d.route_destination || 'Dest'}`;
        const days = Math.max(1, Math.ceil(Math.max(1, Number(d.rental_hours || 24)) / 24));
        return `${d.rental_vehicle_type || opt.name} (${days} day${days > 1 ? 's' : ''})`;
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
