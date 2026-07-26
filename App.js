import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { LoginScreen } from "./src/screens/LoginScreen";
import { CustomerApp } from "./src/screens/customer/CustomerApp";
import { WorkerApp } from "./src/screens/worker/WorkerApp";
import { theme } from "./src/theme";

function Root() {
  const { isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingShell}>
        <ActivityIndicator size="large" color={theme.colors.teal} />
        <Text style={styles.loadingText}>Loading Tig Mobile...</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (user.role === "Customer") {
    return <CustomerApp />;
  }

  if (user.role === "Worker") {
    return <WorkerApp />;
  }

  return (
    <SafeAreaView style={styles.loadingShell}>
      <View style={styles.unsupportedCard}>
        <Text style={styles.unsupportedTitle}>Unsupported role</Text>
        <Text style={styles.loadingText}>Mobile access is currently enabled for customers and workers only.</Text>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Root />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingShell: {
    flex: 1,
    backgroundColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  loadingText: {
    marginTop: 12,
    color: theme.colors.slate,
    fontSize: 16,
    textAlign: "center"
  },
  unsupportedCard: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24
  },
  unsupportedTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: theme.colors.ink
  }
});
