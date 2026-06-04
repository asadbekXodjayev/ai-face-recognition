// Single typed HTTP layer. All backend communication goes through here.
import axios, { AxiosError } from "axios";
import type {
  AnalysisResult,
  HealthResponse,
  RegisteredFace,
  RegisterFaceResponse,
} from "@/types";

// Vite proxies `/api` -> http://localhost:8000 (see vite.config.ts).
const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export const http = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 30_000,
});

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function toApiError(err: unknown, fallback: string): ApiError {
  if (err instanceof AxiosError) {
    const detail =
      (err.response?.data as { detail?: string } | undefined)?.detail ??
      err.message;
    return new ApiError(detail || fallback, err.response?.status);
  }
  return new ApiError(fallback);
}

export const api = {
  async health(): Promise<HealthResponse> {
    try {
      const { data } = await http.get<HealthResponse>("/health");
      return data;
    } catch (err) {
      throw toApiError(err, "Health check failed");
    }
  },

  async warmup(): Promise<void> {
    try {
      await http.post("/warmup", undefined, { timeout: 120_000 });
    } catch (err) {
      throw toApiError(err, "Warmup failed");
    }
  },

  async analyze(imageBase64: string): Promise<AnalysisResult> {
    try {
      const { data } = await http.post<AnalysisResult>("/analyze", {
        image_base64: imageBase64,
      });
      return data;
    } catch (err) {
      throw toApiError(err, "Analysis failed");
    }
  },

  async listFaces(): Promise<RegisteredFace[]> {
    try {
      const { data } = await http.get<RegisteredFace[]>("/faces");
      return data;
    } catch (err) {
      throw toApiError(err, "Could not load registered faces");
    }
  },

  async registerFace(
    imageBase64: string,
    name: string,
  ): Promise<RegisterFaceResponse> {
    try {
      const { data } = await http.post<RegisterFaceResponse>(
        "/faces/register",
        { image_base64: imageBase64, name },
      );
      return data;
    } catch (err) {
      throw toApiError(err, "Registration failed");
    }
  },

  async deleteFace(id: string): Promise<void> {
    try {
      await http.delete(`/faces/${id}`);
    } catch (err) {
      throw toApiError(err, "Could not delete face");
    }
  },
};
