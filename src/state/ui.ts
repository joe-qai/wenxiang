import { create } from 'zustand';

export type ModalState =
  | { kind: 'due'; recId: string }
  | { kind: 'delete'; recId: string }
  | { kind: 'clear' }
  | { kind: 'wipe' }
  | { kind: 'share' }
  | { kind: 'legal'; doc: 'privacy' | 'terms' | 'pipia' }
  | null;

interface UIState {
  toast: { msg: string; at: number } | null;
  modal: ModalState;
  gateOpen: boolean;
  gateDenied: boolean;
  showToast: (msg: string) => void;
  openModal: (m: ModalState) => void;
  closeModal: () => void;
  openGate: () => void;
  acceptGate: () => void;
  denyGate: () => void;
  backFromDeny: () => void;
}

export const useUI = create<UIState>()((set) => ({
  toast: null,
  modal: null,
  gateOpen: false,
  gateDenied: false,
  showToast: (msg) => set({ toast: { msg, at: Date.now() } }),
  openModal: (m) => set({ modal: m }),
  closeModal: () => set({ modal: null }),
  openGate: () => set({ gateOpen: true, gateDenied: false }),
  acceptGate: () => set({ gateOpen: false, gateDenied: false }),
  denyGate: () => set({ gateDenied: true }),
  backFromDeny: () => set({ gateDenied: false }),
}));

export const toast = (msg: string) => useUI.getState().showToast(msg);
export const openModal = (m: ModalState) => useUI.getState().openModal(m);
