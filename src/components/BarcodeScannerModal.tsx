import React, { useState, useCallback } from "react";
import { Modal, View, Text, StyleSheet, Pressable } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, radius, spacing, fontSize } from "@/theme";

interface BarcodeScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (barcode: string) => void;
  /** Shown above the viewfinder, e.g. "Scan a product to add stock". */
  instructions?: string;
}

// Covers the common retail symbologies for UPC/EAN barcodes referenced in the spec.
const BARCODE_TYPES = ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"];

export function BarcodeScannerModal({
  visible,
  onClose,
  onScanned,
  instructions = "Point the camera at a barcode",
}: BarcodeScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);

  const handleScan = useCallback(
    (result: BarcodeScanningResult) => {
      if (locked) return;
      setLocked(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onScanned(result.data);
    },
    [locked, onScanned]
  );

  // Reset the scan lock every time the modal is (re)opened.
  React.useEffect(() => {
    if (visible) setLocked(false);
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {!permission ? (
          <View style={styles.center}>
            <Text style={styles.infoText}>Checking camera permission…</Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <Ionicons name="camera-outline" size={48} color={colors.textSecondary} />
            <Text style={styles.infoText}>
              Camera access is needed to scan barcodes for stock entry and checkout.
            </Text>
            <Pressable style={styles.permButton} onPress={requestPermission}>
              <Text style={styles.permButtonText}>Grant camera access</Text>
            </Pressable>
            <Pressable style={styles.cancelLink} onPress={onClose}>
              <Text style={styles.cancelLinkText}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
              onBarcodeScanned={locked ? undefined : handleScan}
            />
            <View style={styles.overlay}>
              <View style={styles.topBar}>
                <Pressable onPress={onClose} hitSlop={12} style={styles.closeButton}>
                  <Ionicons name="close" size={26} color={colors.white} />
                </Pressable>
              </View>
              <View style={styles.frame} />
              <Text style={styles.instructions}>{instructions}</Text>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  infoText: { color: colors.textSecondary, textAlign: "center", fontSize: fontSize.md },
  permButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  permButtonText: { color: "#04120C", fontWeight: "700", fontSize: fontSize.md },
  cancelLink: { marginTop: spacing.sm },
  cancelLinkText: { color: colors.textMuted, fontSize: fontSize.sm },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  topBar: {
    position: "absolute",
    top: spacing.xxl,
    right: spacing.lg,
  },
  closeButton: {
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: radius.full,
    padding: spacing.sm,
  },
  frame: {
    width: 260,
    height: 160,
    borderWidth: 3,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    backgroundColor: "transparent",
  },
  instructions: {
    marginTop: spacing.xl,
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: "600",
    textAlign: "center",
    paddingHorizontal: spacing.xl,
  },
});
