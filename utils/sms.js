import * as SMS from 'expo-sms';
import { Alert } from 'react-native';

/**
 * Send an SMS to a single recipient.
 * @param {string} phone - recipient phone number
 * @param {string} message - SMS body
 */
export async function sendSMS(phone, message) {
  const available = await SMS.isAvailableAsync();
  if (!available) {
    Alert.alert('SMS Not Available', 'SMS is not supported on this device.');
    return false;
  }
  const { result } = await SMS.sendSMSAsync([phone], message);
  return result === 'sent' || result === 'unknown'; // 'unknown' = iOS
}

/**
 * Build the bill SMS message for a KUKU House tenant.
 */
export function buildKukuSMS(houseLetter, tenantName, breakdown) {
  const {
    electricity,
    electricityConstant,
    electricityVariable,
    water,
    garbage,
    arrears,
    rent,
    total,
    consumedUnits,
  } = breakdown;

  const arrearsLine =
    arrears === 0
      ? ''
      : `\n• Arrears: KES ${formatNum(Math.abs(arrears))} ${arrears > 0 ? '(owed)' : '(credit)'}`;

  return (
    `Dear ${tenantName},\n\n` +
    `Your monthly bill for KUKU House – Unit ${houseLetter}:\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `• Rent:       KES ${formatNum(rent)}\n` +
    `• Electricity: KES ${formatNum(electricity)}\n` +
    `    (Base KES 50 + Variable KES ${formatNum(electricityVariable)}\n` +
    `     based on ${consumedUnits} units consumed)\n` +
    `• Water:      KES ${formatNum(water)}\n` +
    `• Garbage:    KES ${formatNum(garbage)}` +
    arrearsLine +
    `\n━━━━━━━━━━━━━━━━━━━━\n` +
    `TOTAL DUE: KES ${formatNum(total)}\n\n` +
    `Please pay promptly. Thank you!`
  );
}

/**
 * Build the bill SMS message for an Inflamable House tenant.
 */
export function buildInflamableSMS(tenantName, breakdown) {
  const { rent, electricity, water, garbage, arrears, misc, miscLabel, total } = breakdown;

  const arrearsLine =
    arrears === 0
      ? ''
      : `\n• Arrears: KES ${formatNum(Math.abs(arrears))} ${arrears > 0 ? '(owed)' : '(credit)'}`;

  const miscLine =
    misc === 0 ? '' : `\n• ${miscLabel || 'Misc'}: KES ${formatNum(misc)}`;

  return (
    `Dear ${tenantName},\n\n` +
    `Your monthly bill for Inflamable House:\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `• Rent:        KES ${formatNum(rent)}\n` +
    `• Electricity: KES ${formatNum(electricity)}\n` +
    `• Water:       KES ${formatNum(water)}\n` +
    `• Garbage:     KES ${formatNum(garbage)}` +
    arrearsLine +
    miscLine +
    `\n━━━━━━━━━━━━━━━━━━━━\n` +
    `TOTAL DUE: KES ${formatNum(total)}\n\n` +
    `Please pay promptly. Thank you!`
  );
}

function formatNum(n) {
  return Number(n).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
