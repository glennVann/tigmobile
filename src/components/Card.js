import { StyleSheet, View } from "react-native";
import { theme } from "../theme";

export function Card({ children, style, tone = "default" }) {
  return (
    <View
      style={[
        styles.card,
        tone === "soft" && styles.soft,
        tone === "accent" && styles.accent,
        style
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.cloud,
    borderRadius: theme.radius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: theme.colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 2
  },
  soft: {
    backgroundColor: theme.colors.muted,
    shadowOpacity: 0
  },
  accent: {
    backgroundColor: theme.colors.sand,
    borderColor: "#F2D8CA"
  }
});
