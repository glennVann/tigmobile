import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../components/AppButton";
import { Card } from "../../components/Card";
import { ExpandableSection } from "../../components/ExpandableSection";
import { FormField } from "../../components/FormField";
import { SectionHeader } from "../../components/SectionHeader";
import { ToggleRow } from "../../components/ToggleRow";
import { api } from "../../lib/api";
import { theme } from "../../theme";

const EMPTY_FORM = {
  addressLine1: "",
  addressLine2: "",
  city: "",
  province: "",
  postalCode: "",
  mobilityStatusOptionId: "",
  dailyLivingAssistanceNeeds: "",
  medicalConditionNotes: "",
  preferredCareWorkerTraits: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  homeAccessNotes: "",
  usesTobacco: false,
  hasVisionProblem: false,
  hasHearingProblem: false,
  livesAlone: false,
  hasPets: false,
  petDetails: "",
  useLocationAutomatically: false,
  notes: ""
};

function profileToForm(profile) {
  return Object.fromEntries(
    Object.entries(EMPTY_FORM).map(([key, fallback]) => [key, profile?.[key] ?? fallback])
  );
}

function normalizePostalCode(value) {
  const compact = value.trim().toUpperCase().replace(/\s/g, "");
  return compact.length === 6 ? `${compact.slice(0, 3)} ${compact.slice(3)}` : value.trim().toUpperCase();
}

function validate(form) {
  const errors = {};
  if (!form.addressLine1.trim()) errors.addressLine1 = "Street address is required.";
  if (!form.city.trim()) errors.city = "City is required.";
  if (!form.province.trim()) errors.province = "Province is required.";
  if (!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ ]?\d[ABCEGHJ-NPRSTV-Z]\d$/i.test(form.postalCode.trim())) {
    errors.postalCode = "Enter a valid Canadian postal code, such as T2X 1V4.";
  }
  return errors;
}

