// Keeps the form in localStorage, so it survives a page reload.
//
// The server has no localStorage, so it renders the default form. React then
// swaps in the saved one in the browser. useSyncExternalStore is React's tool for
// exactly this: one snapshot for the server, another for the browser.

import { useSyncExternalStore } from "react";
import { DEFAULT_FORM, parseSavedForm, type FormState } from "@/lib/workload-form";

const STORAGE_KEY = "workload-form-v1";

let state: FormState | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): FormState {
  if (state === null) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage can be blocked (private mode, strict settings). Use the defaults.
    }
    state = parseSavedForm(saved);
  }
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateForm(change: (form: FormState) => FormState) {
  state = change(getSnapshot());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Blocked or full. The form still works; it just won't survive a reload.
  }
  listeners.forEach((listener) => listener());
}

export function useFormState(): FormState {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_FORM);
}
