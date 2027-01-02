import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DomainBookingWizard, DomainSubOption } from './shared/DomainBookingWizard';

const SOS_SUB_OPTIONS: DomainSubOption[] = [
  { id: 38, name: 'Medical Emergency SOS', slug: 'medical-sos', defaultPrice: 30, icon: 'ambulance' },
  { id: 39, name: 'Emergency Roadside Towing', slug: 'roadside-towing', defaultPrice: 30, icon: 'tow-truck' },
  { id: 40, name: 'Emergency Locksmith', slug: 'emergency-locksmith', defaultPrice: 25, icon: 'key-alert-outline' },
];

export const EmergencySosDispatch: React.FC<any> = (props) => {
  return (
    <DomainBookingWizard
      {...props}
      bookingDomain="emergency_sos"
      title="24/7 Emergency SOS Dispatch"
      subtitle="Priority Broadcast to Nearest Responders (First Accept Wins)"
      accentColor="#EF4444"
      subOptions={SOS_SUB_OPTIONS}
      defaultBroadcast={true}
      renderDetailsStep={({ selectedOption, details, setField, activeTheme }) => {
        const sid = selectedOption.id;
        return (
          <View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Severity Level</Text>
            <View style={st.row}>
              {['critical', 'high', 'urgent'].map(sv => (
                <TouchableOpacity key={sv} onPress={() => setField('severity_level', sv)} style={[st.pill, { borderColor: (details.severity_level || 'high') === sv ? '#EF4444' : activeTheme.cardBorder }]}>
                  <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{sv.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Caller Phone Number *</Text>
            <TextInput keyboardType="phone-pad" placeholder="10-digit mobile" placeholderTextColor={activeTheme.textSecondary} value={String(details.caller_phone ?? '')} onChangeText={v => setField('caller_phone', v)} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
            {sid === 39 ? (
              <>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Vehicle Reg No & Issue</Text>
                <TextInput placeholder="e.g. WB02AB1234" placeholderTextColor={activeTheme.textSecondary} value={String(details.vehicle_reg_no ?? '')} onChangeText={v => { setField('emergency_type', 'roadside_towing'); setField('vehicle_reg_no', v); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              </>
            ) : sid === 40 ? (
              <>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Lock Type</Text>
                <View style={st.row}>
                  {['home_main_door', 'vehicle_door', 'digital_smart_lock'].map(lt => (
                    <TouchableOpacity key={lt} onPress={() => { setField('emergency_type', 'emergency_locksmith'); setField('lock_target_type', lt); }} style={[st.pill, { borderColor: (details.lock_target_type || 'home_main_door') === lt ? '#EF4444' : activeTheme.cardBorder }]}>
                      <Text style={{ color: activeTheme.textPrimary, fontSize: 12 }}>{lt.replace(/_/g, ' ').toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            ) : (
              <>
                <Text style={[st.lbl, { color: activeTheme.textPrimary }]}>Medical Condition Summary</Text>
                <TextInput placeholder="Injury / symptom summary" placeholderTextColor={activeTheme.textSecondary} value={String(details.medical_condition_summary ?? '')} onChangeText={v => { setField('emergency_type', 'medical_sos'); setField('medical_condition_summary', v); }} style={[st.inp, { color: activeTheme.textPrimary, backgroundColor: activeTheme.cardBg, borderColor: activeTheme.cardBorder }]} />
              </>
            )}
          </View>
        );
      }}
      validateDetailsStep={(_, d) => (!String(d.caller_phone || '').trim() ? 'Please provide an emergency caller phone number.' : null)}
      summarizeDetails={(opt, d) => `${String(d.severity_level || 'high').toUpperCase()} • ${opt.name}`}
    />
  );
};

const st = StyleSheet.create({
  lbl: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
});
