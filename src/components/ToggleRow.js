import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export function ToggleRow({ label, description, value, onChange }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={styles.row}
    >
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      <View style={[styles.track, value && styles.trackActive]}>
        <View style={[styles.thumb, value && styles.thumbActive]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingVertical: 10
  },
  copy: {
    flex: 1
  },
  label: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: "700"
  },
  description: {
    marginTop: 3,
    color: theme.colors.slate,
    fontSize: 13,
    lineHeight: 18
  },
  track: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#CDD2D0",
    padding: 3
  },
  trackActive: {
    backgroundColor: theme.colors.teal
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.cloud
  },
  thumbActive: {
    alignSelf: "flex-end"
  }
});
