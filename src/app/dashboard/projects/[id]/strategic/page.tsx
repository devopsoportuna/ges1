
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { ArrowLeft, Workflow, Info, Calendar, ShieldAlert, FileSignature } from "lucide-react";
import { useParams } from "next/navigation";
import { WorkflowView } from "@/components/dashboard/strategic/workflow-view";
import { GeneralInfo } from "@/components/dashboard/strategic/general-info";
import { CalendarView } from "@/components/dashboard/strategic/calendar-view";
import { CryptoReport } from "@/components/dashboard/strategic/crypto-report";
import { DocumentSigning } from "@/components/dashboard/strategic/document-signing";
import { useTranslation } from "@/contexts/language-context";

export default function StrategicModulePage() {
    const params = useParams<{ id: string }>();
    const { t } = useTranslation();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    if (!isClient) {
        return null;
    }

    return (
        <div className="flex flex-col p-4 sm:p-6 lg:p-8 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-headline">{t('strategicModule')}</h1>
                    <p className="text-muted-foreground">{t('strategicModuleDesc')}</p>
                </div>
                <Button variant="outline" asChild>
                    <Link href={`/dashboard/projects/${params.id}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        {t('backToModules')}
                    </Link>
                </Button>
            </div>

            <Tabs defaultValue="workflow" className="w-full">
                <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
                    <TabsTrigger value="workflow">
                        <Workflow className="mr-2 h-4 w-4" />
                        {t('workflow')}
                    </TabsTrigger>
                     <TabsTrigger value="signing">
                        <FileSignature className="mr-2 h-4 w-4" />
                        {t('documentSigning')}
                    </TabsTrigger>
                    <TabsTrigger value="info">
                        <Info className="mr-2 h-4 w-4" />
                        {t('generalInfo')}
                    </TabsTrigger>
                    <TabsTrigger value="calendar">
                        <Calendar className="mr-2 h-4 w-4" />
                        {t('calendar')}
                    </TabsTrigger>
                    <TabsTrigger value="reports">
                        <ShieldAlert className="mr-2 h-4 w-4" />
                        {t('reports')}
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="workflow" className="mt-6">
                    <WorkflowView />
                </TabsContent>
                <TabsContent value="signing" className="mt-6">
                    <DocumentSigning />
                </TabsContent>
                <TabsContent value="info" className="mt-6">
                    <GeneralInfo />
                </TabsContent>
                <TabsContent value="calendar" className="mt-6">
                    <CalendarView />
                </TabsContent>
                <TabsContent value="reports" className="mt-6">
                    <CryptoReport />
                </TabsContent>
            </Tabs>
        </div>
    );
}
