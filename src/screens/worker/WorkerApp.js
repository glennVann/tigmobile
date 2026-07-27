import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";
import { RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../components/AppButton";
import { Card } from "../../components/Card";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { theme } from "../../theme";
import { formatDateTime } from "../../utils/date";

export function WorkerApp() {
  const { user, token, logout } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [activeBookingId, setActiveBookingId] = useState(null);
  const [locationSharing, setLocationSharing] = useState(false);
  const subscriptionRef = useRef(null);

  useEffect(() => {
    void loadBookings();

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
      }
    };
  }, []);

  async function loadBookings() {
    try {
      setRefreshing(true);
      const result = await api.get("/api/workers/bookings", token);
      setBookings(result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load worker bookings.");
    } finally {
      setRefreshing(false);
    }
  }

  async function pushLocation(bookingId, coords) {
    await api.put(`/api/workers/bookings/${bookingId}/location`, {
      latitude: coords.latitude,
      longitude: coords.longitude
    }, token);
    setMessage("Worker location sent to customer tracking.");
    await loadBookings();
  }

  async function updateDiscoverabilityLocation() {
    try {
      setError(null);
      setMessage(null);
      setLocationSharing(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        throw new Error("Location permission is required so customers can find you nearby.");
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      await api.put("/api/workers/location", {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude
      }, token);

      setMessage("Your current location is saved for nearby customer matching.");
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update your worker location.");
    } finally {
      setLocationSharing(false);
    }
  }

  async function startTracking(bookingId) {
    try {
      setError(null);
      setMessage(null);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        throw new Error("Location permission is required to share live booking updates.");
      }

      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
      }

      const current = await Location.getCurrentPositionAsync({});
      await pushLocation(bookingId, current.coords);

      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 25,
          timeInterval: 15000
        },
        async (position) => {
          try {
            await pushLocation(bookingId, position.coords);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to push worker location.");
          }
        }
      );

      setActiveBookingId(bookingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start location sharing.");
    }
  }

  async function decideBooking(bookingId, accept) {
    try {
      setError(null);
      setMessage(null);
      await api.put(`/api/workers/bookings/${bookingId}/decision`, {
        accept,
        reason: accept ? null : "Declined by worker."
      }, token);
      setMessage(accept ? "Booking accepted and customer notified." : "Booking declined and customer notified.");
      if (!accept && activeBookingId === bookingId) {
        stopTracking();
      }
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update booking status.");
    }
  }

  function stopTracking() {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }

    setActiveBookingId(null);
    setMessage("Live location sharing stopped.");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadBookings()} tintColor={theme.colors.teal} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Worker mobile</Text>
            <Text style={styles.title}>Hi, {user.fullName.split(" ")[0]}</Text>
            <Text style={styles.subtitle}>Review your assigned bookings and share live location once a booking has been accepted.</Text>
          </View>
          <AppButton label="Log out" onPress={logout} variant="secondary" />
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Discovery location</Text>
          <Text style={styles.sectionSubtitle}>Share your current location so customers on mobile or web can find you nearby.</Text>
          <AppButton
            label={locationSharing ? "Updating location..." : "Use my current location"}
            onPress={() => void updateDiscoverabilityLocation()}
            variant="secondary"
            disabled={locationSharing}
          />
        </Card>

        {message ? <Text style={styles.success}>{message}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card>
          <Text style={styles.sectionTitle}>Assigned bookings</Text>
          <Text style={styles.sectionSubtitle}>Accept pending requests first, then share live location for confirmed and in-progress bookings.</Text>
          {bookings.map((booking) => {
            const canTrack = booking.status === "Confirmed" || booking.status === "InProgress";
            const isActive = booking.id === activeBookingId;
            const canDecide = booking.status === "Pending";

            return (
              <Card key={booking.id} style={styles.bookingCard}>
                <Text style={styles.workerName}>{booking.customerName}</Text>
                <Text style={styles.meta}>{booking.serviceName}</Text>
                <Text style={styles.meta}>{formatDateTime(booking.startUtc)} to {formatDateTime(booking.endUtc)}</Text>
                <Text style={styles.meta}>Status: {booking.status}</Text>
                {booking.startedAtUtc ? (
                  <Text style={styles.meta}>Session started: {formatDateTime(booking.startedAtUtc)}</Text>
                ) : null}
                {booking.workerLocationUpdatedAt ? (
                  <Text style={styles.meta}>Last location sent: {formatDateTime(booking.workerLocationUpdatedAt)}</Text>
                ) : null}
                {canDecide ? (
                  <View style={styles.buttonGroup}>
                    <AppButton label="Accept booking" onPress={() => void decideBooking(booking.id, true)} />
                    <AppButton label="Decline booking" onPress={() => void decideBooking(booking.id, false)} variant="secondary" />
                  </View>
                ) : null}
                {canTrack ? (
                  <View style={styles.buttonGroup}>
                    <AppButton
                      label={isActive ? "Live sharing active" : "Start live tracking"}
                      onPress={() => void startTracking(booking.id)}
                      disabled={isActive}
                    />
                    {isActive ? <AppButton label="Stop tracking" onPress={stopTracking} variant="secondary" /> : null}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.white
  },
  content: {
    padding: 18,
    gap: 16,
    paddingBottom: 32
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12
  },
  eyebrow: {
    color: theme.colors.teal,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "700"
  },
  title: {
    marginTop: 8,
    fontSize: 30,
    fontWeight: "800",
    color: theme.colors.ink
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.slate,
    maxWidth: "80%"
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: theme.colors.ink
  },
  sectionSubtitle: {
    marginTop: 6,
    marginBottom: 14,
    color: theme.colors.slate,
    lineHeight: 21
  },
  bookingCard: {
    marginTop: 12
  },
  workerName: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.ink
  },
  meta: {
    marginTop: 6,
    color: theme.colors.slate
  },
  buttonGroup: {
    marginTop: 12,
    gap: 10
  },
  success: {
    color: theme.colors.teal,
    fontWeight: "600"
  },
  error: {
    color: theme.colors.danger,
    fontWeight: "600"
  }
});
