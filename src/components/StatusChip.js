import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

function getTone(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized.includes("confirm") || normalized.includes("complete")) return "success";
  if (normalized.includes("cancel") || normalized.includes("reject")) return "danger";
  return "pending";
}

export function StatusChip({ label }) {
  const tone = getTone(label);
  return (
    <View style={[styles.chip, styles[tone]]}>
      <Text style={[styles.label, styles[`${tone}Text`]]}>{label || "Unknown"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6
  },
  label: {
    fontSize: 12,
    fontWeight: "800"
  },
  success: { backgroundColor: theme.colors.mintSoft },
  successText: { color: theme.colors.teal },
  pending: { backgroundColor: "#FFF4D9" },
  pendingText: { color: "#8A6414" },
  danger: { backgroundColor: "#FDECEC" },
  dangerText: { color: theme.colors.danger }
});
