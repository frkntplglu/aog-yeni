"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function snapshot() {
  let value = new URLSearchParams(window.location.hash.slice(1)).get("kod");
  if (!value) { try { value = sessionStorage.getItem("aog:last-order"); } catch { /* Optional storage. */ } }
  return value && /^AOG-[A-F0-9]{32}$/.test(value) ? value : "";
}

// URL fragments stay in the browser: the code is not sent in query strings or referrers.
export function useTrackingCode() {
  return useSyncExternalStore(subscribe, snapshot, () => "");
}
