import { create } from "zustand";

/** Lightweight UI state for live room (Zustand as requested in stack). */
export const useLiveUiStore = create<{
  assistantCollapsed: boolean;
  setAssistantCollapsed: (v: boolean) => void;
  toggleAssistant: () => void;
}>((set, get) => ({
  assistantCollapsed: false,
  setAssistantCollapsed: (v) => set({ assistantCollapsed: v }),
  toggleAssistant: () => set({ assistantCollapsed: !get().assistantCollapsed }),
}));
