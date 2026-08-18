import { Linking, Alert } from "react-native";
import { formatCurrency } from "./formatters";

/** Strips everything except digits and a leading + so wa.me accepts it. */
function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

async function openWhatsApp(phone: string, message: string): Promise<void> {
  const cleanPhone = normalizePhone(phone).replace(/^\+/, "");
  const encoded = encodeURIComponent(message);
  const url = `whatsapp://send?phone=${cleanPhone}&text=${encoded}`;
  const webFallback = `https://wa.me/${cleanPhone}?text=${encoded}`;

  const supported = await Linking.canOpenURL(url);
  try {
    await Linking.openURL(supported ? url : webFallback);
  } catch {
    Alert.alert(
      "WhatsApp not available",
      "Could not open WhatsApp on this device."
    );
  }
}

export function sendDebtReminder(
  phone: string,
  customerName: string,
  balance: number
): Promise<void> {
  const message = `Hi ${customerName}, this is a friendly reminder from The Money Maker that you currently have an outstanding balance of ${formatCurrency(
    balance
  )}. Kindly settle at your earliest convenience. Thank you!`;
  return openWhatsApp(phone, message);
}

export function sendReceipt(
  phone: string,
  customerName: string,
  total: number,
  saleId: number
): Promise<void> {
  const message = `Hi ${customerName}, thank you for your purchase! Receipt #${saleId} — total ${formatCurrency(
    total
  )}. — The Money Maker`;
  return openWhatsApp(phone, message);
}
