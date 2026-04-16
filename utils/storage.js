import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── KUKU House ───────────────────────────────────────────────────────────────

const KUKU_PREVIOUS_UNITS_KEY = 'kuku_previous_units';
const KUKU_TENANT_DATA_KEY = 'kuku_tenant_data';

/** Save previous units for all KUKU tenants {A, B, C} */
export async function saveKukuPreviousUnits(units) {
  try {
    await AsyncStorage.setItem(KUKU_PREVIOUS_UNITS_KEY, JSON.stringify(units));
  } catch (e) {
    console.error('Error saving KUKU previous units', e);
  }
}

/** Load previous units for KUKU tenants – returns { A: 0, B: 0, C: 0 } by default */
export async function loadKukuPreviousUnits() {
  try {
    const raw = await AsyncStorage.getItem(KUKU_PREVIOUS_UNITS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading KUKU previous units', e);
  }
  return { A: 0, B: 0, C: 0 };
}

/** Persist tenant names + phones so they are not re-typed every month */
export async function saveKukuTenantData(data) {
  try {
    await AsyncStorage.setItem(KUKU_TENANT_DATA_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving KUKU tenant data', e);
  }
}

export async function loadKukuTenantData() {
  try {
    const raw = await AsyncStorage.getItem(KUKU_TENANT_DATA_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading KUKU tenant data', e);
  }
  return null;
}

// ─── Inflamable House ─────────────────────────────────────────────────────────

const INFLAMABLE_TENANT_DATA_KEY = 'inflamable_tenant_data';

export async function saveInflamableTenantData(data) {
  try {
    await AsyncStorage.setItem(INFLAMABLE_TENANT_DATA_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving Inflamable tenant data', e);
  }
}

export async function loadInflamableTenantData() {
  try {
    const raw = await AsyncStorage.getItem(INFLAMABLE_TENANT_DATA_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading Inflamable tenant data', e);
  }
  return null;
}
