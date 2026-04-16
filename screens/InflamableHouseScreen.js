import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  saveInflamableTenantData,
  loadInflamableTenantData,
} from '../utils/storage';
import { sendSMS, buildInflamableSMS } from '../utils/sms';

// Accent colours for each tenant card (cycles)
const CARD_COLORS = [
  '#1B4F72', '#1D6A39', '#7D3C98', '#B03A2E',
  '#D35400', '#1A5276', '#0E6655', '#6E2F8E',
];

function emptyTenant(index) {
  return {
    id: Date.now() + index,
    name: '',
    phone: '',
    rent: '',
    electricity: '',
    water: '',
    garbage: '',
    arrears: '',
    miscLabel: 'Other',
    misc: '',
  };
}

function toNum(str) {
  const n = parseFloat(str);
  return isNaN(n) ? 0 : n;
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function InflamableHouseScreen() {
  const [tenants, setTenants] = useState([emptyTenant(0), emptyTenant(1)]);
  const [results, setResults] = useState(null);
  const [sending, setSending] = useState({});
  const [loading, setLoading] = useState(true);

  // ── Load saved tenant data ─────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const saved = await loadInflamableTenantData();
      if (saved && Array.isArray(saved) && saved.length > 0) {
        setTenants(saved);
      }
      setLoading(false);
    })();
  }, []);

  // ── Persist on any change ──────────────────────────────────────────────────
  const persist = async (updatedTenants) => {
    await saveInflamableTenantData(updatedTenants);
  };

  // ── Update a single field on a tenant ─────────────────────────────────────
  const updateField = (id, field, value) => {
    setTenants(prev => {
      const updated = prev.map(t => (t.id === id ? { ...t, [field]: value } : t));
      persist(updated);
      return updated;
    });
    setResults(null);
  };

  // ── Add / remove tenant ───────────────────────────────────────────────────
  const addTenant = () => {
    setTenants(prev => {
      const updated = [...prev, emptyTenant(prev.length)];
      persist(updated);
      return updated;
    });
    setResults(null);
  };

  const removeTenant = (id) => {
    Alert.alert('Remove Tenant', 'Are you sure you want to remove this tenant?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setTenants(prev => {
            const updated = prev.filter(t => t.id !== id);
            persist(updated);
            return updated;
          });
          setResults(null);
        },
      },
    ]);
  };

  // ── Calculate ──────────────────────────────────────────────────────────────
  const calculate = () => {
    for (const t of tenants) {
      if (!t.name.trim()) {
        Alert.alert('Missing Info', 'Please enter a name for all tenants.');
        return;
      }
      if (!t.phone.trim()) {
        Alert.alert('Missing Info', `Please enter a phone number for ${t.name || 'a tenant'}.`);
        return;
      }
    }

    const calc = {};
    tenants.forEach(t => {
      const rent = toNum(t.rent);
      const electricity = toNum(t.electricity);
      const water = toNum(t.water);
      const garbage = toNum(t.garbage);
      const arrears = toNum(t.arrears);
      const misc = toNum(t.misc);
      const total = rent + electricity + water + garbage + arrears + misc;

      calc[t.id] = { rent, electricity, water, garbage, arrears, misc, miscLabel: t.miscLabel, total };
    });

    setResults(calc);
  };

  // ── Send SMS ───────────────────────────────────────────────────────────────
  const sendBillSMS = async (tenant) => {
    if (!results || !results[tenant.id]) return;
    setSending(prev => ({ ...prev, [tenant.id]: true }));
    try {
      const r = results[tenant.id];
      const message = buildInflamableSMS(tenant.name, {
        rent: r.rent,
        electricity: r.electricity,
        water: r.water,
        garbage: r.garbage,
        arrears: r.arrears,
        misc: r.misc,
        miscLabel: r.miscLabel,
        total: r.total,
      });
      await sendSMS(tenant.phone, message);
    } finally {
      setSending(prev => ({ ...prev, [tenant.id]: false }));
    }
  };

  const sendAllSMS = async () => {
    for (const t of tenants) {
      await sendBillSMS(t);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#E67E22" />
        <Text style={styles.loadingText}>Loading saved data…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

        {/* ── Info Banner ── */}
        <View style={styles.infoBanner}>
          <Text style={styles.infoTitle}>Inflamable House – Manual Billing</Text>
          <Text style={styles.infoText}>
            Enter all bill amounts manually for each tenant. Bills are summed to get the total due.
          </Text>
        </View>

        {/* ── Tenant Cards ── */}
        {tenants.map((tenant, index) => {
          const color = CARD_COLORS[index % CARD_COLORS.length];
          const result = results ? results[tenant.id] : null;

          return (
            <View key={tenant.id} style={[styles.card, { borderLeftColor: color }]}>
              {/* Card Header */}
              <View style={[styles.cardHeader, { backgroundColor: color }]}>
                <Text style={styles.cardHeaderTitle}>
                  Tenant {index + 1}{tenant.name ? ` – ${tenant.name}` : ''}
                </Text>
                {tenants.length > 1 && (
                  <TouchableOpacity onPress={() => removeTenant(tenant.id)}>
                    <Text style={styles.removeBtn}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Tenant Info */}
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Tenant Information</Text>
                <LabeledInput
                  label="Tenant Name"
                  value={tenant.name}
                  onChangeText={v => updateField(tenant.id, 'name', v)}
                  placeholder="Full name"
                />
                <LabeledInput
                  label="Phone Number"
                  value={tenant.phone}
                  onChangeText={v => updateField(tenant.id, 'phone', v)}
                  placeholder="+254 7XX XXX XXX"
                  keyboardType="phone-pad"
                />
              </View>

              {/* Bills */}
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Monthly Bills (KES)</Text>
                <LabeledInput
                  label="Rent"
                  value={tenant.rent}
                  onChangeText={v => updateField(tenant.id, 'rent', v)}
                  placeholder="0"
                  keyboardType="numeric"
                />
                <LabeledInput
                  label="Electricity Bill"
                  value={tenant.electricity}
                  onChangeText={v => updateField(tenant.id, 'electricity', v)}
                  placeholder="0"
                  keyboardType="numeric"
                />
                <LabeledInput
                  label="Water Bill"
                  value={tenant.water}
                  onChangeText={v => updateField(tenant.id, 'water', v)}
                  placeholder="0"
                  keyboardType="numeric"
                />
                <LabeledInput
                  label="Garbage Collection"
                  value={tenant.garbage}
                  onChangeText={v => updateField(tenant.id, 'garbage', v)}
                  placeholder="0"
                  keyboardType="numeric"
                />
                <LabeledInput
                  label="Arrears (negative for credit)"
                  value={tenant.arrears}
                  onChangeText={v => updateField(tenant.id, 'arrears', v)}
                  placeholder="0  (e.g. -500 for credit)"
                  keyboardType="numbers-and-punctuation"
                />
                {/* Custom misc bill */}
                <View style={styles.miscRow}>
                  <View style={styles.miscLabelInput}>
                    <Text style={styles.inputLabel}>Other Bill Label</Text>
                    <TextInput
                      style={styles.input}
                      value={tenant.miscLabel}
                      onChangeText={v => updateField(tenant.id, 'miscLabel', v)}
                      placeholder="e.g. Security"
                      placeholderTextColor="#aaa"
                    />
                  </View>
                  <View style={styles.miscAmountInput}>
                    <Text style={styles.inputLabel}>Amount</Text>
                    <TextInput
                      style={styles.input}
                      value={tenant.misc}
                      onChangeText={v => updateField(tenant.id, 'misc', v)}
                      placeholder="0"
                      keyboardType="numeric"
                      placeholderTextColor="#aaa"
                    />
                  </View>
                </View>
              </View>

              {/* Result */}
              {result && (
                <View style={[styles.resultBox, { borderColor: color }]}>
                  <Text style={[styles.resultTitle, { color }]}>Bill Breakdown</Text>
                  <ResultRow label="Rent" amount={result.rent} />
                  <ResultRow label="Electricity" amount={result.electricity} />
                  <ResultRow label="Water" amount={result.water} />
                  <ResultRow label="Garbage" amount={result.garbage} />
                  {result.arrears !== 0 && (
                    <ResultRow
                      label={`Arrears ${result.arrears > 0 ? '(owed)' : '(credit)'}`}
                      amount={result.arrears}
                    />
                  )}
                  {result.misc !== 0 && (
                    <ResultRow label={result.miscLabel || 'Other'} amount={result.misc} />
                  )}
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>TOTAL DUE</Text>
                    <Text style={[styles.totalAmount, { color }]}>KES {fmt(result.total)}</Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.smsBtn, { backgroundColor: color }, sending[tenant.id] && styles.smsBtnDisabled]}
                    onPress={() => sendBillSMS(tenant)}
                    disabled={!!sending[tenant.id]}
                  >
                    {sending[tenant.id] ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.smsBtnText}>
                        Send Bill to {tenant.name || `Tenant ${index + 1}`} via SMS
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}

        {/* ── Add Tenant ── */}
        <TouchableOpacity style={styles.addBtn} onPress={addTenant}>
          <Text style={styles.addBtnText}>+ Add Tenant</Text>
        </TouchableOpacity>

        {/* ── Calculate ── */}
        <TouchableOpacity style={styles.calculateBtn} onPress={calculate}>
          <Text style={styles.calculateBtnText}>Calculate All Bills</Text>
        </TouchableOpacity>

        {/* ── Grand Total + Send All ── */}
        {results && (
          <>
            <View style={styles.grandTotal}>
              <Text style={styles.grandTotalTitle}>Summary</Text>
              {tenants.map((t, i) => (
                <View key={t.id} style={styles.grandTotalRow}>
                  <Text style={styles.grandTotalLabel}>
                    {t.name || `Tenant ${i + 1}`}
                  </Text>
                  <Text style={styles.grandTotalAmount}>
                    KES {fmt(results[t.id]?.total || 0)}
                  </Text>
                </View>
              ))}
              <View style={styles.grandTotalDivider} />
              <View style={styles.grandTotalRow}>
                <Text style={[styles.grandTotalLabel, styles.bold]}>Total Collected</Text>
                <Text style={[styles.grandTotalAmount, styles.bold]}>
                  KES {fmt(tenants.reduce((s, t) => s + (results[t.id]?.total || 0), 0))}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.sendAllBtn} onPress={sendAllSMS}>
              <Text style={styles.sendAllBtnText}>Send SMS to All Tenants</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Small reusable components ─────────────────────────────────────────────
function LabeledInput({ label, value, onChangeText, placeholder, keyboardType }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType || 'default'}
        placeholderTextColor="#aaa"
      />
    </View>
  );
}

function ResultRow({ label, amount }) {
  return (
    <View style={styles.resultRow}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={[styles.resultAmount, amount < 0 && styles.creditAmount]}>
        {amount < 0 ? `-KES ${fmt(Math.abs(amount))}` : `KES ${fmt(amount)}`}
      </Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FEF9F0' },
  content: { padding: 14 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#E67E22', fontSize: 15 },

  infoBanner: {
    backgroundColor: '#FDEBD0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#E67E22',
  },
  infoTitle: { fontWeight: 'bold', color: '#A04000', fontSize: 14, marginBottom: 4 },
  infoText: { color: '#6E2F1A', fontSize: 12, lineHeight: 18 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 5,
    borderLeftWidth: 5,
  },
  cardHeader: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderTitle: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  removeBtn: { color: '#FFD0CC', fontSize: 13, fontWeight: '600' },

  section: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#FEF9F0',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7F8C8D',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },

  inputGroup: { marginBottom: 10 },
  inputLabel: { fontSize: 13, color: '#2C3E50', marginBottom: 4, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderColor: '#BDC3C7',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#2C3E50',
    backgroundColor: '#FDFEFE',
  },

  miscRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  miscLabelInput: { flex: 1.4 },
  miscAmountInput: { flex: 1 },

  resultBox: {
    margin: 12,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 14,
    backgroundColor: '#FAFAFA',
  },
  resultTitle: { fontWeight: 'bold', fontSize: 15, marginBottom: 10, textAlign: 'center' },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  resultLabel: { flex: 1, fontSize: 13, color: '#2C3E50', marginRight: 8 },
  resultAmount: { fontSize: 13, fontWeight: '600', color: '#2C3E50' },
  creditAmount: { color: '#27AE60' },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#BDC3C7',
  },
  totalLabel: { fontSize: 15, fontWeight: 'bold', color: '#2C3E50' },
  totalAmount: { fontSize: 15, fontWeight: 'bold' },

  smsBtn: {
    marginTop: 14,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  smsBtnDisabled: { opacity: 0.6 },
  smsBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },

  addBtn: {
    borderWidth: 2,
    borderColor: '#E67E22',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 14,
  },
  addBtnText: { color: '#E67E22', fontWeight: 'bold', fontSize: 15 },

  calculateBtn: {
    backgroundColor: '#E67E22',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#E67E22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  calculateBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },

  grandTotal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  grandTotalTitle: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#E67E22',
    marginBottom: 10,
    textAlign: 'center',
  },
  grandTotalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  grandTotalLabel: { fontSize: 13, color: '#2C3E50' },
  grandTotalAmount: { fontSize: 13, color: '#2C3E50' },
  grandTotalDivider: { height: 1, backgroundColor: '#BDC3C7', marginVertical: 8 },

  sendAllBtn: {
    backgroundColor: '#1B4F72',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#1B4F72',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  sendAllBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },

  bold: { fontWeight: 'bold' },
});
