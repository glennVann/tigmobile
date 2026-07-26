import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export function SectionHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16
  },
  copy: {
    flex: 1
  },
  title: {
    color: theme.colors.ink,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "800"
  },
  subtitle: {
    marginTop: 5,
    color: theme.colors.slate,
    fontSize: 14,
    lineHeight: 20
  },
  action: {
    paddingVertical: 3,
    color: theme.colors.teal,
    fontSize: 14,
    fontWeight: "800"
  }
});
