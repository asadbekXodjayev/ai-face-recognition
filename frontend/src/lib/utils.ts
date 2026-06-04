import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Strip the leading `data:image/...;base64,` prefix if present. */
export function stripDataUrl(dataUrl: string): string {
  const idx = dataUrl.indexOf(",");
  return dataUrl.startsWith("data:") && idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}
