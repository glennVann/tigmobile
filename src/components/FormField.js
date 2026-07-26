import { StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "../theme";

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  required = false,
  error,
  multiline = false,
  keyboardType = "default",
  autoCapitalize = "sentences",
  textContentType,
  maxLength
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8B9299"
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        textContentType={textContentType}
        maxLength={maxLength}
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 7
  },
  label: {
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: "800"
  },
  required: {
    color: theme.colors.danger
  },
  input: {
    minHeight: 54,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cloud,
    paddingHorizontal: 15,
    paddingVertical: 13,
    color: theme.colors.ink,
    fontSize: 16
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: "top"
  },
  inputError: {
    borderColor: theme.colors.danger
  },
  error: {
    color: theme.colors.danger,
    fontSize: 13,
    lineHeight: 18
  }
});
