import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export function AppButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  compact = false,
  style
}) {
  const primary = variant === "primary";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.button,
        compact && styles.compact,
        primary ? styles.primary : styles.secondary,
        (disabled || loading) && styles.disabled,
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? theme.colors.cloud : theme.colors.teal} />
      ) : (
        <View style={styles.content}>
          {icon ? <Text style={[styles.icon, primary ? styles.primaryLabel : styles.secondaryLabel]}>{icon}</Text> : null}
          <Text style={[styles.label, primary ? styles.primaryLabel : styles.secondaryLabel]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 999,
    paddingHorizontal: 18,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center"
  },
  compact: {
    minHeight: 44,
    paddingHorizontal: 14
  },
  primary: {
    backgroundColor: theme.colors.ink
  },
  secondary: {
    backgroundColor: theme.colors.cloud,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  disabled: {
    opacity: 0.55
  },
  label: {
    fontSize: 16,
    fontWeight: "700"
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  icon: {
    fontSize: 16,
    fontWeight: "800"
  },
  primaryLabel: {
    color: "#fff"
  },
  secondaryLabel: {
    color: theme.colors.ink
  }
});
