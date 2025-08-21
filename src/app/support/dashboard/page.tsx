
"use client";

import { TicketList } from "@/components/support/ticket-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "@/contexts/language-context";

export default function SupportDashboardPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight font-headline">{t('sharedInbox')}</h2>
        <p className="text-muted-foreground">
          {t('manageAllTicketsDesc')}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t('allTickets')}</CardTitle>
          <CardDescription>{t('allTicketsDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <TicketList />
        </CardContent>
      </Card>
    </div>
  );
}
