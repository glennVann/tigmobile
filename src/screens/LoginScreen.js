import { useState } from "react";
import { KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { Card } from "../components/Card";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { theme } from "../theme";

export function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Tig Mobile</Text>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Sign in to browse care workers, request bookings, and keep track of your care visits.
          </Text>
          <Text style={styles.meta}>API: {api.baseUrl}</Text>
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Sign in</Text>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Email"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            placeholder="Password"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            style={styles.input}
            value={password}
            onChangeText={setPassword}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <AppButton label={loading ? "Signing in..." : "Sign in"} onPress={handleLogin} disabled={loading} />
          <View style={styles.demoCard}>
            <Text style={styles.demoTitle}>What you can do here</Text>
            <Text style={styles.demoText}>Customers can find care, request bookings, and follow visit updates.</Text>
            <Text style={styles.demoText}>Workers can review assigned visits and share location updates when needed.</Text>
          </View>
        </Card>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.white
  },
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center"
  },
  hero: {
    marginBottom: 24,
    paddingHorizontal: 4
  },
  eyebrow: {
    color: theme.colors.rose,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontSize: 12,
    fontWeight: "700"
  },
  title: {
    marginTop: 10,
    fontSize: 38,
    fontWeight: "800",
    color: theme.colors.ink,
    lineHeight: 42
  },
  subtitle: {
    marginTop: 12,
    color: theme.colors.slate,
    fontSize: 16,
    lineHeight: 24
  },
  meta: {
    marginTop: 10,
    fontSize: 12,
    color: theme.colors.slate
  },
  formCard: {
    gap: 14
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: theme.colors.ink
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: theme.colors.ink
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14
  },
  demoCard: {
    marginTop: 6,
    backgroundColor: theme.colors.mintSoft,
    borderRadius: 18,
    padding: 14
  },
  demoTitle: {
    fontWeight: "700",
    color: theme.colors.ink,
    marginBottom: 6
  },
  demoText: {
    color: theme.colors.slate,
    lineHeight: 20
  }
});
