import { PassportSummaryResponse } from "../types";

const SESSION_TOKEN_KEY = "foodienepal_session_token";
const ADMIN_TOKEN_KEY = "foodienepal_admin_session_token";

export function saveCustomerSessionToken(token?: string | null) {
  if (token) {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
  }
}

export function clearCustomerSessionToken() {
  localStorage.removeItem(SESSION_TOKEN_KEY);
}

export function getCustomerSessionToken(): string | null {
  return localStorage.getItem(SESSION_TOKEN_KEY);
}

export function saveAdminSessionToken(token?: string | null) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  }
}

export function clearAdminSessionToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
}

export function getAdminSessionToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function authHeaders(isAdmin = false): HeadersInit {
  const token = isAdmin ? getAdminSessionToken() : getCustomerSessionToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function syncCustomerSessionFromUser(user: any): Promise<string | null> {
  if (!user) {
    clearCustomerSessionToken();
    return null;
  }
  try {
    const res = await fetch("/api/auth/set-current-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user }),
    });
    const data = await res.json();
    if (res.ok && data.sessionToken) {
      saveCustomerSessionToken(data.sessionToken);
      return data.sessionToken;
    }
  } catch (err) {
    console.warn("[PassportClient] Failed to sync customer session:", err);
  }
  return null;
}

export async function fetchMyPassport(): Promise<PassportSummaryResponse | null> {
  const token = getCustomerSessionToken();
  if (!token) return null;
  try {
    const res = await fetch("/api/passport/me", {
      headers: authHeaders(false),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.success && data.passport) {
      return data as PassportSummaryResponse;
    }
  } catch (err) {
    console.warn("[PassportClient] Failed to load passport:", err);
  }
  return null;
}

export async function acknowledgePassportStamps(collectedIds?: string[]): Promise<void> {
  try {
    await fetch("/api/passport/acknowledge-stamps", {
      method: "POST",
      headers: authHeaders(false),
      body: JSON.stringify({ collectedIds }),
    });
  } catch (err) {
    console.warn("[PassportClient] Acknowledge stamps skipped:", err);
  }
}

export async function updatePassportPreferences(prefs: {
  animationsEnabled?: boolean;
  voiceEnabled?: boolean;
}) {
  try {
    const res = await fetch("/api/passport/preferences", {
      method: "POST",
      headers: authHeaders(false),
      body: JSON.stringify(prefs),
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: "Network error" };
  }
}

export async function redeemPassportReward(rewardId: string) {
  const res = await fetch("/api/passport/redeem-reward", {
    method: "POST",
    headers: authHeaders(false),
    body: JSON.stringify({ rewardId }),
  });
  return await res.json();
}

export async function claimGuestOrderStamps(orderId: string, contact: string) {
  const res = await fetch("/api/passport/claim-guest", {
    method: "POST",
    headers: authHeaders(false),
    body: JSON.stringify({ orderId, contact }),
  });
  return await res.json();
}
