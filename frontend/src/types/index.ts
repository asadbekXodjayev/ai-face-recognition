// Shared TypeScript contracts — mirror the FastAPI response models.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GenderResult {
  label: string; // "Man" | "Woman" (from DeepFace)
  confidence: number;
}

export type EmotionKey =
  | "angry"
  | "disgust"
  | "fear"
  | "happy"
  | "sad"
  | "surprise"
  | "neutral";

export interface EmotionResult {
  dominant: string;
  scores: Partial<Record<EmotionKey, number>>;
}

export interface HeadPose {
  horizontal: "left" | "right" | "center";
  vertical: "up" | "down" | "center";
  yaw: number;
  pitch: number;
}

export interface RecognizedIdentity {
  id: string;
  name: string;
  distance: number;
}

export interface FaceResult {
  box: Box;
  age: number;
  gender: GenderResult;
  emotion: EmotionResult;
  head_pose: HeadPose | null;
  landmarks: [number, number][] | null;
  recognized_as: RecognizedIdentity | null;
}

export interface AnalysisResult {
  faces: FaceResult[];
  processing_ms: number;
}

export interface RegisteredFace {
  id: string;
  name: string;
  created_at: string;
  thumbnail_base64?: string | null;
}

export interface RegisterFaceResponse {
  id: string;
  name: string;
  created_at: string;
}

export interface HealthResponse {
  status: string;
  recognition_available: boolean;
  recognition_error: string | null;
}

export const EMOTION_KEYS: EmotionKey[] = [
  "happy",
  "neutral",
  "surprise",
  "sad",
  "angry",
  "fear",
  "disgust",
];
