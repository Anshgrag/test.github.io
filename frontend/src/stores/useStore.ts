import { create } from 'zustand';

export interface HandState {
  x: number;
  y: number;
  z: number;
  openness: number;
  fistStrength: number;
  velocity: number;
  gestureType: 'none' | 'open' | 'fist' | 'pinch';
  isPinching: boolean;
}

interface AppState {
  loadingProgress: number;
  isLoaded: boolean;
  handDetected: boolean;
  leftHand: HandState | null;
  rightHand: HandState | null;
  mode: 'interactive' | 'exhibition';
  selectedPlanet: string | null;
  setLoadingProgress: (p: number) => void;
  setLoaded: (l: boolean) => void;
  updateHandState: (state: any) => void;
  setSelectedPlanet: (p: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  loadingProgress: 0,
  isLoaded: false,
  handDetected: false,
  leftHand: null,
  rightHand: null,
  mode: 'exhibition',
  selectedPlanet: null,
  setLoadingProgress: (p) => set({ loadingProgress: p }),
  setLoaded: (l) => set({ isLoaded: l }),
  updateHandState: (state) => set((prev) => ({ ...prev, ...state })),
  setSelectedPlanet: (p) => set({ selectedPlanet: p }),
}));
