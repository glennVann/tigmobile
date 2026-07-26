import { parseApiDate } from "../lib/api";

export function formatDateTime(value) {
  return new Intl.DateTimeFormat("en-CA", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(parseApiDate(value));
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD"
  }).format(value);
}

export function formatDistance(distanceKm) {
  if (distanceKm == null || Number.isNaN(Number(distanceKm))) {
    return null;
  }

  const numericDistance = Number(distanceKm);
  if (numericDistance < 1) {
    return `${Math.max(1, Math.round(numericDistance * 1000))} m away`;
  }

  return `${numericDistance.toFixed(1)} km away`;
}
