
"use client";

import { AuditLog } from "@/components/dashboard/audit/audit-log";
import { useTranslation } from "@/contexts/language-context";

export default function AuditPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight font-headline">{t('auditLog')}</h2>
        <p className="text-muted-foreground">{t('auditLogDescription')}</p>
      </div>
      <AuditLog />
    </div>
  );
}
