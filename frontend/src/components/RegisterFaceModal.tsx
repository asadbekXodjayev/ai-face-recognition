import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2, ScanFace } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { stripDataUrl } from "@/lib/utils";
import { useFaceStore } from "@/store/useFaceStore";

interface RegisterFaceModalProps {
  onRegistered: () => void;
}

export function RegisterFaceModal({ onRegistered }: RegisterFaceModalProps) {
  const { t } = useTranslation();
  const isOpen = useFaceStore((s) => s.isRegisterModalOpen);
  const image = useFaceStore((s) => s.capturedImageForRegistration);
  const closeModal = useFaceStore((s) => s.closeRegisterModal);

  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) setName("");
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error(t("register.nameRequired"));
      return;
    }
    if (!image) {
      toast.error(t("register.noImage"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.registerFace(stripDataUrl(image), trimmed);
      toast.success(t("toast.registerSuccess", { name: res.name }));
      onRegistered();
      closeModal();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : String(err);
      toast.error(t("toast.registerFail", { error: message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeModal()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("register.title")}</DialogTitle>
          <DialogDescription>{t("register.description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* preview */}
          <div className="relative aspect-video overflow-hidden rounded-md border border-border bg-black">
            {image ? (
              <img
                src={image}
                alt={t("register.preview")}
                className="h-full w-full object-cover"
                style={{ transform: "scaleX(-1)" }}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
                <ScanFace className="h-8 w-8 opacity-40" aria-hidden />
                <p className="px-6 text-center font-mono text-xs">
                  {t("register.noImage")}
                </p>
              </div>
            )}
            <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-cyan backdrop-blur">
              {t("register.preview")}
            </span>
          </div>

          {/* name */}
          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="label-mono">
              {t("register.nameLabel")}
            </label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("register.namePlaceholder")}
              maxLength={64}
              autoFocus
              autoComplete="off"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeModal}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={submitting || !image}>
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
              {submitting ? t("register.submitting") : t("register.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
