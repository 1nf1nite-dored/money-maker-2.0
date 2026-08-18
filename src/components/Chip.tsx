import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { colors, radius, spacing, fontSize } from "@/theme";

type Tone = "default" | "success" | "warning" | "danger";

interface ChipProps {
  label: string;
  tone?: Tone;
  onPress?: () => void;
  selected?: boolean;
}

export function Chip({ label, tone = "default", onPress, selected }: ChipProps) {
  const toneStyle = toneStyles[tone];
  const Wrapper = onPress ? Pressable : View;
  return (
    <Wrapper
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: toneStyle.bg, borderColor: toneStyle.border },
        selected && styles.selected,
      ]}
    >
      <Text style={[styles.text, { color: toneStyle.text }]}>{label}</Text>
    </Wrapper>
  );
}

const toneStyles: Record<Tone, { bg: string; border: string; text: string }> = {
  default: { bg: colors.bgElevated, border: colors.border, text: colors.textSecondary },
  success: { bg: colors.primaryMuted, border: colors.primary, text: colors.primary },
  warning: { bg: colors.warningMuted, border: colors.warning, text: colors.warning },
  danger: { bg: colors.dangerMuted, border: colors.danger, text: colors.danger },
};

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    alignSelf: "flex-start",
  },
  selected: { borderWidth: 2 },
  text: { fontSize: fontSize.xs, fontWeight: "600" },
});
