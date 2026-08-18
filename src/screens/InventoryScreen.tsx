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
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductByBarcode,
  updateProduct,
} from "@/database/productService";
import { NewProduct, Product } from "@/types";

const emptyForm: NewProduct = {
  name: "",
  barcode: null,
  costPrice: 0,
  sellingPrice: 0,
  stockQuantity: 0,
  minStockThreshold: 5,
};

export default function InventoryScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<NewProduct>(emptyForm);

  const load = useCallback(async () => {
    setProducts(await getAllProducts());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      (p.barcode ?? "").includes(query)
  );

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalVisible(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      barcode: p.barcode,
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      stockQuantity: p.stockQuantity,
      minStockThreshold: p.minStockThreshold,
    });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.name.trim()) {
      Alert.alert("Missing name", "Please enter a product name.");
      return;
    }
    try {
      if (editingId) {
        await updateProduct(editingId, form);
      } else {
        await createProduct(form);
      }
      setModalVisible(false);
      load();
    } catch (e: any) {
      Alert.alert("Could not save", e?.message?.includes("UNIQUE")
        ? "That barcode is already assigned to another product."
        : "Something went wrong saving this product.");
    }
  };

  const confirmDelete = (p: Product) => {
    Alert.alert("Delete product", `Remove "${p.name}" from inventory?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteProduct(p.id);
          load();
        },
      },
    ]);
  };

  const handleScanned = async (barcode: string) => {
    setScannerVisible(false);
    const existing = await getProductByBarcode(barcode);
    if (existing) {
      openEdit(existing);
    } else {
      setEditingId(null);
      setForm({ ...emptyForm, barcode });
      setModalVisible(true);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Inventory</Text>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconButton} onPress={() => setScannerVisible(true)}>
            <Ionicons name="barcode-outline" size={22} color={colors.textPrimary} />
          </Pressable>
          <Pressable style={[styles.iconButton, styles.addButton]} onPress={openNew}>
            <Ionicons name="add" size={24} color="#04120C" />
          </Pressable>
        </View>
      </View>

      <Input
        placeholder="Search by name or barcode"
        value={query}
        onChangeText={setQuery}
        style={styles.search}
      />

      <FlatList
        data={filtered}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No products yet. Tap + to add your first item.</Text>
        }
        renderItem={({ item }) => {
          const low = item.stockQuantity <= item.minStockThreshold;
          return (
            <Pressable onPress={() => openEdit(item)} onLongPress={() => confirmDelete(item)}>
              <Card style={styles.productCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.productMeta}>
                    {item.barcode ? item.barcode : "No barcode"} · Cost {formatCurrency(item.costPrice)}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: spacing.xs }}>
                  <Text style={styles.productPrice}>{formatCurrency(item.sellingPrice)}</Text>
                  <Chip
                    label={`${item.stockQuantity} in stock`}
                    tone={low ? "danger" : "success"}
                  />
                </View>
              </Card>
            </Pressable>
          );
        }}
      />

      <Modal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingId ? "Edit Product" : "New Product"}
      >
        <Input
          label="Product name"
          value={form.name}
          onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
          placeholder="e.g. 500g Sugar"
        />
        <View style={styles.barcodeRow}>
          <View style={{ flex: 1 }}>
            <Input
              label="Barcode"
              value={form.barcode ?? ""}
              onChangeText={(v) => setForm((f) => ({ ...f, barcode: v || null }))}
              placeholder="Scan or type"
            />
          </View>
          <Pressable
            style={styles.scanInlineButton}
            onPress={() => setScannerVisible(true)}
          >
            <Ionicons name="barcode-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>
        <View style={styles.formRow}>
          <View style={{ flex: 1 }}>
            <Input
              label="Cost price"
              keyboardType="decimal-pad"
              value={String(form.costPrice)}
              onChangeText={(v) => setForm((f) => ({ ...f, costPrice: Number(v) || 0 }))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="Selling price"
              keyboardType="decimal-pad"
              value={String(form.sellingPrice)}
              onChangeText={(v) => setForm((f) => ({ ...f, sellingPrice: Number(v) || 0 }))}
            />
          </View>
        </View>
        <View style={styles.formRow}>
          <View style={{ flex: 1 }}>
            <Input
              label="Stock quantity"
              keyboardType="number-pad"
              value={String(form.stockQuantity)}
              onChangeText={(v) => setForm((f) => ({ ...f, stockQuantity: Number(v) || 0 }))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="Low stock alert at"
              keyboardType="number-pad"
              value={String(form.minStockThreshold)}
              onChangeText={(v) => setForm((f) => ({ ...f, minStockThreshold: Number(v) || 0 }))}
            />
          </View>
        </View>
        <Button label={editingId ? "Save changes" : "Add product"} onPress={save} />
        {editingId ? (
          <Button
            label="Delete product"
            variant="danger"
            style={{ marginTop: spacing.sm }}
            onPress={() => {
              const p = products.find((x) => x.id === editingId);
              if (p) {
                setModalVisible(false);
                confirmDelete(p);
              }
            }}
          />
        ) : null}
      </Modal>

      <BarcodeScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScanned={handleScanned}
        instructions="Scan a barcode to add or update stock"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  title: { fontSize: fontSize.xxl, fontWeight: "800", color: colors.textPrimary },
  headerActions: { flexDirection: "row", gap: spacing.sm },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  addButton: { backgroundColor: colors.primary, borderColor: colors.primary },
  search: { marginBottom: spacing.sm },
  list: { paddingBottom: spacing.xxl, gap: spacing.sm },
  emptyText: { color: colors.textMuted, textAlign: "center", marginTop: spacing.xxl },
  productCard: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  productName: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "700" },
  productMeta: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 },
  productPrice: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "700" },
  barcodeRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  scanInlineButton: {
    width: 48,
    height: 48,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  formRow: { flexDirection: "row", gap: spacing.md },
});
