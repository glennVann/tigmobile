import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export function ExpandableSection({ title, subtitle, open, onToggle, children }) {
  return (
    <View style={[styles.section, open && styles.sectionOpen]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.header}
      >
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <Text style={styles.chevron}>{open ? "−" : "+"}</Text>
      </Pressable>
      {open ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cloud,
    overflow: "hidden"
  },
  sectionOpen: {
    borderColor: theme.colors.mint
  },
  header: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16
  },
  copy: {
    flex: 1
  },
  title: {
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: "800"
  },
  subtitle: {
    marginTop: 4,
    color: theme.colors.slate,
    fontSize: 13,
    lineHeight: 18
  },
  chevron: {
    width: 30,
    color: theme.colors.teal,
    fontSize: 24,
    textAlign: "center"
  },
  content: {
    gap: 15,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.muted,
    padding: 16
  }
});
