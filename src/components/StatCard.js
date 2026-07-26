import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export function StatCard({ label, value, tone = "neutral" }) {
  return (
    <View style={[styles.card, tone === "mint" && styles.mint, tone === "peach" && styles.peach]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 104,
    borderRadius: theme.radius.lg,
    padding: 16,
    backgroundColor: theme.colors.muted,
    justifyContent: "space-between"
  },
  mint: {
    backgroundColor: theme.colors.mintSoft
  },
  peach: {
    backgroundColor: theme.colors.sand
  },
  label: {
    color: theme.colors.slate,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  value: {
    marginTop: 8,
    color: theme.colors.ink,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800"
  }
});