export function CustomerProfileScreen({ token, onBack, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [mobilityOptions, setMobilityOptions] = useState([]);
  const [openSection, setOpenSection] = useState("address");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get("/api/customers/dashboard", token),
      api.get("/api/public/mobility-status-options")
    ]).then(([dashboard, options]) => {
      if (cancelled) return;
      setForm(profileToForm(dashboard?.profile));
      setMobilityOptions(options || []);
    }).catch((error) => {
      if (!cancelled) setLoadError(error instanceof Error ? error.message : "Unable to load your profile.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const selectedMobilityName = useMemo(
    () => mobilityOptions.find((option) => option.id === form.mobilityStatusOptionId)?.name,
    [form.mobilityStatusOptionId, mobilityOptions]
  );

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setMessage("");
  }

  async function save() {
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setOpenSection("address");
      return;
    }

    setSaving(true);
    setMessage("");
    setLoadError("");
    try {
      const payload = {
        ...form,
        postalCode: normalizePostalCode(form.postalCode),
        mobilityStatusOptionId: form.mobilityStatusOptionId || null,
        petDetails: form.hasPets ? form.petDetails : ""
      };
      const saved = await api.put("/api/customers/profile", payload, token);
      setForm(profileToForm(saved));
      setMessage("Your care profile has been updated.");
      onSaved?.(saved);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Card style={styles.loadingCard}>
        <ActivityIndicator color={theme.colors.teal} size="large" />
        <Text style={styles.loadingText}>Loading your care profile…</Text>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <SectionHeader
          title="Booking profile"
          subtitle="These details help us match care safely and accurately."
          actionLabel="Back"
          onAction={onBack}
        />
        {loadError ? <Text style={styles.error}>{loadError}</Text> : null}
        {message ? <Text style={styles.success}>{message}</Text> : null}
        <View style={styles.locationPanel}>
          <ToggleRow
            label="Use location automatically"
            description="Help show approved workers closest to you."
            value={form.useLocationAutomatically}
            onChange={(value) => update("useLocationAutomatically", value)}
          />
        </View>
      </Card>

      <ExpandableSection
        title="Address details"
        subtitle="Used for worker matching and scheduled visits."
        open={openSection === "address"}
        onToggle={() => setOpenSection((current) => current === "address" ? "" : "address")}
      >
        <FormField label="Address line 1" required value={form.addressLine1} onChangeText={(value) => update("addressLine1", value)} error={errors.addressLine1} textContentType="streetAddressLine1" />
        <FormField label="Address line 2" value={form.addressLine2} onChangeText={(value) => update("addressLine2", value)} textContentType="streetAddressLine2" />
        <FormField label="City" required value={form.city} onChangeText={(value) => update("city", value)} error={errors.city} textContentType="addressCity" />
        <FormField label="Province" required value={form.province} onChangeText={(value) => update("province", value)} error={errors.province} textContentType="addressState" />
        <FormField label="Postal code" required value={form.postalCode} onChangeText={(value) => update("postalCode", value.toUpperCase())} error={errors.postalCode} autoCapitalize="characters" textContentType="postalCode" maxLength={7} />
      </ExpandableSection>

      <ExpandableSection
        title="Emergency contact"
        subtitle="Who should be contacted for urgent care communication?"
        open={openSection === "emergency"}
        onToggle={() => setOpenSection((current) => current === "emergency" ? "" : "emergency")}
      >
        <FormField label="Contact name" value={form.emergencyContactName} onChangeText={(value) => update("emergencyContactName", value)} textContentType="name" />
        <FormField label="Contact phone" value={form.emergencyContactPhone} onChangeText={(value) => update("emergencyContactPhone", value)} keyboardType="phone-pad" textContentType="telephoneNumber" />
      </ExpandableSection>

      <ExpandableSection
        title="Care and mobility"
        subtitle={selectedMobilityName || "Tell workers about the support you need."}
        open={openSection === "care"}
        onToggle={() => setOpenSection((current) => current === "care" ? "" : "care")}
      >
        <Text style={styles.fieldLabel}>Mobility status</Text>
        <View style={styles.optionWrap}>
          <Pressable onPress={() => update("mobilityStatusOptionId", "")} style={[styles.option, !form.mobilityStatusOptionId && styles.optionActive]}>
            <Text style={[styles.optionText, !form.mobilityStatusOptionId && styles.optionTextActive]}>Not specified</Text>
          </Pressable>
          {mobilityOptions.map((option) => (
            <Pressable key={option.id} onPress={() => update("mobilityStatusOptionId", option.id)} style={[styles.option, form.mobilityStatusOptionId === option.id && styles.optionActive]}>
              <Text style={[styles.optionText, form.mobilityStatusOptionId === option.id && styles.optionTextActive]}>{option.name}</Text>
            </Pressable>
          ))}
        </View>
        <FormField label="Daily living assistance" value={form.dailyLivingAssistanceNeeds} onChangeText={(value) => update("dailyLivingAssistanceNeeds", value)} multiline placeholder="Describe any help needed with daily activities." />
        <FormField label="Medical condition notes" value={form.medicalConditionNotes} onChangeText={(value) => update("medicalConditionNotes", value)} multiline placeholder="Only include information relevant to your care." />
        <FormField label="Preferred worker traits" value={form.preferredCareWorkerTraits} onChangeText={(value) => update("preferredCareWorkerTraits", value)} multiline placeholder="For example: calm, conversational, or experienced with mobility support." />
        <ToggleRow label="Vision difficulty" value={form.hasVisionProblem} onChange={(value) => update("hasVisionProblem", value)} />
        <ToggleRow label="Hearing difficulty" value={form.hasHearingProblem} onChange={(value) => update("hasHearingProblem", value)} />
      </ExpandableSection>

      <ExpandableSection
        title="Home details"
        subtitle="Share practical details that help visits go smoothly."
        open={openSection === "home"}
        onToggle={() => setOpenSection((current) => current === "home" ? "" : "home")}
      >
        <ToggleRow label="Lives alone" value={form.livesAlone} onChange={(value) => update("livesAlone", value)} />
        <ToggleRow label="Tobacco is used in the home" value={form.usesTobacco} onChange={(value) => update("usesTobacco", value)} />
        <ToggleRow label="Has pets" value={form.hasPets} onChange={(value) => {
          update("hasPets", value);
          if (!value) update("petDetails", "");
        }} />
        {form.hasPets ? <FormField label="Pet details" value={form.petDetails} onChangeText={(value) => update("petDetails", value)} multiline placeholder="Type, number, temperament, and anything a worker should know." /> : null}
        <FormField label="Home access notes" value={form.homeAccessNotes} onChangeText={(value) => update("homeAccessNotes", value)} multiline placeholder="Entry instructions or accessibility details." />
        <FormField label="Other care notes" value={form.notes} onChangeText={(value) => update("notes", value)} multiline />
      </ExpandableSection>

      <Card style={styles.saveCard}>
        <AppButton label={saving ? "Saving profile…" : "Save profile"} loading={saving} disabled={saving} onPress={() => void save()} />
        <AppButton label="Cancel" variant="secondary" disabled={saving} onPress={onBack} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  loadingCard: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center"
  },
  loadingText: {
    marginTop: 12,
    color: theme.colors.slate,
    fontSize: 15
  },
  error: {
    marginTop: 14,
    color: theme.colors.danger,
    lineHeight: 20,
    fontWeight: "700"
  },
  success: {
    marginTop: 14,
    color: theme.colors.teal,
    lineHeight: 20,
    fontWeight: "700"
  },
  locationPanel: {
    marginTop: 16,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.mintSoft,
    paddingHorizontal: 14
  },
  fieldLabel: {
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: "800"
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  option: {
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cloud,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  optionActive: {
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.mintSoft
  },
  optionText: {
    color: theme.colors.ink,
    fontSize: 14,
    fontWeight: "700"
  },
  optionTextActive: {
    color: theme.colors.teal
  },
  saveCard: {
    gap: 10
  }
});
