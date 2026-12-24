"use client";

import { useI18n } from "@/components/i18n/i18n-provider";

/** Marks the public preview site (demo mode), whose products and prices are samples (WS-003). */
export function PreviewLabel({ preview }: { preview?: boolean }) {
  const { t } = useI18n();
  if (!preview) return null;
  return <p className="bg-ink px-4 py-1.5 text-center text-xs font-medium text-paper">{t("preview.label")}</p>;
}
