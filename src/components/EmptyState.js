import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "./AppButton";
import { theme } from "../theme";

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <View style={styles.container}>
      <View style={styles.mark}>
        <Text style={styles.markText}>T</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    borderRadius: theme.radius.xl,
    paddingHorizontal: 20,
    paddingVertical: 28,
    backgroundColor: theme.colors.muted
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.mintSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  markText: {
    color: theme.colors.teal,
    fontSize: 18,
    fontWeight: "900"
  },
  title: {
    marginTop: 14,
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center"
  },
  description: {
    marginTop: 7,
    color: theme.colors.slate,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center"
  },
  action: {
    alignSelf: "stretch",
    marginTop: 18
  }
});
