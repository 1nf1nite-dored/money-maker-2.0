import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Chip } from "@/components/Chip";
import { Modal } from "@/components/Modal";
import { colors, spacing, fontSize } from "@/theme";
import { formatCurrency, formatRelativeTime, formatDateTime } from "@/utils/formatters";
import {
  getCustomerBalances,
  getPaymentHistory,
  recordDebtPayment,
} from "@/database/debtService";
import { sendDebtReminder } from "@/utils/whatsapp";
import { CustomerBalance, DebtPayment } from "@/types";

export default function DebtScreen() {
  const [customers, setCustomers] = useState<CustomerBalance[]>([]);
  const [detailCustomer, setDetailCustomer] = useState<CustomerBalance | null>(null);
  const [history, setHistory] = useState<DebtPayment[]>([]);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [detailVisible, setDetailVisible] = useState(false);

  const load = useCallback(async () => {
    setCustomers(await getCustomerBalances());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openDetail = async (c: CustomerBalance) => {
    setDetailCustomer(c);
    setPaymentAmount("");
    setHistory(await getPaymentHistory(c.id));
    setDetailVisible(true);
  };

  const recordPayment = async () => {
    if (!detailCustomer) return;
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) {
      Alert.alert("Enter an amount", "Payment amount must be greater than zero.");
      return;
    }
    await recordDebtPayment(detailCustomer.id, amount);
    setPaymentAmount("");
    const updated = await getCustomerBalances();
    setCustomers(updated);
    const refreshed = updated.find((c) => c.id === detailCustomer.id) ?? null;
    setDetailCustomer(refreshed);
    setHistory(await getPaymentHistory(detailCustomer.id));
  };

  const remind = (c: CustomerBalance) => {
    if (!c.phone) {
      Alert.alert("No phone number", "Add a phone number for this customer during checkout.");
      return;
    }
    sendDebtReminder(c.phone, c.name, c.balance);
  };

  const totalOutstanding = customers.reduce((sum, c) => sum + Math.max(c.balance, 0), 0);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Debt Tracker</Text>
      <Card style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total outstanding</Text>
        <Text style={styles.summaryValue}>{formatCurrency(totalOutstanding)}</Text>
      </Card>

      <FlatList
        data={customers}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xxl }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No customers yet. They're added during credit checkouts.</Text>
        }
        renderItem={({ item }) => {
          const owesMoney = item.balance > 0;
          return (
            <Pressable onPress={() => openDetail(item)}>
              <Card style={styles.customerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.customerName}>{item.name}</Text>
                  <Text style={styles.customerMeta}>{formatRelativeTime(item.lastActivity)}</Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: spacing.xs }}>
                  <Chip
                    label={formatCurrency(item.balance)}
                    tone={owesMoney ? "danger" : "success"}
                  />
                  {owesMoney && item.phone ? (
                    <Pressable onPress={() => remind(item)} hitSlop={8}>
                      <Ionicons name="logo-whatsapp" size={20} color={colors.primary} />
                    </Pressable>
                  ) : null}
                </View>
              </Card>
            </Pressable>
          );
        }}
      />

      <Modal
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        title={detailCustomer?.name ?? "Customer"}
      >
        {detailCustomer ? (
          <>
            <Text style={styles.detailBalance}>{formatCurrency(detailCustomer.balance)}</Text>
            <Text style={styles.detailSub}>Current balance owed</Text>

            <View style={styles.paymentRow}>
              <View style={{ flex: 1 }}>
                <Input
                  placeholder="Payment amount"
                  keyboardType="decimal-pad"
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                />
              </View>
              <Button label="Record" onPress={recordPayment} style={styles.recordButton} />
            </View>

            {detailCustomer.phone ? (
              <Button
                label="Send WhatsApp reminder"
                variant="secondary"
                onPress={() => remind(detailCustomer)}
                style={{ marginBottom: spacing.lg }}
              />
            ) : null}

            <Text style={styles.historyTitle}>Payment history</Text>
            {history.length === 0 ? (
              <Text style={styles.emptyText}>No payments recorded yet.</Text>
            ) : (
              history.map((h) => (
                <View key={h.id} style={styles.historyRow}>
                  <Text style={styles.historyDate}>{formatDateTime(h.createdAt)}</Text>
                  <Text style={styles.historyAmount}>{formatCurrency(h.amount)}</Text>
                </View>
              ))
            )}
          </>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  title: { fontSize: fontSize.xxl, fontWeight: "800", color: colors.textPrimary, marginBottom: spacing.md },
  summaryCard: { marginBottom: spacing.md },
  summaryLabel: { color: colors.textSecondary, fontSize: fontSize.sm },
  summaryValue: { color: colors.warning, fontSize: fontSize.xxl, fontWeight: "800", marginTop: spacing.xs },
  emptyText: { color: colors.textMuted, textAlign: "center", marginTop: spacing.xl },
  customerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  customerName: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "700" },
  customerMeta: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 },
  detailBalance: { color: colors.warning, fontSize: fontSize.xxxl, fontWeight: "800", textAlign: "center" },
  detailSub: { color: colors.textSecondary, fontSize: fontSize.sm, textAlign: "center", marginBottom: spacing.lg },
  paymentRow: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  recordButton: { marginTop: 0 },
  historyTitle: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "700", marginTop: spacing.lg, marginBottom: spacing.sm },
  historyRow: {
    flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  historyDate: { color: colors.textSecondary, fontSize: fontSize.sm },
  historyAmount: { color: colors.primary, fontSize: fontSize.sm, fontWeight: "700" },
});
