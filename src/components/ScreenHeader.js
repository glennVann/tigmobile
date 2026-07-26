import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export function ScreenHeader({ eyebrow, title, subtitle, action, actionLabel = "Open" }) {
  return (
    <View style={styles.header}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action ? (
        <Pressable
          onPress={action}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={styles.action}
        >
          <Text style={styles.actionText}>•••</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16
  },
  copy: {
    flex: 1
  },
  eyebrow: {
    color: theme.colors.teal,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 2.4,
    fontWeight: "800"
  },
  title: {
    marginTop: 7,
    color: theme.colors.ink,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800"
  },
  subtitle: {
    marginTop: 8,
    color: theme.colors.slate,
    fontSize: 16,
    lineHeight: 23
  },
  action: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cloud,
    alignItems: "center",
    justifyContent: "center"
  },
  actionText: {
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 1
  }
});
