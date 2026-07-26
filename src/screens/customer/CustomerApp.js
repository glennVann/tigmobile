import * as Location from "expo-location";
import { Audio } from "expo-av";
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Linking, Platform, Pressable, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { AppButton } from "../../components/AppButton";
import { BottomNavigation } from "../../components/BottomNavigation";
import { Card } from "../../components/Card";
import { EmptyState as AppEmptyState } from "../../components/EmptyState";
import { ScreenHeader } from "../../components/ScreenHeader";
import { SectionHeader } from "../../components/SectionHeader";
import { StatCard } from "../../components/StatCard";
import { StatusChip } from "../../components/StatusChip";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { theme } from "../../theme";
import { formatCurrency, formatDateTime, formatDistance } from "../../utils/date";
import { CustomerProfileScreen } from "./CustomerProfileScreen";

const notificationChime = require("../../assets/notification-chime.wav");

function CustomerTabButton({ active, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.processStepButton, active && styles.processStepButtonActive]}>
      <Text style={[styles.processStepButtonText, active && styles.processStepButtonTextActive]}>{label}</Text>
    </Pressable>
  );
}

function SelectChip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chipButton, active && styles.chipButtonActive]}>
      <Text style={[styles.chipButtonText, active && styles.chipButtonTextActive]}>{label}</Text>
    </Pressable>
  );
}

