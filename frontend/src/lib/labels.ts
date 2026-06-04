// Central helpers for translating backend enum values (emotion / gender / pose).
// Never render raw enum strings from the API — always go through these.
import type { TFunction } from "i18next";

export function emotionLabel(t: TFunction, raw: string | undefined): string {
  if (!raw) return t("stats.noData");
  const key = raw.trim().toLowerCase();
  return t(`emotions.${key}`, { defaultValue: raw });
}

export function genderLabel(t: TFunction, raw: string | undefined): string {
  if (!raw) return t("gender.unknown");
  const key = raw.trim().toLowerCase();
  // DeepFace returns "Man" / "Woman"
  if (key === "man" || key === "woman") {
    return t(`gender.${key}`, { defaultValue: raw });
  }
  return t("gender.unknown");
}

export function poseLabel(t: TFunction, raw: string | undefined): string {
  if (!raw) return t("pose.center");
  return t(`pose.${raw.trim().toLowerCase()}`, { defaultValue: raw });
}
