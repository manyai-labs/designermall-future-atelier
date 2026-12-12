export async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin", ...options,
    headers: {Accept: "application/json", ...(options.body ? {"Content-Type": "application/json"} : {}), ...options.headers},
    ...(options.body ? {body: JSON.stringify(options.body)} : {}),
  });
  let data;
  try { data = await response.json(); } catch { throw new Error("The service could not be reached. Please try again."); }
  if (!response.ok) {
    const error = new Error(data.message || data.error?.message || "The request could not be completed.");
    Object.assign(error, {status: response.status, code: data.error, details: data});
    throw error;
  }
  return data;
}
const KEY = "tenpast.request-attempt.v1";
const LEGACY_KEY = "future-atelier.request-attempt.v1";
export async function requestKey(payload) {
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(payload))))).map(b => b.toString(16).padStart(2,"0")).join("");
  try {
    const raw = sessionStorage.getItem(KEY) ?? sessionStorage.getItem(LEGACY_KEY);
    const previous = raw ? JSON.parse(raw) : null;
    if (previous?.hash === hash && typeof previous.key === "string") {
      sessionStorage.setItem(KEY, JSON.stringify(previous));
      sessionStorage.removeItem(LEGACY_KEY);
      return previous.key;
    }
  } catch { /* Optional storage. */ }
  const key = crypto.randomUUID();
  try {
    sessionStorage.setItem(KEY, JSON.stringify({hash,key}));
    sessionStorage.removeItem(LEGACY_KEY);
  } catch { /* The page can still submit. */ }
  return key;
}
export function clearRequestKey() {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(LEGACY_KEY);
  } catch { /* Optional storage. */ }
}
