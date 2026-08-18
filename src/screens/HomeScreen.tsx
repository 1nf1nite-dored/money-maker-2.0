import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/Card";
import { colors, spacing, fontSize, radius } from "@/theme";
import { formatCurrency } from "@/utils/formatters";
import { getTodaySalesStats } from "@/database/salesService";
import { getLowStockProducts } from "@/database/productService";
import { getTotalOutstandingDebt } from "@/database/debtService";
import { DashboardStats, Product } from "@/types";

export default function HomeScreen() {
  const [stats, setStats] = useState<DashboardStats>({
    todaySalesTotal: 0,
    todayProfit: 0,
    todayTransactionCount: 0,
    lowStockCount: 0,
    totalOutstandingDebt: 0,
  });
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [sales, low, debt] = await Promise.all([
      getTodaySalesStats(),
      getLowStockProducts(),
      getTotalOutstandingDebt(),
    ]);
    setStats({
      todaySalesTotal: sales.total,
      todayProfit: sales.profit,
      todayTransactionCount: sales.count,
      lowStockCount: low.length,
      totalOutstandingDebt: debt,
    });
    setLowStock(low.slice(0, 5));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <Text style={styles.greeting}>The Money Maker</Text>
      <Text style={styles.subGreeting}>Here's how today is going</Text>

      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <Ionicons name="cash-outline" size={22} color={colors.primary} />
          <Text style={styles.statValue}>{formatCurrency(stats.todaySalesTotal)}</Text>
          <Text style={styles.statLabel}>Today's Sales</Text>
        </Card>
        <Card style={styles.statCard}>
          <Ionicons name="trending-up-outline" size={22} color={colors.primary} />
          <Text style={styles.statValue}>{formatCurrency(stats.todayProfit)}</Text>
          <Text style={styles.statLabel}>Today's Profit</Text>
        </Card>
      </View>

      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <Ionicons name="receipt-outline" size={22} color={colors.textSecondary} />
          <Text style={styles.statValue}>{stats.todayTransactionCount}</Text>
          <Text style={styles.statLabel}>Transactions</Text>
        </Card>
        <Card style={styles.statCard}>
          <Ionicons name="people-outline" size={22} color={colors.warning} />
          <Text style={[styles.statValue, { color: colors.warning }]}>
            {formatCurrency(stats.totalOutstandingDebt)}
          </Text>
          <Text style={styles.statLabel}>Outstanding Debt</Text>
        </Card>
      </View>

      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="alert-circle-outline" size={20} color={colors.warning} />
          <Text style={styles.sectionTitle}>Low Stock ({stats.lowStockCount})</Text>
        </View>
        {lowStock.length === 0 ? (
          <Text style={styles.emptyText}>Everything is well stocked.</Text>
        ) : (
          lowStock.map((p) => (
            <View key={p.id} style={styles.lowStockRow}>
              <Text style={styles.lowStockName}>{p.name}</Text>
              <Text style={styles.lowStockQty}>{p.stockQuantity} left</Text>
            </View>
          ))
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  greeting: { fontSize: fontSize.xxl, fontWeight: "800", color: colors.textPrimary },
  subGreeting: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.lg },
  statRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  statCard: { flex: 1, gap: spacing.xs },
  statValue: { fontSize: fontSize.xl, fontWeight: "800", color: colors.textPrimary },
  statLabel: { fontSize: fontSize.xs, color: colors.textSecondary },
  section: { marginTop: spacing.sm },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.md, fontWeight: "700", color: colors.textPrimary },
  emptyText: { color: colors.textMuted, fontSize: fontSize.sm },
  lowStockRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  lowStockName: { color: colors.textPrimary, fontSize: fontSize.sm },
  lowStockQty: { color: colors.warning, fontSize: fontSize.sm, fontWeight: "700" },
});
