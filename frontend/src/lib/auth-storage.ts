const LEGACY_TOKEN_KEY = "aquasentinel_session_token";
const SESSION_HINT_KEY = "aquasentinel_session_hint";

// Keep any optional fallback bearer token strictly in volatile memory so
// session credentials are never persisted in localStorage or sessionStorage.
// Primary browser authentication uses the backend HttpOnly session cookie.
let ephemeralMemoryToken: string | null = null;

function scrubLegacyWebStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(LEGACY_TOKEN_KEY);
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    // Ignore storage restriction errors
  }
}

export function hasSessionHint(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function getStoredToken(): string | null {
  scrubLegacyWebStorage();
  return ephemeralMemoryToken;
}

export function setStoredToken(token: string, _rememberMe: boolean): void {
  scrubLegacyWebStorage();
  // Persistence across reloads is handled exclusively by the HttpOnly cookie.
  void _rememberMe;
  ephemeralMemoryToken = token ? token : null;
  if (typeof window !== "undefined") {
    try {
      if (token) {
        window.sessionStorage.setItem(SESSION_HINT_KEY, "1");
      } else {
        window.sessionStorage.removeItem(SESSION_HINT_KEY);
      }
    } catch {
      // Ignore storage restriction errors
    }
  }
}

export function clearStoredToken(): void {
  ephemeralMemoryToken = null;
  scrubLegacyWebStorage();
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(SESSION_HINT_KEY);
    } catch {
      // Ignore storage restriction errors
    }
  }
}
