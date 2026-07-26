import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

const items = [
  { key: "home", label: "Home", icon: "⌂" },
  { key: "book", label: "Book", icon: "+" },
  { key: "visits", label: "Visits", icon: "✓" },
  { key: "alerts", label: "Alerts", icon: "!" },
  { key: "account", label: "Account", icon: "○" }
];

export function BottomNavigation({ activeKey, onChange, alertCount = 0 }) {
  return (
    <View style={styles.shell}>
      {items.map((item) => {
        const active = activeKey === item.key;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.item}
          >
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
              <Text style={[styles.icon, active && styles.iconActive]}>{item.icon}</Text>
              {item.key === "alerts" && alertCount ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{alertCount > 9 ? "9+" : alertCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.cloud,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 6
  },
  item: {
    flex: 1,
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    gap: 3
  },
  iconWrap: {
    minWidth: 34,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    position: "relative"
  },
  iconWrapActive: {
    backgroundColor: theme.colors.mintSoft
  },
  icon: {
    color: theme.colors.slate,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: "800"
  },
  iconActive: {
    color: theme.colors.teal
  },
  label: {
    color: theme.colors.slate,
    fontSize: 11,
    fontWeight: "700"
  },
  labelActive: {
    color: theme.colors.teal
  },
  badge: {
    position: "absolute",
    right: -4,
    top: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: theme.colors.rose,
    alignItems: "center",
    justifyContent: "center"
  },
  badgeText: {
    color: theme.colors.cloud,
    fontSize: 9,
    fontWeight: "900"
  }
});
