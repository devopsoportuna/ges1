
"use client";

import { TrafficLightSettings } from "@/components/dashboard/settings/traffic-light-settings";
import { useTranslation } from "@/contexts/language-context";

export default function SettingsPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight font-headline">{t('settings')}</h2>
        <p className="text-muted-foreground">{t('manageCompanyPreferences')}</p>
      </div>

      <TrafficLightSettings />
    </div>
  );
}
