import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api";
import { useFaceStore } from "@/store/useFaceStore";

/** Loads the registered-face list and exposes refresh/delete helpers. */
export function useRegistry() {
  const { t } = useTranslation();
  const setRegisteredFaces = useFaceStore((s) => s.setRegisteredFaces);

  const refresh = useCallback(async () => {
    try {
      const faces = await api.listFaces();
      setRegisteredFaces(faces);
    } catch {
      /* surfaced elsewhere via connection state */
    }
  }, [setRegisteredFaces]);

  const remove = useCallback(
    async (id: string) => {
      try {
        await api.deleteFace(id);
        await refresh();
        toast.success(t("toast.deleteSuccess"));
      } catch (err) {
        const message = err instanceof ApiError ? err.message : String(err);
        toast.error(t("toast.deleteFail", { error: message }));
      }
    },
    [refresh, t],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { refresh, remove };
}
