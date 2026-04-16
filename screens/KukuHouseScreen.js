import React, { useState, useEffect, useCallback } from 'react';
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
  saveKukuPreviousUnits,
  loadKukuPreviousUnits,
  saveKukuTenantData,
  loadKukuTenantData,
} from '../utils/storage';
import { sendSMS, buildKukuSMS } from '../utils/sms';

// ─── Constants ────────────────────────────────────────────────────────────────
const HOUSES = ['A', 'B', 'C'];
const CONSTANT_BILL_TOTAL = 150;   // KES 150 split equally → 50 per tenant
const CONSTANT_PER_TENANT = CONSTANT_BILL_TOTAL / 3;   // = 50
const VARIABLE_POOL = 2250;        // KES 2250 shared by units consumed

function emptyTenant() {
  return { name: '', phone: '', currentUnits: '', water: '', garbage: '', arrears: '', rent: '' };
}

function toNum(str) {
  const n = parseFloat(str);
  return isNaN(n) ? 0 : n;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function KukuHouseScreen() {
  const [loading, setLoading] = useState(true);
  const [previousUnits, setPreviousUnits] = useState({ A: 0, B: 0, C: 0 });
  const [tenants, setTenants] = useState({
    A: emptyTenant(),
    B: emptyTenant(),
    C: emptyTenant(),
  });
  const [results, setResults] = useState(null);   // null = not yet calculated
  const [sending, setSending] = useState({});

  // ── Load saved data on mount ──────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const [prevUnits, savedData] = await Promise.all([
        loadKukuPreviousUnits(),
        loadKukuTenantData(),
      ]);
      setPreviousUnits(prevUnits);
      if (savedData) {
        setTenants(prev => {
          const updated = { ...prev };
          HOUSES.forEach(h => {
            if (savedData[h]) {
              updated[h] = { ...updated[h], name: savedData[h].name || '', phone: savedData[h].phone || '' };
            }
          });
          return updated;
        });
      }
      setLoading(false);
    })();
  }, []);

  // ── Persist tenant names + phones whenever they change ────────────────────
  const persistTenantData = useCallback(async (updatedTenants) => {
    const toSave = {};
    HOUSES.forEach(h => {
      toSave[h] = { name: updatedTenants[h].name, phone: updatedTenants[h].phone };
    });
    await saveKukuTenantData(toSave);
  }, []);

  // ── Field update helper ───────────────────────────────────────────────────
  const updateField = (house, field, value) => {
    setTenants(prev => {
      const updated = { ...prev, [house]: { ...prev[house], [field]: value } };
      if (field === 'name' || field === 'phone') {
        persistTenantData(updated);
      }
      return updated;
    });
    setResults(null); // clear results when inputs change
  };

  // ── Calculate ─────────────────────────────────────────────────────────────
  const calculate = () => {
    // Validate required fields
    for (const h of HOUSES) {
      if (!tenants[h].name.trim()) {
        Alert.alert('Missing Info', `Please enter a name for House ${h}.`);
        return;
      }
      if (!tenants[h].phone.trim()) {
        Alert.alert('Missing Info', `Please enter a phone number for House ${h}.`);
        return;
      }
      if (tenants[h].currentUnits === '') {
        Alert.alert('Missing Info', `Please enter current meter units for House ${h}.`);
        return;
      }
    }

    // Units consumed per tenant
    const consumed = {};
    HOUSES.forEach(h => {
      const curr = toNum(tenants[h].currentUnits);
      const prev = previousUnits[h] || 0;
      consumed[h] = Math.max(0, curr - prev);
    });

    const totalConsumed = HOUSES.reduce((sum, h) => sum + consumed[h], 0);

    // Variable bill per tenant
    const calc = {};
    HOUSES.forEach(h => {
      const variableBill =
        totalConsumed === 0
          ? VARIABLE_POOL / 3  // split equally if no units recorded yet
          : (consumed[h] / totalConsumed) * VARIABLE_POOL;

      const electricity = CONSTANT_PER_TENANT + variableBill;
      const water = toNum(tenants[h].water);
      const garbage = toNum(tenants[h].garbage);
      const arrears = toNum(tenants[h].arrears);  // positive = owed, negative = credit
      const rent = toNum(tenants[h].rent);
      const total = electricity + water + garbage + arrears + rent;

      calc[h] = {
        consumed: consumed[h],
        electricityConstant: CONSTANT_PER_TENANT,
        electricityVariable: parseFloat(variableBill.toFixed(2)),
        electricity: parseFloat(electricity.toFixed(2)),
        water,
        garbage,
        arrears,
        rent,
        total: parseFloat(total.toFixed(2)),
      };
    });

    setResults(calc);
  };

  // ── Save units for next month ─────────────────────────────────────────────
  const saveUnitsForNextMonth = () => {
    Alert.alert(
      'Save Units for Next Month',
      'This will set the current meter readings as the new previous units. Do this at the END of the billing month.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          style: 'default',
          onPress: async () => {
            const newPrev = {};
            HOUSES.forEach(h => { newPrev[h] = toNum(tenants[h].currentUnits); });
            await saveKukuPreviousUnits(newPrev);
            setPreviousUnits(newPrev);
            // Clear current unit inputs
            setTenants(prev => {
              const updated = { ...prev };
              HOUSES.forEach(h => { updated[h] = { ...updated[h], currentUnits: '' }; });
              return updated;
            });
            setResults(null);
            Alert.alert('Saved', 'Previous units updated. Ready for next month.');
          },
        },
      ],
    );
  };

  // ── Send SMS ──────────────────────────────────────────────────────────────
  const sendBillSMS = async (house) => {
    if (!results) return;
    const t = tenants[house];
    const r = results[house];
    setSending(prev => ({ ...prev, [house]: true }));
    try {
      const message = buildKukuSMS(house, t.name, {
        electricity: r.electricity,
        electricityConstant: r.electricityConstant,
        electricityVariable: r.electricityVariable,
        water: r.water,
        garbage: r.garbage,
        arrears: r.arrears,
        rent: r.rent,
        total: r.total,
        consumedUnits: r.consumed,
      });
      await sendSMS(t.phone, message);
    } finally {
      setSending(prev => ({ ...prev, [house]: false }));
    }
  };

  const sendAllSMS = async () => {
    for (const h of HOUSES) {
      await sendBillSMS(h);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1B4F72" />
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
          <Text style={styles.infoTitle}>KUKU House – Electricity Formula</Text>
          <Text style={styles.infoText}>
            Base: KES 150 ÷ 3 tenants = <Text style={styles.bold}>KES 50 per tenant</Text>
          </Text>
          <Text style={styles.infoText}>
            Variable: KES 2,250 shared proportionally by units consumed
          </Text>
          <Text style={styles.infoText}>
            Total Electricity = KES 50 + proportional share of KES 2,250
          </Text>
        </View>

        {/* ── Tenant Cards ── */}
        {HOUSES.map(house => (
          <TenantCard
            key={house}
            house={house}
            tenant={tenants[house]}
            previousUnits={previousUnits[house] || 0}
            onChange={(field, value) => updateField(house, field, value)}
            result={results ? results[house] : null}
            onSendSMS={() => sendBillSMS(house)}
            sending={!!sending[house]}
          />
        ))}

        {/* ── Action Buttons ── */}
        <TouchableOpacity style={styles.calculateBtn} onPress={calculate}>
          <Text style={styles.calculateBtnText}>Calculate Monthly Bills</Text>
        </TouchableOpacity>

        {results && (
          <>
            {/* Grand Total Summary */}
            <View style={styles.grandTotal}>
              <Text style={styles.grandTotalTitle}>Summary</Text>
              {HOUSES.map(h => (
                <View key={h} style={styles.grandTotalRow}>
                  <Text style={styles.grandTotalLabel}>House {h} – {tenants[h].name || 'Unnamed'}</Text>
                  <Text style={styles.grandTotalAmount}>KES {fmt(results[h].total)}</Text>
                </View>
              ))}
              <View style={styles.grandTotalDivider} />
              <View style={styles.grandTotalRow}>
                <Text style={[styles.grandTotalLabel, styles.bold]}>Total Collected</Text>
                <Text style={[styles.grandTotalAmount, styles.bold]}>
                  KES {fmt(HOUSES.reduce((s, h) => s + results[h].total, 0))}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.sendAllBtn} onPress={sendAllSMS}>
              <Text style={styles.sendAllBtnText}>Send SMS to All Tenants</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Save Units ── */}
        <TouchableOpacity style={styles.saveUnitsBtn} onPress={saveUnitsForNextMonth}>
          <Text style={styles.saveUnitsBtnText}>
            Save Current Units for Next Month
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Tenant Card Sub-component ─────────────────────────────────────────────
function TenantCard({ house, tenant, previousUnits, onChange, result, onSendSMS, sending }) {
  const houseColors = { A: '#1B4F72', B: '#1D6A39', C: '#7D3C98' };
  const color = houseColors[house] || '#1B4F72';

  return (
    <View style={[styles.card, { borderLeftColor: color }]}>
      {/* Card Header */}
      <View style={[styles.cardHeader, { backgroundColor: color }]}>
        <Text style={styles.cardHouseLabel}>HOUSE {house}</Text>
      </View>

      {/* Tenant Info */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Tenant Information</Text>
        <LabeledInput
          label="Tenant Name"
          value={tenant.name}
          onChangeText={v => onChange('name', v)}
          placeholder="Full name"
        />
        <LabeledInput
          label="Phone Number"
          value={tenant.phone}
          onChangeText={v => onChange('phone', v)}
          placeholder="+254 7XX XXX XXX"
          keyboardType="phone-pad"
        />
      </View>

      {/* Electricity Units */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Electricity Meter (Units)</Text>
        <View style={styles.unitsRow}>
          <View style={styles.unitBox}>
            <Text style={styles.unitBoxLabel}>Previous Units</Text>
            <Text style={styles.unitBoxValue}>{previousUnits}</Text>
          </View>
          <Text style={styles.unitArrow}>→</Text>
          <View style={[styles.unitBox, styles.unitBoxActive]}>
            <Text style={styles.unitBoxLabel}>Current Units</Text>
            <TextInput
              style={styles.unitBoxInput}
              value={tenant.currentUnits}
              onChangeText={v => onChange('currentUnits', v)}
              placeholder="Enter units"
              keyboardType="numeric"
              placeholderTextColor="#aaa"
            />
          </View>
        </View>
        {tenant.currentUnits !== '' && (
          <Text style={styles.consumedText}>
            Units consumed this month:{' '}
            <Text style={styles.bold}>
              {Math.max(0, toNum(tenant.currentUnits) - previousUnits)} units
            </Text>
          </Text>
        )}
      </View>

      {/* Manual Bills */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Monthly Bills (KES)</Text>
        <LabeledInput
          label="Rent"
          value={tenant.rent}
          onChangeText={v => onChange('rent', v)}
          placeholder="0"
          keyboardType="numeric"
        />
        <LabeledInput
          label="Water Bill"
          value={tenant.water}
          onChangeText={v => onChange('water', v)}
          placeholder="0"
          keyboardType="numeric"
        />
        <LabeledInput
          label="Garbage Collection"
          value={tenant.garbage}
          onChangeText={v => onChange('garbage', v)}
          placeholder="0"
          keyboardType="numeric"
        />
        <LabeledInput
          label="Arrears (negative for credit)"
          value={tenant.arrears}
          onChangeText={v => onChange('arrears', v)}
          placeholder="0  (e.g. -500 for credit)"
          keyboardType="numbers-and-punctuation"
        />
      </View>

      {/* Result */}
      {result && (
        <View style={[styles.resultBox, { borderColor: color }]}>
          <Text style={[styles.resultTitle, { color }]}>Bill Breakdown</Text>
          <ResultRow label="Rent" amount={result.rent} />
          <ResultRow
            label={`Electricity  (KES 50 base + KES ${fmt(result.electricityVariable)} variable)`}
            amount={result.electricity}
          />
          <ResultRow label={`  └ Units consumed: ${result.consumed}`} amount={null} note />
          <ResultRow label="Water" amount={result.water} />
          <ResultRow label="Garbage" amount={result.garbage} />
          {result.arrears !== 0 && (
            <ResultRow
              label={`Arrears ${result.arrears > 0 ? '(owed)' : '(credit)'}`}
              amount={result.arrears}
            />
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL DUE</Text>
            <Text style={[styles.totalAmount, { color }]}>KES {fmt(result.total)}</Text>
          </View>

          <TouchableOpacity
            style={[styles.smsBtn, { backgroundColor: color }, sending && styles.smsBtnDisabled]}
            onPress={onSendSMS}
            disabled={sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.smsBtnText}>
                Send Bill to {tenant.name || `House ${house}`} via SMS
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── Small reusable components ────────────────────────────────────────────────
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

function ResultRow({ label, amount, note }) {
  return (
    <View style={styles.resultRow}>
      <Text style={[styles.resultLabel, note && styles.noteText]}>{label}</Text>
      {amount !== null && amount !== undefined && (
        <Text style={[styles.resultAmount, amount < 0 && styles.creditAmount]}>
          {amount < 0 ? `-KES ${fmt(Math.abs(amount))}` : `KES ${fmt(amount)}`}
        </Text>
      )}
    </View>
  );
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function toNum(str) {
  const n = parseFloat(str);
  return isNaN(n) ? 0 : n;
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EAF2FF' },
  content: { padding: 14 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#1B4F72', fontSize: 15 },

  infoBanner: {
    backgroundColor: '#D6EAF8',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#1B4F72',
  },
  infoTitle: { fontWeight: 'bold', color: '#1B4F72', fontSize: 14, marginBottom: 6 },
  infoText: { color: '#2C3E50', fontSize: 12, marginBottom: 2, lineHeight: 18 },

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
  },
  cardHouseLabel: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 1,
  },

  section: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#EAF2FF',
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

  unitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  unitBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#BDC3C7',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    backgroundColor: '#F2F3F4',
  },
  unitBoxActive: { backgroundColor: '#EBF5FB', borderColor: '#3498DB' },
  unitBoxLabel: { fontSize: 11, color: '#7F8C8D', marginBottom: 4 },
  unitBoxValue: { fontSize: 20, fontWeight: 'bold', color: '#2C3E50' },
  unitBoxInput: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1B4F72',
    textAlign: 'center',
    width: '100%',
  },
  unitArrow: { fontSize: 20, color: '#7F8C8D' },
  consumedText: { fontSize: 12, color: '#5D6D7E', marginBottom: 6, textAlign: 'center' },

  resultBox: {
    margin: 12,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 14,
    backgroundColor: '#F8F9FA',
  },
  resultTitle: {
    fontWeight: 'bold',
    fontSize: 15,
    marginBottom: 10,
    textAlign: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  resultLabel: { flex: 1, fontSize: 13, color: '#2C3E50', marginRight: 8 },
  noteText: { color: '#7F8C8D', fontStyle: 'italic', fontSize: 12 },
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

  calculateBtn: {
    backgroundColor: '#1B4F72',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#1B4F72',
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
    color: '#1B4F72',
    marginBottom: 10,
    textAlign: 'center',
  },
  grandTotalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  grandTotalLabel: { fontSize: 13, color: '#2C3E50' },
  grandTotalAmount: { fontSize: 13, color: '#2C3E50' },
  grandTotalDivider: { height: 1, backgroundColor: '#BDC3C7', marginVertical: 8 },

  sendAllBtn: {
    backgroundColor: '#E67E22',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#E67E22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  sendAllBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },

  saveUnitsBtn: {
    backgroundColor: '#27AE60',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#27AE60',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  saveUnitsBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

  bold: { fontWeight: 'bold' },
});
