import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Chip } from "@/components/Chip";
import { Modal } from "@/components/Modal";
import { BarcodeScannerModal } from "@/components/BarcodeScannerModal";
import { colors, spacing, fontSize, radius } from "@/theme";
import { formatCurrency } from "@/utils/formatters";
import {
  getAllProducts,
  getProductByBarcode,
  searchProducts,
} from "@/database/productService";
import { checkoutSale } from "@/database/salesService";
import { getAllCustomers, createCustomer } from "@/database/debtService";
import { sendReceipt } from "@/utils/whatsapp";
import { CartLine, Customer, PaymentMethod, Product } from "@/types";

export default function SalesScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [amountPaidInput, setAmountPaidInput] = useState("");
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setProducts(await getAllProducts());
    setCustomers(await getAllCustomers());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const results = query.trim() ? products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()) || (p.barcode ?? "").includes(query)
  ) : products;

  const total = cart.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

  const addToCart = (p: Product) => {
    if (p.stockQuantity <= 0) {
      Alert.alert("Out of stock", `${p.name} has no stock available.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) {
        if (existing.quantity >= p.stockQuantity) {
          Alert.alert("Not enough stock", `Only ${p.stockQuantity} of ${p.name} in stock.`);
          return prev;
        }
        return prev.map((l) =>
          l.productId === p.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          productId: p.id,
          name: p.name,
          unitPrice: p.sellingPrice,
          costPrice: p.costPrice,
          quantity: 1,
          stockQuantity: p.stockQuantity,
        },
      ];
    });
  };

  const changeQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.productId !== productId) return l;
          const nextQty = l.quantity + delta;
          if (nextQty > l.stockQuantity) {
            Alert.alert("Not enough stock", `Only ${l.stockQuantity} available.`);
            return l;
          }
          return { ...l, quantity: nextQty };
        })
        .filter((l) => l.quantity > 0)
    );
  };

  const handleScanned = async (barcode: string) => {
    setScannerVisible(false);
    const product = await getProductByBarcode(barcode);
    if (!product) {
      Alert.alert("Not found", "No product matches that barcode.");
      return;
    }
    addToCart(product);
  };

  const openCheckout = () => {
    if (cart.length === 0) {
      Alert.alert("Cart is empty", "Add at least one item before checkout.");
      return;
    }
    setPaymentMethod("cash");
    setAmountPaidInput(total.toFixed(2));
    setSelectedCustomer(null);
    setCheckoutVisible(true);
  };

  const addCustomerInline = async () => {
    if (!newCustomerName.trim()) return;
    const id = await createCustomer({
      name: newCustomerName.trim(),
      phone: newCustomerPhone.trim() || null,
    });
    const updated = await getAllCustomers();
    setCustomers(updated);
    const found = updated.find((c) => c.id === id) ?? null;
    setSelectedCustomer(found);
    setNewCustomerName("");
    setNewCustomerPhone("");
  };

  const confirmCheckout = async () => {
    const amountPaid = paymentMethod === "credit" ? Number(amountPaidInput) || 0 : total;
    if (paymentMethod === "credit" && !selectedCustomer) {
      Alert.alert("Select a customer", "Credit sales must be linked to a customer.");
      return;
    }
    setProcessing(true);
    try {
      const saleId = await checkoutSale({
        cart,
        customerId: selectedCustomer?.id ?? null,
        paymentMethod,
        amountPaid,
      });
      setCheckoutVisible(false);
      setCart([]);
      load();

      if (selectedCustomer?.phone) {
        Alert.alert(
          "Sale complete",
          `Sale #${saleId} recorded. Send a WhatsApp receipt to ${selectedCustomer.name}?`,
          [
            { text: "No thanks", style: "cancel" },
            {
              text: "Send receipt",
              onPress: () =>
                sendReceipt(selectedCustomer.phone!, selectedCustomer.name, total, saleId),
            },
          ]
        );
      } else {
        Alert.alert("Sale complete", `Sale #${saleId} recorded.`);
      }
    } catch (e) {
      Alert.alert("Checkout failed", "Something went wrong recording this sale.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Sales</Text>
        <Pressable style={styles.iconButton} onPress={() => setScannerVisible(true)}>
          <Ionicons name="barcode-outline" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <Input
        placeholder="Search products to add"
        value={query}
        onChangeText={setQuery}
        style={styles.search}
      />

      <FlatList
        data={results}
        keyExtractor={(p) => String(p.id)}
        horizontal={false}
        style={{ maxHeight: 220 }}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}
        renderItem={({ item }) => (
          <Pressable onPress={() => addToCart(item)}>
            <Card style={styles.productRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productMeta}>{item.stockQuantity} in stock</Text>
              </View>
              <Text style={styles.productPrice}>{formatCurrency(item.sellingPrice)}</Text>
              <Ionicons name="add-circle" size={26} color={colors.primary} style={{ marginLeft: spacing.sm }} />
            </Card>
          </Pressable>
        )}
      />

      <Text style={styles.cartTitle}>Cart</Text>
      <FlatList
        data={cart}
        keyExtractor={(l) => String(l.productId)}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}
        ListEmptyComponent={<Text style={styles.emptyText}>Cart is empty — search or scan to add items.</Text>}
        renderItem={({ item }) => (
          <Card style={styles.cartRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productMeta}>{formatCurrency(item.unitPrice)} each</Text>
            </View>
            <View style={styles.qtyControls}>
              <Pressable style={styles.qtyButton} onPress={() => changeQty(item.productId, -1)}>
                <Ionicons name="remove" size={18} color={colors.textPrimary} />
              </Pressable>
              <Text style={styles.qtyText}>{item.quantity}</Text>
              <Pressable style={styles.qtyButton} onPress={() => changeQty(item.productId, 1)}>
                <Ionicons name="add" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>
            <Text style={styles.lineTotal}>{formatCurrency(item.unitPrice * item.quantity)}</Text>
          </Card>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
        </View>
        <Button label="Checkout" onPress={openCheckout} />
      </View>

      <BarcodeScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScanned={handleScanned}
        instructions="Scan a product to add it to the cart"
      />

      <Modal visible={checkoutVisible} onClose={() => setCheckoutVisible(false)} title="Checkout">
        <Text style={styles.checkoutTotal}>{formatCurrency(total)}</Text>

        <Text style={styles.label}>Payment method</Text>
        <View style={styles.methodRow}>
          {(["cash", "mobile_money", "credit"] as PaymentMethod[]).map((m) => (
            <Chip
              key={m}
              label={m === "mobile_money" ? "Mobile Money" : m === "credit" ? "Credit" : "Cash"}
              tone={paymentMethod === m ? "success" : "default"}
              selected={paymentMethod === m}
              onPress={() => {
                setPaymentMethod(m);
                if (m !== "credit") setAmountPaidInput(total.toFixed(2));
              }}
            />
          ))}
        </View>

        {paymentMethod === "credit" ? (
          <>
            <Text style={styles.label}>Customer</Text>
            <FlatList
              data={customers}
              horizontal
              keyExtractor={(c) => String(c.id)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}
              renderItem={({ item }) => (
                <Chip
                  label={item.name}
                  tone={selectedCustomer?.id === item.id ? "success" : "default"}
                  selected={selectedCustomer?.id === item.id}
                  onPress={() => setSelectedCustomer(item)}
                />
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>No customers yet — add one below.</Text>}
            />
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}>
                <Input placeholder="New customer name" value={newCustomerName} onChangeText={setNewCustomerName} />
              </View>
              <View style={{ flex: 1 }}>
                <Input placeholder="Phone (optional)" value={newCustomerPhone} onChangeText={setNewCustomerPhone} keyboardType="phone-pad" />
              </View>
            </View>
            <Button label="Add customer" variant="secondary" onPress={addCustomerInline} style={{ marginBottom: spacing.md }} />
            <Input
              label="Amount paid now (rest goes on their tab)"
              keyboardType="decimal-pad"
              value={amountPaidInput}
              onChangeText={setAmountPaidInput}
            />
          </>
        ) : null}

        <Button label="Confirm Sale" onPress={confirmCheckout} loading={processing} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  title: { fontSize: fontSize.xxl, fontWeight: "800", color: colors.textPrimary },
  iconButton: {
    width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.bgElevated,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border,
  },
  search: { marginBottom: spacing.sm },
  productRow: { flexDirection: "row", alignItems: "center" },
  productName: { color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: "700" },
  productMeta: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 },
  productPrice: { color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: "700" },
  cartTitle: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "700", marginTop: spacing.md, marginBottom: spacing.sm },
  cartRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  qtyControls: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  qtyButton: {
    width: 28, height: 28, borderRadius: radius.sm, backgroundColor: colors.bgElevated,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border,
  },
  qtyText: { color: colors.textPrimary, fontWeight: "700", minWidth: 20, textAlign: "center" },
  lineTotal: { color: colors.textPrimary, fontWeight: "700", minWidth: 70, textAlign: "right" },
  emptyText: { color: colors.textMuted, fontSize: fontSize.sm },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.md },
  totalLabel: { color: colors.textSecondary, fontSize: fontSize.md },
  totalValue: { color: colors.primary, fontSize: fontSize.xl, fontWeight: "800" },
  checkoutTotal: { color: colors.primary, fontSize: fontSize.xxxl, fontWeight: "800", textAlign: "center", marginBottom: spacing.lg },
  label: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600", marginBottom: spacing.sm },
  methodRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md, flexWrap: "wrap" },
  formRow: { flexDirection: "row", gap: spacing.md },
});
