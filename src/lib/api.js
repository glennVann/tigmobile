import Constants from "expo-constants";
import { Platform } from "react-native";

const configuredApiBaseUrl =
  Constants.expoConfig?.extra?.apiBaseUrl ??
  Constants.manifest2?.extra?.expoClient?.extra?.apiBaseUrl;

function normalizeLocalhost(value) {
  if (!value) {
    return null;
  }

  if (Platform.OS === "android") {
    return value.replace("http://localhost:", "http://10.0.2.2:");
  }

  return value;
}

const apiBaseUrl =
  normalizeLocalhost(configuredApiBaseUrl) ??
  (Platform.OS === "android" ? "http://10.0.2.2:8080" : "http://localhost:8080");

function withUtc(value) {
  if (typeof value === "string" && !/[zZ]|[+-]\d{2}:\d{2}$/.test(value)) {
    return `${value}Z`;
  }

  return value;
}

export function parseApiDate(value) {
  return new Date(withUtc(value));
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  headers.set("X-TigCare-Client", Platform.OS);

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers
  });

  const payload = await response.json();
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || "Request failed.");
  }

  return payload.data;
}

export const api = {
  get: (path, token) => request(path, { method: "GET", token }),
  post: (path, body, token) => request(path, { method: "POST", body: JSON.stringify(body ?? {}), token }),
  put: (path, body, token) => request(path, { method: "PUT", body: JSON.stringify(body ?? {}), token }),
  baseUrl: apiBaseUrl
};
