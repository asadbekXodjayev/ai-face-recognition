import { create } from "zustand";
import type { AnalysisResult, RegisteredFace } from "@/types";

export type ConnectionStatus = "connecting" | "online" | "offline";

interface FaceStore {
  // analysis
  isAnalyzing: boolean;
  analysisResult: AnalysisResult | null;

  // registry
  registeredFaces: RegisteredFace[];
  recognitionAvailable: boolean;
  connection: ConnectionStatus;

  // register modal
  isRegisterModalOpen: boolean;
  capturedImageForRegistration: string | null;

  // actions
  setAnalyzing: (v: boolean) => void;
  setAnalysisResult: (r: AnalysisResult | null) => void;
  setRegisteredFaces: (faces: RegisteredFace[]) => void;
  setRecognitionAvailable: (v: boolean) => void;
  setConnection: (s: ConnectionStatus) => void;
  openRegisterModal: (image: string | null) => void;
  closeRegisterModal: () => void;
}

export const useFaceStore = create<FaceStore>((set) => ({
  isAnalyzing: false,
  analysisResult: null,
  registeredFaces: [],
  recognitionAvailable: false,
  connection: "connecting",
  isRegisterModalOpen: false,
  capturedImageForRegistration: null,

  setAnalyzing: (v) => set({ isAnalyzing: v }),
  setAnalysisResult: (r) => set({ analysisResult: r }),
  setRegisteredFaces: (faces) => set({ registeredFaces: faces }),
  setRecognitionAvailable: (v) => set({ recognitionAvailable: v }),
  setConnection: (s) => set({ connection: s }),
  openRegisterModal: (image) =>
    set({ isRegisterModalOpen: true, capturedImageForRegistration: image }),
  closeRegisterModal: () =>
    set({ isRegisterModalOpen: false, capturedImageForRegistration: null }),
}));