function CheckboxButton({ label, checked, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.checkboxButton, checked && styles.checkboxButtonActive]}>
      <View style={[styles.checkboxBox, checked && styles.checkboxBoxActive]}>
        {checked ? <Text style={styles.checkboxMark}>✓</Text> : null}
      </View>
      <Text style={[styles.checkboxLabel, checked && styles.checkboxLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function getWorkerPhotoUri(worker) {
  if (!worker?.profileImageUrl) return null;
  return `${api.baseUrl}${worker.profileImageUrl}`;
}

function getUserPhotoUri(user) {
  if (!user?.profileImageUrl) return null;
  if (user.profileImageUrl.startsWith("http")) {
    return user.profileImageUrl;
  }
  return `${api.baseUrl}${user.profileImageUrl}`;
}

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function getFirstName(name) {
  return name.split(" ").filter(Boolean)[0] || name;
}

function buildDateKey(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function matchesDateKey(startUtc, endUtc, dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
  const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);
  const slotStart = new Date(startUtc);
  const slotEnd = new Date(endUtc);
  return slotEnd > startOfDay && slotStart < endOfDay;
}

function getDateKeysForSlot(startUtc, endUtc) {
  const slotStart = new Date(startUtc);
  const slotEnd = new Date(endUtc);
  const cursor = new Date(slotStart.getFullYear(), slotStart.getMonth(), slotStart.getDate());
  const endDate = new Date(slotEnd.getFullYear(), slotEnd.getMonth(), slotEnd.getDate());
  const keys = [];

  while (cursor <= endDate) {
    keys.push(buildDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return keys;
}

function getMinutesForSlotOnDate(startUtc, endUtc, dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
  const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);
  const slotStart = new Date(startUtc);
  const slotEnd = new Date(endUtc);
  const overlapStart = Math.max(slotStart.getTime(), startOfDay.getTime());
  const overlapEnd = Math.min(slotEnd.getTime(), endOfDay.getTime());

  if (overlapEnd <= overlapStart) {
    return 0;
  }

  return Math.round((overlapEnd - overlapStart) / 60000);
}

function formatDateChoice(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const value = new Date(year, month - 1, day);
  return value.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function buildHourKey(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:00`;
}

function getDateFromHourKey(hourKey) {
  const [datePart, timePart] = hourKey.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour] = timePart.split(":").map(Number);
  return new Date(year, month - 1, day, hour, 0, 0, 0);
}

function getThreeHourOptionsForSlotOnDate(startUtc, endUtc, dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
  const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);
  const slotStart = new Date(startUtc);
  const slotEnd = new Date(endUtc);
  const overlapStart = new Date(Math.max(slotStart.getTime(), startOfDay.getTime()));
  const overlapEnd = new Date(Math.min(slotEnd.getTime(), endOfDay.getTime()));

  if (overlapEnd <= overlapStart) {
    return [];
  }

  const roundedStart = new Date(overlapStart);
  roundedStart.setMinutes(0, 0, 0);
  if (roundedStart < overlapStart) {
    roundedStart.setHours(roundedStart.getHours() + 1);
  }

  const hourKeys = [];
  const cursor = new Date(roundedStart);
  while (new Date(cursor.getTime() + 3 * 60 * 60 * 1000) <= overlapEnd) {
    hourKeys.push(buildHourKey(cursor));
    cursor.setHours(cursor.getHours() + 1);
  }

  return hourKeys;
}

function formatHourChoice(hourKey) {
  return getDateFromHourKey(hourKey).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatThreeHourBlock(hourKey) {
  const start = getDateFromHourKey(hourKey);
  const end = new Date(start);
  end.setHours(end.getHours() + 3);
  return `${start.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  })} to ${end.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  })}`;
}

function slotMatchesHourChoice(startUtc, endUtc, hourKey) {
  const hourStart = getDateFromHourKey(hourKey);
  const hourEnd = new Date(hourStart);
  hourEnd.setHours(hourEnd.getHours() + 3);
  const slotStart = new Date(startUtc);
  const slotEnd = new Date(endUtc);
  return slotStart <= hourStart && slotEnd >= hourEnd;
}

function formatHourTotal(totalMinutes) {
  const totalHours = totalMinutes / 60;
  const roundedHours = Number.isInteger(totalHours) ? totalHours.toString() : totalHours.toFixed(1);
  return `${roundedHours} hour${totalHours === 1 ? "" : "s"} available`;
}

export function CustomerApp() {
  const { user, token, logout } = useAuth();
  const [tab, setTab] = useState("welcome");
  const [workers, setWorkers] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [openCategories, setOpenCategories] = useState({});
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [trackingBooking, setTrackingBooking] = useState(null);
  const [selectedBrowseServiceIds, setSelectedBrowseServiceIds] = useState([]);
  const [selectedBrowseDate, setSelectedBrowseDate] = useState("");
  const [expandedBrowseDate, setExpandedBrowseDate] = useState("");
  const [selectedBrowseHour, setSelectedBrowseHour] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState("");
  const [customerLocation, setCustomerLocation] = useState(null);
  const [locationMessage, setLocationMessage] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const processScrollRef = useRef(null);
  const processMeasurementsRef = useRef({});
  const previousUnreadCountRef = useRef(null);
  const notificationSoundRef = useRef(null);
  const [processViewportWidth, setProcessViewportWidth] = useState(0);

  const processTabs = [
    { key: "services", label: "Service" },
    { key: "schedule", label: "Time" },
    { key: "browse", label: "Worker" },
    { key: "book", label: "Book" },
    { key: "bookings", label: "Visits" }
  ];

  function slideProcess(direction) {
    const currentIndex = processTabs.findIndex((processTab) => processTab.key === tab);
    const nextIndex = Math.min(
      processTabs.length - 1,
      Math.max(0, currentIndex + direction)
    );
    setTab(processTabs[nextIndex].key);
  }

  useEffect(() => {
    if (!processViewportWidth) {
      return;
    }

    const activeMeasurement = processMeasurementsRef.current[tab];
    if (!activeMeasurement || !processScrollRef.current) {
      return;
    }

    const targetX = Math.max(
      0,
      activeMeasurement.x + activeMeasurement.width / 2 - processViewportWidth / 2
    );

    processScrollRef.current.scrollTo({ x: targetX, animated: true });
  }, [processViewportWidth, tab]);

  useEffect(() => {
    return () => {
      if (notificationSoundRef.current) {
        void notificationSoundRef.current.unloadAsync();
      }
    };
  }, []);

  useEffect(() => {
    if (previousUnreadCountRef.current == null) {
      previousUnreadCountRef.current = unreadNotificationCount;
      return;
    }

    if (unreadNotificationCount > previousUnreadCountRef.current) {
      void playNotificationTone();
    }

    previousUnreadCountRef.current = unreadNotificationCount;
  }, [unreadNotificationCount]);

  useEffect(() => {
    void loadInitialData();
  }, [customerLocation]);

  useEffect(() => {
    if (!selectedWorker) {
      setAvailability([]);
      setSelectedServiceId("");
      setSelectedSlot(null);
      setNotes("");
      return;
    }

    const nextService = services.find((service) =>
      selectedBrowseServiceIds.includes(service.id) && selectedWorker.services.includes(service.name)
    ) || services.find((service) => selectedWorker.services.includes(service.name));

    setSelectedServiceId(nextService?.id ?? "");
    setSelectedSlot(null);
    setNotes("");
    void loadAvailability(selectedWorker.workerProfileId);
  }, [selectedBrowseServiceIds, selectedWorker, services]);

  useEffect(() => {
    if (!trackingBooking) return;

    const timer = setInterval(() => {
      void refreshTracking();
    }, 15000);

    return () => clearInterval(timer);
  }, [trackingBooking]);

  const workerServices = useMemo(() => {
    if (!selectedWorker) return [];
    return services.filter((service) => selectedWorker.services.includes(service.name));
  }, [selectedWorker, services]);

  const selectedBrowseServices = useMemo(
    () => services.filter((service) => selectedBrowseServiceIds.includes(service.id)),
    [selectedBrowseServiceIds, services]
  );

  const categoryPriceByName = useMemo(() => {
    const prices = new Map();
    categories.forEach((category) => {
      prices.set(category.name, category.basePrice);
    });
    return prices;
  }, [categories]);

  const groupedServices = useMemo(() => {
    const groups = new Map();

    services.forEach((service) => {
      const key = service.category || "Care services";
      const existing = groups.get(key) || [];
      existing.push(service);
      groups.set(key, existing);
    });

    return Array.from(groups.entries());
  }, [services]);

  useEffect(() => {
    if (!groupedServices.length) {
      return;
    }

    setOpenCategories((current) => {
      if (Object.keys(current).length > 0) {
        return current;
      }

      return { [groupedServices[0][0]]: true };
    });
  }, [groupedServices]);

  const serviceFilteredWorkers = useMemo(() => {
    if (!selectedBrowseServices.length) {
      return [];
    }

    return workers.filter((worker) =>
      selectedBrowseServices.some((service) => worker.services.includes(service.name))
    );
  }, [selectedBrowseServices, workers]);

  const [workerAvailabilityById, setWorkerAvailabilityById] = useState({});

  useEffect(() => {
    if (!serviceFilteredWorkers.length) {
      setWorkerAvailabilityById({});
      return;
    }

    let cancelled = false;

    async function loadWorkerAvailabilityForDate() {
      const entries = await Promise.all(
        serviceFilteredWorkers.map(async (worker) => {
          try {
            const slots = await api.get(`/api/customers/workers/${worker.workerProfileId}/availability`, token);
            return [worker.workerProfileId, slots || []];
          } catch {
            return [worker.workerProfileId, []];
          }
        })
      );

      if (!cancelled) {
        setWorkerAvailabilityById(Object.fromEntries(entries));
      }
    }

    void loadWorkerAvailabilityForDate();

    return () => {
      cancelled = true;
    };
  }, [serviceFilteredWorkers, token]);

  const dateOptions = useMemo(() => {
    if (!selectedBrowseServices.length) {
      return [];
    }

    const todayKey = buildDateKey(new Date());
    const optionMap = new Map();

    Object.values(workerAvailabilityById).forEach((slots) => {
      (slots || []).forEach((slot) => {
        getDateKeysForSlot(slot.startUtc, slot.endUtc).forEach((dateKey) => {
          if (dateKey >= todayKey) {
            const existing = optionMap.get(dateKey) || { hourMap: new Map(), totalMinutes: 0 };
            getThreeHourOptionsForSlotOnDate(slot.startUtc, slot.endUtc, dateKey).forEach((hourKey) => {
              existing.hourMap.set(hourKey, hourKey);
            });
            existing.totalMinutes += getMinutesForSlotOnDate(slot.startUtc, slot.endUtc, dateKey);
            optionMap.set(dateKey, existing);
          }
        });
      });
    });

    return Array.from(optionMap.entries())
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([dateKey, value]) => ({
        dateKey,
        hourKeys: Array.from(value.hourMap.values()).sort(),
        totalMinutes: value.totalMinutes
      }));
  }, [selectedBrowseServices.length, workerAvailabilityById]);

  useEffect(() => {
    if (!selectedBrowseDate) {
      return;
    }

    if (!dateOptions.some((option) => option.dateKey === selectedBrowseDate)) {
      setSelectedBrowseDate("");
      setSelectedBrowseHour("");
    }
  }, [dateOptions, selectedBrowseDate]);

  useEffect(() => {
    if (!expandedBrowseDate) {
      return;
    }

    if (!dateOptions.some((option) => option.dateKey === expandedBrowseDate)) {
      setExpandedBrowseDate("");
    }
  }, [dateOptions, expandedBrowseDate]);

  useEffect(() => {
    if (!selectedBrowseDate || !selectedBrowseHour) {
      return;
    }

    const selectedDateOption = dateOptions.find((option) => option.dateKey === selectedBrowseDate);
    if (!selectedDateOption?.hourKeys.includes(selectedBrowseHour)) {
      setSelectedBrowseHour("");
    }
  }, [dateOptions, selectedBrowseDate, selectedBrowseHour]);

  function toggleBrowseDate(dateKey) {
    setSelectedBrowseDate((current) => {
      if (current !== dateKey) {
        setSelectedBrowseHour("");
      }
      return dateKey;
    });
    setExpandedBrowseDate((current) => current === dateKey ? "" : dateKey);
  }

  const filteredWorkers = useMemo(() => {
    if (!selectedBrowseServices.length) {
      return [];
    }

    if (!selectedBrowseDate) {
      return serviceFilteredWorkers;
    }

    return serviceFilteredWorkers.filter((worker) =>
      (workerAvailabilityById[worker.workerProfileId] || []).some((slot) =>
        matchesDateKey(slot.startUtc, slot.endUtc, selectedBrowseDate)
        && (!selectedBrowseHour || slotMatchesHourChoice(slot.startUtc, slot.endUtc, selectedBrowseHour))
      )
    );
  }, [selectedBrowseDate, selectedBrowseHour, selectedBrowseServices, serviceFilteredWorkers, workerAvailabilityById]);

  async function loadInitialData() {
    try {
      setRefreshing(true);
      setError(null);
      const workerPath = customerLocation
        ? `/api/customers/workers?customerLatitude=${encodeURIComponent(customerLocation.latitude)}&customerLongitude=${encodeURIComponent(customerLocation.longitude)}`
        : "/api/customers/workers";
      const [workerResult, serviceResult, categoryResult, bookingResult, notificationResult] = await Promise.all([
        api.get(workerPath, token),
        api.get("/api/public/services"),
        api.get("/api/public/service-categories"),
        api.get("/api/customers/bookings", token),
        api.get("/api/notifications?limit=10", token)
      ]);
      setWorkers(workerResult.workers || []);
      setServices(serviceResult || []);
      setCategories(categoryResult || []);
      setBookings(bookingResult || []);
      setNotifications(notificationResult?.notifications || []);
      setUnreadNotificationCount(notificationResult?.unreadCount || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load mobile data.");
    } finally {
      setRefreshing(false);
    }
  }

  async function markNotificationRead(notificationId) {
    try {
      await api.post(`/api/notifications/${notificationId}/read`, {}, token);
      setNotifications((current) =>
        current.map((item) => item.id === notificationId ? { ...item, isRead: true } : item)
      );
      setUnreadNotificationCount((current) => Math.max(0, current - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark notification as read.");
    }
  }

  async function markAllNotificationsRead() {
    try {
      await api.post("/api/notifications/read-all", {}, token);
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadNotificationCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark all notifications as read.");
    }
  }

  async function loadAvailability(workerProfileId) {
    try {
      const slots = await api.get(`/api/customers/workers/${workerProfileId}/availability`, token);
      setAvailability(slots || []);
    } catch (err) {
      setAvailability([]);
      setError(err instanceof Error ? err.message : "Unable to load worker availability.");
    }
  }

  async function useCurrentLocation() {
    try {
      setError(null);
      setLocationMessage(null);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        throw new Error("Location permission is required to sort workers nearest to you.");
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      setCustomerLocation({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude
      });
      setLocationMessage("Showing workers nearest to your current location first.");
    } catch (err) {
      setCustomerLocation(null);
      setLocationMessage(null);
      setError(err instanceof Error ? err.message : "Unable to use your current location.");
    }
  }

  async function playNotificationTone() {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true
      });

      if (notificationSoundRef.current) {
        await notificationSoundRef.current.unloadAsync();
        notificationSoundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(notificationChime, {
        shouldPlay: true,
        volume: 0.45
      });

      notificationSoundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded || !status.didJustFinish) {
          return;
        }

        sound.setOnPlaybackStatusUpdate(null);
        void sound.unloadAsync();
        if (notificationSoundRef.current === sound) {
          notificationSoundRef.current = null;
        }
      });
    } catch {
      // Keep notification updates functional even if audio playback is unavailable.
    }
  }

  function beginBooking(worker) {
    setMessage(null);
    setError(null);
    setSelectedWorker(worker);
    setTab("book");
  }

  function toggleBrowseService(serviceId) {
    setSelectedBrowseServiceIds((current) =>
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId]
    );
    setSelectedBrowseDate("");
    setExpandedBrowseDate("");
    setSelectedBrowseHour("");
    setSelectedWorker(null);
    setSelectedServiceId("");
    setSelectedSlot(null);
    setMessage(null);
    setError(null);
  }

  const filteredAvailability = useMemo(() => {
    if (!selectedBrowseDate) {
      return availability;
    }

    return availability.filter((slot) => matchesDateKey(slot.startUtc, slot.endUtc, selectedBrowseDate));
  }, [availability, selectedBrowseDate]);

  const preferredAvailability = useMemo(() => {
    if (!selectedBrowseHour) {
      return [];
    }

    return filteredAvailability.filter((slot) => slotMatchesHourChoice(slot.startUtc, slot.endUtc, selectedBrowseHour));
  }, [filteredAvailability, selectedBrowseHour]);

  const orderedAvailability = useMemo(() => {
    if (!preferredAvailability.length) {
      return filteredAvailability;
    }

    const preferredIds = new Set(preferredAvailability.map((slot) => slot.id));
    return [
      ...preferredAvailability,
      ...filteredAvailability.filter((slot) => !preferredIds.has(slot.id))
    ];
  }, [filteredAvailability, preferredAvailability]);

  useEffect(() => {
    if (!selectedWorker) {
      return;
    }

    if (!orderedAvailability.length) {
      setSelectedSlot(null);
      return;
    }

    if (preferredAvailability.length) {
      if (!selectedSlot || !preferredAvailability.some((slot) => slot.id === selectedSlot.id)) {
        setSelectedSlot(preferredAvailability[0]);
      }
      return;
    }

    if (selectedSlot && !orderedAvailability.some((slot) => slot.id === selectedSlot.id)) {
      setSelectedSlot(null);
    }
  }, [orderedAvailability, preferredAvailability, selectedSlot, selectedWorker]);

  function toggleCategory(category) {
    setOpenCategories((current) => ({
      ...current,
      [category]: !current[category]
    }));
  }

  function exitBooking() {
    setSelectedWorker(null);
    setSelectedServiceId("");
    setSelectedSlot(null);
    setNotes("");
    setTab("browse");
  }

  async function createBooking() {
    if (!selectedWorker || !selectedServiceId || !selectedSlot) {
      setError("Select a worker, service, and available time slot first.");
      return;
    }

    try {
      setError(null);
      const created = await api.post("/api/customers/bookings", {
        workerProfileId: selectedWorker.workerProfileId,
        serviceId: selectedServiceId,
        startUtc: selectedSlot.startUtc,
        endUtc: selectedSlot.endUtc,
        notes
      }, token);
      setMessage(`Booking request sent to ${created.workerName}.`);
      await loadInitialData();
      exitBooking();
      setTab("bookings");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create booking.");
    }
  }

  async function refreshTracking() {
    if (!trackingBooking) return;
    try {
      const liveTracking = await api.get(`/api/customers/bookings/${trackingBooking.bookingId}/tracking`, token);
      setTrackingBooking(liveTracking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh worker tracking.");
    }
  }

  async function openTracking(booking) {
    try {
      setError(null);
      const tracking = await api.get(`/api/customers/bookings/${booking.id}/tracking`, token);
      setTrackingBooking(tracking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load worker tracking.");
    }
  }

  function openInMaps() {
    if (trackingBooking?.workerLatitude == null || trackingBooking?.workerLongitude == null) return;
    const latitude = trackingBooking.workerLatitude;
    const longitude = trackingBooking.workerLongitude;
    const url = Platform.OS === "ios"
      ? `http://maps.apple.com/?ll=${latitude},${longitude}&q=${encodeURIComponent(trackingBooking.workerName)}`
      : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodeURIComponent(trackingBooking.workerName)})`;
    void Linking.openURL(url);
  }

  const bookingFlowTabs = new Set(["services", "schedule", "browse", "book"]);
  const activeDestination = tab === "welcome"
    ? "home"
    : bookingFlowTabs.has(tab)
      ? "book"
      : tab === "bookings"
        ? "visits"
        : tab === "notifications"
          ? "alerts"
          : "account";

  async function selectDestination(destination) {
    setMessage(null);
    setError(null);
    if (destination === "home") {
      setTab("welcome");
      return;
    }
    if (destination === "book") {
      setTab(selectedBrowseServiceIds.length ? "schedule" : "services");
      return;
    }
    if (destination === "visits") {
      setTab("bookings");
      return;
    }
    if (destination === "alerts") {
      setTab("notifications");
      try {
        const notificationResult = await api.get("/api/notifications?limit=10", token);
        setNotifications(notificationResult?.notifications || []);
        setUnreadNotificationCount(notificationResult?.unreadCount || 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load notifications.");
      }
      return;
    }
    setTab("account");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadInitialData()} tintColor={theme.colors.teal} />}
      >
        <ScreenHeader
          eyebrow="Tig Homecare"
          title={tab === "welcome" ? `Welcome, ${user.fullName.split(" ")[0]}` : (
            activeDestination === "book" ? "Book care" :
            activeDestination === "visits" ? "Your visits" :
            activeDestination === "alerts" ? "Notifications" : "Your account"
          )}
          subtitle={tab === "welcome"
            ? "Trusted care, organized around you."
            : activeDestination === "book"
              ? "We’ll guide you through each step."
              : null}
          action={() => void selectDestination("account")}
          actionLabel="Open account"
        />

        {bookingFlowTabs.has(tab) ? (
          <View style={styles.processSliderRow}>
            <Pressable
              onPress={() => slideProcess(-1)}
              style={styles.processSliderChevronButton}
            >
              <Text style={styles.processSliderChevron}>‹</Text>
            </Pressable>

            <ScrollView
              ref={processScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onLayout={(event) => setProcessViewportWidth(event.nativeEvent.layout.width)}
              contentContainerStyle={styles.tabRow}
              style={styles.processSliderTrack}
            >
              {processTabs.map((processTab) => (
                <View
                  key={processTab.key}
                  style={styles.processStepItem}
                  onLayout={(event) => {
                    const { x, width } = event.nativeEvent.layout;
                    processMeasurementsRef.current[processTab.key] = { x, width };
                  }}
                >
                  <CustomerTabButton
                    active={tab === processTab.key}
                    label={processTab.label}
                    onPress={() => setTab(processTab.key)}
                  />
                </View>
              ))}
            </ScrollView>

            <Pressable
              onPress={() => slideProcess(1)}
              style={styles.processSliderChevronButton}
            >
              <Text style={styles.processSliderChevron}>›</Text>
            </Pressable>
          </View>
        ) : null}

        {message ? <Text style={styles.success}>{message}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {tab === "welcome" ? (
          <>
            <Card tone="accent">
              <Text style={styles.homeEyebrow}>My care</Text>
              <Text style={styles.homeHeroTitle}>Care should feel simple.</Text>
              <Text style={styles.homeHeroBody}>
                Choose the support you need and find an approved care worker who fits your schedule.
              </Text>
              <AppButton
                label="Book care"
                icon="→"
                onPress={() => setTab("services")}
                style={styles.homeHeroButton}
              />
            </Card>

            <View style={styles.statsRow}>
              <StatCard label="Your visits" value={bookings.length} tone="mint" />
              <StatCard label="Services selected" value={selectedBrowseServices.length} tone="peach" />
            </View>

            <Card>
              <SectionHeader
                title="What would you like to do?"
                subtitle="Your most useful care actions in one place."
              />
              <View style={styles.quickActionList}>
                <Pressable onPress={() => setTab("services")} style={styles.quickAction}>
                  <View style={styles.quickActionMark}><Text style={styles.quickActionMarkText}>+</Text></View>
                  <View style={styles.quickActionCopy}>
                    <Text style={styles.quickActionTitle}>Arrange new care</Text>
                    <Text style={styles.quickActionSubtitle}>Choose a service, time, and worker</Text>
                  </View>
                  <Text style={styles.quickActionChevron}>›</Text>
                </Pressable>
                <Pressable onPress={() => setTab("bookings")} style={styles.quickAction}>
                  <View style={styles.quickActionMark}><Text style={styles.quickActionMarkText}>✓</Text></View>
                  <View style={styles.quickActionCopy}>
                    <Text style={styles.quickActionTitle}>Review your visits</Text>
                    <Text style={styles.quickActionSubtitle}>See requests, confirmed visits, and tracking</Text>
                  </View>
                  <Text style={styles.quickActionChevron}>›</Text>
                </Pressable>
                <Pressable onPress={() => void selectDestination("alerts")} style={styles.quickAction}>
                  <View style={styles.quickActionMark}><Text style={styles.quickActionMarkText}>!</Text></View>
                  <View style={styles.quickActionCopy}>
                    <Text style={styles.quickActionTitle}>Check notifications</Text>
                    <Text style={styles.quickActionSubtitle}>
                      {unreadNotificationCount
                        ? `${unreadNotificationCount} update${unreadNotificationCount === 1 ? "" : "s"} need your attention`
                        : "You’re all caught up"}
                    </Text>
                  </View>
                  <Text style={styles.quickActionChevron}>›</Text>
                </Pressable>
              </View>
            </Card>

            <Card>
              <SectionHeader
                title="Recent care"
                subtitle="Your latest booking activity."
                actionLabel={bookings.length ? "View all" : undefined}
                onAction={bookings.length ? () => setTab("bookings") : undefined}
              />
              {bookings.length ? (
                <View style={styles.homeBooking}>
                  <View style={styles.homeBookingTop}>
                    <Text style={styles.homeBookingService}>{bookings[0].serviceName}</Text>
                    <StatusChip label={bookings[0].status} />
                  </View>
                  <Text style={styles.homeBookingWorker}>{bookings[0].workerName}</Text>
                  <Text style={styles.homeBookingDate}>{formatDateTime(bookings[0].startUtc)}</Text>
                </View>
              ) : (
                <AppEmptyState
                  title="No visits yet"
                  description="When you’re ready, we’ll guide you through your first care booking."
                  actionLabel="Start booking"
                  onAction={() => setTab("services")}
                />
              )}
            </Card>
          </>
        ) : null}

        {tab === "services" ? (
          <Card>
            <Text style={styles.sectionTitle}>Choose a service</Text>
            <Text style={styles.sectionSubtitle}>Start here so we can show care workers who offer the support you need.</Text>
            {groupedServices.map(([category, categoryServices]) => (
              <View key={category} style={styles.serviceGroup}>
                <Pressable onPress={() => toggleCategory(category)} style={styles.categoryButton}>
                  <View style={styles.categoryButtonCopy}>
                    <Text style={styles.categoryButtonTitle}>{category}</Text>
                    {categoryPriceByName.has(category) ? (
                      <View style={styles.categoryPriceBadge}>
                        <Text style={styles.categoryPriceBadgeText}>
                          Start at {formatCurrency(Number(categoryPriceByName.get(category) ?? 0))}
                        </Text>
                      </View>
                    ) : null}
                    {selectedBrowseServices.some((service) => service.category === category) ? (
                      <View style={styles.selectedCategoryBadge}>
                        <Text style={styles.selectedCategoryBadgeText}>
                          {selectedBrowseServices.filter((service) => service.category === category).length} selected
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.categoryButtonChevron}>{openCategories[category] ? "˄" : "˅"}</Text>
                </Pressable>

                {openCategories[category] ? (
                  <View style={styles.serviceCardList}>
                    {categoryServices.length ? categoryServices.map((service) => (
                      <Pressable
                        key={service.id}
                        onPress={() => toggleBrowseService(service.id)}
                        style={[
                          styles.serviceCard,
                          selectedBrowseServiceIds.includes(service.id) && styles.serviceCardActive
                        ]}
                      >
                        <View style={styles.serviceCardRow}>
                          <View style={[styles.serviceCheckbox, selectedBrowseServiceIds.includes(service.id) && styles.serviceCheckboxActive]}>
                            {selectedBrowseServiceIds.includes(service.id) ? <Text style={styles.serviceCheckboxMark}>✓</Text> : null}
                          </View>
                          <View style={styles.serviceCardCopy}>
                            <Text style={styles.serviceCardTitle}>{service.name}</Text>
                            {service.description ? <Text style={styles.serviceCardDescription}>{service.description}</Text> : null}
                          </View>
                        </View>
                      </Pressable>
                    )) : (
                      <View style={styles.emptyStateCompact}>
                        <Text style={styles.emptyStateText}>No services have been added under this category yet.</Text>
                      </View>
                    )}
                  </View>
                ) : null}
              </View>
            ))}

            <View style={styles.servicesFooter}>
              {selectedBrowseServices.length ? (
                <>
                  <Text style={styles.selectedServiceSummary}>
                    {selectedBrowseServices.length} service{selectedBrowseServices.length === 1 ? "" : "s"} selected
                  </Text>
                  <AppButton label="Choose date and time" onPress={() => setTab("schedule")} />
                </>
              ) : (
                <Text style={styles.emptyStateText}>Select a service to continue.</Text>
              )}
            </View>
          </Card>
        ) : null}

        {tab === "schedule" ? (
          <Card>
            <Text style={styles.sectionTitle}>Choose a date and time</Text>
            <Text style={styles.sectionSubtitle}>Pick a 3-hour time block based on the real availability of matching care workers.</Text>
            {selectedBrowseServices.length ? (
              <>
                <Text style={styles.selectedServiceSummary}>
                  {selectedBrowseServices.length} service{selectedBrowseServices.length === 1 ? "" : "s"} selected
                </Text>
                <Text style={styles.datePrompt}>Choose a date first</Text>
                {dateOptions.length ? (
                  <>
                    <View style={styles.dateOptionList}>
                      {dateOptions.map((option) => {
                        const isActive = selectedBrowseDate === option.dateKey;
                        const isExpanded = expandedBrowseDate === option.dateKey;

                        return (
                          <View
                            key={option.dateKey}
                            style={[
                              styles.dateOptionCard,
                              isActive && styles.dateOptionCardActive
                            ]}
                          >
                            <Pressable
                              onPress={() => toggleBrowseDate(option.dateKey)}
                              style={styles.dateOptionButton}
                            >
                              <View style={styles.dateOptionHeader}>
                                <View style={styles.dateOptionCopy}>
                                  <Text
                                    style={[
                                      styles.dateOptionText,
                                      isActive && styles.dateOptionTextActive
                                    ]}
                                  >
                                    {formatDateChoice(option.dateKey)}
                                  </Text>
                                  <Text style={styles.dateOptionHint}>
                                    {option.hourKeys.length} available 3-hour time block{option.hourKeys.length === 1 ? "" : "s"}
                                  </Text>
                                </View>
                                <Text style={styles.dateOptionChevron}>{isExpanded ? "˄" : "˅"}</Text>
                              </View>
                            </Pressable>

                            {isExpanded ? (
                              <View style={styles.dateOptionHours}>
                                <Text style={styles.dateOptionHoursLabel}>
                                  Available 3-hour times • {formatHourTotal(option.totalMinutes)}
                                </Text>
                                <View style={styles.dateHourList}>
                                  {option.hourKeys.map((hourKey) => (
                                    <Pressable
                                      key={hourKey}
                                      onPress={() => {
                                        setSelectedBrowseDate(option.dateKey);
                                        setSelectedBrowseHour(hourKey);
                                      }}
                                      style={[
                                        styles.dateHourPill,
                                        selectedBrowseDate === option.dateKey
                                          && selectedBrowseHour === hourKey
                                          && styles.dateHourPillActive
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.dateHourPillText,
                                          selectedBrowseDate === option.dateKey
                                            && selectedBrowseHour === hourKey
                                            && styles.dateHourPillTextActive
                                        ]}
                                      >
                                        {formatThreeHourBlock(hourKey)}
                                      </Text>
                                    </Pressable>
                                  ))}
                                </View>
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                    {selectedBrowseDate && selectedBrowseHour ? (
                      <AppButton label="Find care workers" onPress={() => setTab("browse")} />
                    ) : (
                      <Text style={styles.emptyStateText}>Select a date and 3-hour time block to continue.</Text>
                    )}
                  </>
                ) : (
                  <Text style={styles.emptyStateText}>No available dates yet for the selected services.</Text>
                )}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>Choose services first</Text>
                <Text style={styles.emptyStateText}>Start with services so we can build the right available times for you.</Text>
                <View style={styles.cardButton}>
                  <AppButton label="Go to services" onPress={() => setTab("services")} />
                </View>
              </View>
            )}
          </Card>
        ) : null}

        {tab === "browse" ? (
          <Card>
            <Text style={styles.sectionTitle}>Available care workers</Text>
            <Text style={styles.sectionSubtitle}>
              {selectedBrowseServices.length && selectedBrowseDate && selectedBrowseHour
                ? `Showing approved care workers for ${selectedBrowseServices.length} selected service${selectedBrowseServices.length === 1 ? "" : "s"} on ${formatDateChoice(selectedBrowseDate)} at ${formatThreeHourBlock(selectedBrowseHour)}.`
                : selectedBrowseServices.length
                ? `Go to Date & time first so we can filter care workers by availability.`
                : "Choose a service first so we can show the right care workers."}
            </Text>
            <View style={styles.locationBar}>
              <AppButton label="Change service" onPress={() => setTab("services")} variant="secondary" />
              <CheckboxButton
                label="Use my location"
                checked={Boolean(customerLocation)}
                onPress={() => void useCurrentLocation()}
              />
              <AppButton label="Refresh" onPress={() => void loadInitialData()} variant="secondary" />
            </View>
            {locationMessage ? <Text style={styles.locationHint}>{locationMessage}</Text> : null}

            {!selectedBrowseServices.length ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>Pick a service to continue</Text>
                <Text style={styles.emptyStateText}>This keeps the list simpler and easier to browse.</Text>
                <View style={styles.cardButton}>
                  <AppButton label="Go to services" onPress={() => setTab("services")} />
                </View>
              </View>
            ) : null}

            {selectedBrowseServices.length && (!selectedBrowseDate || !selectedBrowseHour) ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>Choose a date and time first</Text>
                <Text style={styles.emptyStateText}>We use your selected date and 3-hour time block to show workers who are actually available.</Text>
                <View style={styles.cardButton}>
                  <AppButton label="Go to date & time" onPress={() => setTab("schedule")} />
                </View>
              </View>
            ) : null}

            {selectedBrowseServices.length && selectedBrowseDate && selectedBrowseHour && !filteredWorkers.length ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>No workers found yet</Text>
                <Text style={styles.emptyStateText}>Try another 3-hour time block, another service, or refresh to check again.</Text>
              </View>
            ) : null}

            {filteredWorkers.map((worker) => (
              <Card key={worker.workerProfileId} style={styles.workerCard}>
                <View style={styles.workerTopRow}>
                  {getWorkerPhotoUri(worker) ? (
                    <Image source={{ uri: getWorkerPhotoUri(worker) }} style={styles.workerPhoto} />
                  ) : (
                    <View style={styles.workerPhotoFallback}>
                      <Text style={styles.workerPhotoInitials}>{getInitials(worker.fullName)}</Text>
                    </View>
                  )}
                    <View style={styles.workerInfo}>
                      <View style={styles.workerHeader}>
                        <Text style={styles.workerName}>I am {getFirstName(worker.fullName)}</Text>
                        {worker === filteredWorkers.find((item) => item.distanceKm != null) ? <Text style={styles.nearestBadge}>Nearest</Text> : null}
                      </View>
                      <Text style={styles.workerHeadline}>{worker.headline}</Text>
                    <View style={styles.locationMetaRow}>
                      <Text style={styles.locationPill}>{worker.city}, {worker.province}</Text>
                      {worker.distanceKm != null ? <Text style={styles.distancePill}>{formatDistance(worker.distanceKm)}</Text> : null}
                    </View>
                  </View>
                </View>
                <View style={styles.cardButton}>
                  <AppButton label="Choose this worker" onPress={() => beginBooking(worker)} />
                </View>
              </Card>
            ))}
          </Card>
        ) : null}

        {tab === "book" ? (
          <Card>
            {selectedWorker ? (
              <>
                <Text style={styles.sectionTitle}>Book {selectedWorker.fullName}</Text>
                <Text style={styles.sectionSubtitle}>
                  {selectedBrowseDate && selectedBrowseHour
                    ? `Choose one offered service and an available slot. We moved ${formatDateChoice(selectedBrowseDate)} at ${formatThreeHourBlock(selectedBrowseHour)} to the top when it matches this worker.`
                    : "Choose one offered service and an available slot."}
                </Text>
                <Text style={styles.meta}>Location: {selectedWorker.city}, {selectedWorker.province}</Text>

                <Text style={styles.label}>Service</Text>
                {workerServices.length ? (
                  <View style={styles.chipWrap}>
                    {workerServices.map((service) => (
                      <SelectChip
                        key={service.id}
                        label={service.name}
                        active={selectedServiceId === service.id}
                        onPress={() => setSelectedServiceId(service.id)}
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={styles.meta}>No services are currently available for this worker.</Text>
                )}

                <Text style={styles.label}>Available times</Text>
                {orderedAvailability.length ? (
                  <View style={styles.chipWrap}>
                    {orderedAvailability.map((slot) => (
                      <SelectChip
                        key={slot.id}
                        label={`${preferredAvailability.some((preferredSlot) => preferredSlot.id === slot.id) ? "Recommended: " : ""}${formatDateTime(slot.startUtc)} to ${formatDateTime(slot.endUtc)}`}
                        active={selectedSlot?.id === slot.id}
                        onPress={() => setSelectedSlot(slot)}
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={styles.meta}>No future slots available for the selected date.</Text>
                )}

                <Text style={styles.label}>Notes</Text>
                <TextInput
                  multiline
                  numberOfLines={4}
                  placeholder="Anything the worker should know?"
                  placeholderTextColor="#94A3B8"
                  value={notes}
                  onChangeText={setNotes}
                  style={styles.notesInput}
                />

                <View style={styles.buttonGroup}>
                  <AppButton label="Create booking" onPress={() => void createBooking()} />
                  <AppButton label="Back to workers" onPress={exitBooking} variant="secondary" />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.sectionTitle}>Choose a worker first</Text>
                <Text style={styles.sectionSubtitle}>Start with services, then date and time, then pick a worker from the filtered list.</Text>
                <AppButton label="Go to services" onPress={() => setTab("services")} />
              </>
            )}
          </Card>
        ) : null}

        {tab === "bookings" ? (
          <>
            <Card>
              <SectionHeader
                title="Your bookings"
                subtitle="Follow requests, confirmed care, and completed visits."
                actionLabel="Book care"
                onAction={() => setTab("services")}
              />
              {bookings.length ? bookings.map((booking) => (
                <Card key={booking.id} style={styles.workerCard} tone="soft">
                  <View style={styles.bookingCardHeader}>
                    <Text style={styles.workerName}>{booking.workerName}</Text>
                    <StatusChip label={booking.status} />
                  </View>
                  <Text style={styles.bookingServiceName}>{booking.serviceName}</Text>
                  <Text style={styles.meta}>{formatDateTime(booking.startUtc)} to {formatDateTime(booking.endUtc)}</Text>
                  {booking.status === "Confirmed" || booking.status === "InProgress" || booking.status === "Completed" ? (
                    <View style={styles.cardButton}>
                      <AppButton label="Track worker" onPress={() => void openTracking(booking)} />
                    </View>
                  ) : null}
                </Card>
              )) : (
                <View style={styles.bookingEmptyWrap}>
                  <AppEmptyState
                    title="No visits yet"
                    description="Your requested and confirmed care visits will appear here."
                    actionLabel="Arrange care"
                    onAction={() => setTab("services")}
                  />
                </View>
              )}
            </Card>

            {trackingBooking ? (
              <Card style={styles.trackingCard}>
                <Text style={styles.sectionTitle}>Live tracking</Text>
                <Text style={styles.workerName}>{trackingBooking.workerName}</Text>
                <Text style={styles.meta}>Booking status: {trackingBooking.status}</Text>
                <Text style={styles.meta}>Visit time: {formatDateTime(trackingBooking.startUtc)}</Text>
                {trackingBooking.workerLatitude != null && trackingBooking.workerLongitude != null ? (
                  <>
                    <MapView
                      style={styles.map}
                      initialRegion={{
                        latitude: trackingBooking.workerLatitude,
                        longitude: trackingBooking.workerLongitude,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01
                      }}
                      region={{
                        latitude: trackingBooking.workerLatitude,
                        longitude: trackingBooking.workerLongitude,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01
                      }}
                    >
                      <Marker
                        coordinate={{
                          latitude: trackingBooking.workerLatitude,
                          longitude: trackingBooking.workerLongitude
                        }}
                        title={trackingBooking.workerName}
                        description="Worker live location"
                      />
                    </MapView>
                    <Text style={styles.locationText}>Lat: {trackingBooking.workerLatitude.toFixed(6)}</Text>
                    <Text style={styles.locationText}>Lng: {trackingBooking.workerLongitude.toFixed(6)}</Text>
                    <Text style={styles.meta}>
                      Last updated: {trackingBooking.workerLocationUpdatedAt ? formatDateTime(trackingBooking.workerLocationUpdatedAt) : "Waiting for worker update"}
                    </Text>
                    <View style={styles.buttonGroup}>
                      <AppButton label="Open in Maps" onPress={openInMaps} />
                      <AppButton label="Stop tracking" variant="secondary" onPress={() => setTrackingBooking(null)} />
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.meta}>The worker has not shared a location yet.</Text>
                    <AppButton label="Close tracking" variant="secondary" onPress={() => setTrackingBooking(null)} />
                  </>
                )}
              </Card>
            ) : null}
          </>
        ) : null}

        {tab === "notifications" ? (
          <Card>
            <SectionHeader
              title="Your updates"
              subtitle="Booking and care updates appear here."
              actionLabel={unreadNotificationCount ? "Mark all read" : undefined}
              onAction={unreadNotificationCount ? () => void markAllNotificationsRead() : undefined}
            />
            {notifications.length ? (
              <View style={styles.notificationList}>
                {notifications.map((notification) => (
                  <Pressable
                    key={notification.id}
                    onPress={() => void markNotificationRead(notification.id)}
                    accessibilityRole="button"
                    style={[
                      styles.notificationCard,
                      !notification.isRead && styles.notificationCardUnread
                    ]}
                  >
                    <View style={styles.notificationCardTop}>
                      <Text style={styles.notificationCardTitle}>{notification.title}</Text>
                      {!notification.isRead ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.notificationCardMessage}>{notification.message}</Text>
                    <Text style={styles.notificationCardMeta}>{formatDateTime(notification.createdAt)}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <AppEmptyState
                title="You’re all caught up"
                description="New booking and visit updates will appear here."
                actionLabel="Arrange care"
                onAction={() => setTab("services")}
              />
            )}
          </Card>
        ) : null}

        {tab === "account" ? (
          <>
            <Card>
              <View style={styles.accountHeader}>
                {getUserPhotoUri(user) ? (
                  <Image source={{ uri: getUserPhotoUri(user) }} style={styles.accountPhoto} />
                ) : (
                  <View style={styles.accountPhotoFallback}>
                    <Text style={styles.accountInitials}>{getInitials(user.fullName)}</Text>
                  </View>
                )}
                <View style={styles.accountCopy}>
                  <Text style={styles.accountName}>{user.fullName}</Text>
                  <Text style={styles.accountRole}>Customer account</Text>
                </View>
              </View>
              <View style={styles.accountDetails}>
                <View style={styles.accountDetailRow}>
                  <Text style={styles.accountDetailLabel}>Email</Text>
                  <Text style={styles.accountDetailValue}>{user.email || "Not available"}</Text>
                </View>
                <View style={styles.accountDetailRow}>
                  <Text style={styles.accountDetailLabel}>Care visits</Text>
                  <Text style={styles.accountDetailValue}>{bookings.length}</Text>
                </View>
              </View>
              <AppButton
                label="Edit booking profile"
                onPress={() => setTab("profile")}
                style={styles.editProfileButton}
              />
            </Card>
            <Card tone="soft">
              <SectionHeader
                title="Account access"
                subtitle="Signing out removes this account session from the device."
              />
              <AppButton
                label="Log out"
                variant="secondary"
                onPress={() => void logout()}
                style={styles.logoutButton}
              />
            </Card>
          </>
        ) : null}

        {tab === "profile" ? (
          <CustomerProfileScreen
            token={token}
            onBack={() => setTab("account")}
            onSaved={() => void loadInitialData()}
          />
        ) : null}
      </ScrollView>
      <BottomNavigation
        activeKey={activeDestination}
        alertCount={unreadNotificationCount}
        onChange={(destination) => void selectDestination(destination)}
      />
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
    paddingBottom: 28
  },
  homeEyebrow: {
    color: theme.colors.teal,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase"
  },
  homeHeroTitle: {
    marginTop: 10,
    maxWidth: 280,
    color: theme.colors.ink,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800"
  },
  homeHeroBody: {
    marginTop: 10,
    color: theme.colors.slate,
    fontSize: 16,
    lineHeight: 24
  },
  homeHeroButton: {
    marginTop: 20
  },
  statsRow: {
    flexDirection: "row",
    gap: 12
  },
  quickActionList: {
    marginTop: 16,
    gap: 4
  },
  quickAction: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingVertical: 12
  },
  quickActionMark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.mintSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  quickActionMarkText: {
    color: theme.colors.teal,
    fontSize: 19,
    fontWeight: "900"
  },
  quickActionCopy: {
    flex: 1
  },
  quickActionTitle: {
    color: theme.colors.ink,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "800"
  },
  quickActionSubtitle: {
    marginTop: 3,
    color: theme.colors.slate,
    fontSize: 13,
    lineHeight: 18
  },
  quickActionChevron: {
    color: theme.colors.slate,
    fontSize: 26
  },
  homeBooking: {
    marginTop: 16,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16
  },
  homeBookingTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12
  },
  homeBookingService: {
    flex: 1,
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: "800"
  },
  homeBookingWorker: {
    marginTop: 9,
    color: theme.colors.slate,
    fontSize: 15
  },
  homeBookingDate: {
    marginTop: 5,
    color: theme.colors.slate,
    fontSize: 13
  },
  bookingCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12
  },
  bookingServiceName: {
    marginTop: 9,
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: "700"
  },
  bookingEmptyWrap: {
    marginTop: 16
  },
  notificationList: {
    marginTop: 16,
    gap: 10
  },
  notificationCard: {
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cloud,
    padding: 15
  },
  notificationCardUnread: {
    borderColor: theme.colors.mint,
    backgroundColor: theme.colors.mintSoft
  },
  notificationCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  notificationCardTitle: {
    flex: 1,
    color: theme.colors.ink,
    fontSize: 16,
    fontWeight: "800"
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: theme.colors.teal
  },
  notificationCardMessage: {
    marginTop: 6,
    color: theme.colors.slate,
    fontSize: 14,
    lineHeight: 21
  },
  notificationCardMeta: {
    marginTop: 9,
    color: theme.colors.slate,
    fontSize: 12
  },
  accountHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  accountPhoto: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: theme.colors.muted
  },
  accountPhotoFallback: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: theme.colors.mintSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  accountInitials: {
    color: theme.colors.teal,
    fontSize: 23,
    fontWeight: "900"
  },
  accountCopy: {
    flex: 1
  },
  accountName: {
    color: theme.colors.ink,
    fontSize: 21,
    fontWeight: "800"
  },
  accountRole: {
    marginTop: 4,
    color: theme.colors.slate,
    fontSize: 14
  },
  accountDetails: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  accountDetailRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  accountDetailLabel: {
    color: theme.colors.slate,
    fontSize: 14,
    fontWeight: "700"
  },
  accountDetailValue: {
    flex: 1,
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right"
  },
  logoutButton: {
    marginTop: 18
  },
  editProfileButton: {
    marginTop: 18
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12
  },
  headerCopy: {
    flex: 1,
    paddingTop: 4
  },
  headerTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  notificationBellButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center",
    position: "relative"
  },
  notificationBellIcon: {
    fontSize: 18
  },
  notificationBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.rose,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5
  },
  notificationBadgeText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: "800"
  },
  notificationSheet: {
    marginTop: -4,
    padding: 6
  },
  notificationDropdownHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 12
  },
  notificationDropdownTitleWrap: {
    gap: 2
  },
  notificationDropdownTitle: {
    color: theme.colors.ink,
    fontSize: 16,
    fontWeight: "700"
  },
  notificationDropdownSubtitle: {
    color: theme.colors.slate,
    fontSize: 12
  },
  notificationDropdownAction: {
    color: theme.colors.teal,
    fontSize: 13,
    fontWeight: "700"
  },
  notificationItem: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  notificationItemUnread: {
    backgroundColor: theme.colors.mintSoft,
    borderColor: theme.colors.mint
  },
  notificationItemTitle: {
    color: theme.colors.ink,
    fontWeight: "700"
  },
  notificationItemMessage: {
    color: theme.colors.slate,
    lineHeight: 20
  },
  notificationItemMeta: {
    color: theme.colors.slate,
    fontSize: 12
  },
  notificationEmptyText: {
    color: theme.colors.slate,
    lineHeight: 20,
    paddingHorizontal: 6,
    paddingVertical: 10
  },
  headerMenuWrap: {
    alignItems: "flex-end",
    gap: 8,
    zIndex: 5
  },
  headerMenuButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  userThumbnail: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.sand
  },
  userThumbnailFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.mintSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  userThumbnailInitials: {
    color: theme.colors.teal,
    fontSize: 13,
    fontWeight: "800"
  },
  headerMenuChevron: {
    color: theme.colors.slate,
    fontSize: 18,
    fontWeight: "700"
  },
  headerDropdown: {
    marginTop: 8,
    minWidth: 112,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    padding: 6,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
  },
  headerDropdownItem: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  headerDropdownText: {
    color: theme.colors.ink,
    fontWeight: "600"
  },
  eyebrow: {
    color: theme.colors.rose,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "700"
  },
  title: {
    marginTop: 8,
    fontSize: 32,
    fontWeight: "800",
    color: theme.colors.ink
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.slate,
    maxWidth: "92%"
  },
  processSliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  processSliderTrack: {
    flex: 1
  },
  processSliderChevronButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1
  },
  processSliderChevron: {
    color: theme.colors.slate,
    fontSize: 26,
    fontWeight: "700",
    lineHeight: 26
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 4
  },
  processStepItem: {
    flexDirection: "row",
    alignItems: "center"
  },
  processStepButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 13
  },
  processStepButtonActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.mintSoft,
    shadowColor: theme.colors.teal,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1
  },
  processStepButtonText: {
    color: theme.colors.ink,
    fontSize: 16,
    fontWeight: "700"
  },
  processStepButtonTextActive: {
    color: theme.colors.teal
  },
  welcomeActionStack: {
    marginTop: 8,
    gap: 12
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
  serviceGroup: {
    marginTop: 8,
    gap: 10
  },
  categoryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.sand,
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  categoryButtonCopy: {
    flex: 1,
    gap: 8
  },
  categoryButtonTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.ink
  },
  categoryButtonChevron: {
    color: theme.colors.slate,
    fontSize: 20,
    fontWeight: "700"
  },
  selectedCategoryBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  categoryPriceBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  categoryPriceBadgeText: {
    color: theme.colors.slate,
    fontSize: 12,
    fontWeight: "700"
  },
  selectedCategoryBadgeText: {
    color: theme.colors.teal,
    fontSize: 12,
    fontWeight: "700"
  },
  serviceCardList: {
    gap: 10
  },
  serviceCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    padding: 16,
    gap: 10
  },
  serviceCardRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12
  },
  serviceCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2
  },
  serviceCheckboxActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.teal
  },
  serviceCheckboxMark: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: "800"
  },
  serviceCardActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.mintSoft
  },
  serviceCardCopy: {
    gap: 6
  },
  serviceCardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.ink
  },
  serviceCardDescription: {
    color: theme.colors.slate,
    lineHeight: 20
  },
  locationBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 10
  },
  checkboxButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  checkboxButtonActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.mintSoft
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center"
  },
  checkboxBoxActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.teal
  },
  checkboxMark: {
    color: theme.colors.white,
    fontSize: 13,
    fontWeight: "800"
  },
  checkboxLabel: {
    color: theme.colors.ink,
    fontWeight: "600"
  },
  checkboxLabelActive: {
    color: theme.colors.teal
  },
  locationHint: {
    marginBottom: 12,
    color: theme.colors.teal,
    fontWeight: "600",
    lineHeight: 20
  },
  workerCard: {
    marginTop: 12,
    padding: 16
  },
  workerTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12
  },
  workerPhoto: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: "#E5E7EB"
  },
  workerPhotoFallback: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: theme.colors.mintSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  workerPhotoInitials: {
    color: theme.colors.teal,
    fontSize: 24,
    fontWeight: "800"
  },
  workerInfo: {
    flex: 1
  },
  workerName: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.ink
  },
  workerHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10
  },
  nearestBadge: {
    backgroundColor: theme.colors.mintSoft,
    color: theme.colors.teal,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "700"
  },
  workerHeadline: {
    marginTop: 6,
    color: theme.colors.slate,
    lineHeight: 21
  },
  locationMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10
  },
  locationPill: {
    backgroundColor: theme.colors.sand,
    color: theme.colors.slate,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 12,
    fontWeight: "600"
  },
  distancePill: {
    backgroundColor: theme.colors.mintSoft,
    color: theme.colors.teal,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 12,
    fontWeight: "700"
  },
  meta: {
    marginTop: 6,
    color: theme.colors.slate,
    lineHeight: 20
  },
  workerDetailsRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  workerDetailsStack: {
    marginTop: 10
  },
  detailLabel: {
    color: theme.colors.slate,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  detailValue: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: "700"
  },
  label: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: "700",
    color: theme.colors.ink
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  chipButton: {
    backgroundColor: "#fff",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  chipButtonActive: {
    backgroundColor: theme.colors.mint,
    borderColor: theme.colors.teal
  },
  chipButtonText: {
    color: theme.colors.ink,
    fontWeight: "600",
    lineHeight: 20
  },
  chipButtonTextActive: {
    color: theme.colors.teal
  },
  notesInput: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
    textAlignVertical: "top",
    backgroundColor: "#fff",
    color: theme.colors.ink
  },
  success: {
    color: theme.colors.teal,
    fontWeight: "600"
  },
  error: {
    color: theme.colors.danger,
    fontWeight: "600"
  },
  trackingCard: {
    backgroundColor: theme.colors.mintSoft
  },
  map: {
    marginTop: 14,
    width: "100%",
    height: 220,
    borderRadius: 18
  },
  locationText: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.ink
  },
  buttonGroup: {
    marginTop: 14,
    gap: 10
  },
  cardButton: {
    marginTop: 12
  },
  emptyState: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.sand,
    padding: 16,
    marginTop: 6
  },
  emptyStateCompact: {
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    padding: 16
  },
  emptyStateTitle: {
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: "700"
  },
  emptyStateText: {
    marginTop: 6,
    color: theme.colors.slate,
    lineHeight: 20
  },
  servicesFooter: {
    marginTop: 18,
    gap: 10
  },
  selectedServiceSummary: {
    color: theme.colors.ink,
    fontWeight: "700"
  },
  datePrompt: {
    color: theme.colors.ink,
    fontWeight: "700"
  },
  dateOptionList: {
    gap: 10
  },
  dateOptionCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    overflow: "hidden"
  },
  dateOptionCardActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.mintSoft
  },
  dateOptionButton: {
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  dateOptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  dateOptionCopy: {
    flex: 1,
    gap: 4
  },
  dateOptionText: {
    color: theme.colors.ink,
    fontWeight: "600"
  },
  dateOptionTextActive: {
    color: theme.colors.teal
  },
  dateOptionHint: {
    color: theme.colors.slate,
    fontSize: 13
  },
  dateOptionChevron: {
    color: theme.colors.slate,
    fontSize: 18,
    fontWeight: "700"
  },
  dateOptionHours: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 10
  },
  dateOptionHoursLabel: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8
  },
  dateHourList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  dateHourPill: {
    borderRadius: 999,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  dateHourPillActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.teal
  },
  dateHourPillText: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: "600"
  },
  dateHourPillTextActive: {
    color: theme.colors.white
  }
});
