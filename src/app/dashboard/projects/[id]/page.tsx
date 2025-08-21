
"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { ArrowLeft, Briefcase, DollarSign, Target } from "lucide-react";
import { useParams } from "next/navigation";
import type { Project } from "@/lib/types";
import { getProjectById } from "@/lib/mock-project-db";
import { useTranslation } from '@/contexts/language-context';

export default function SelectModulePage() {
    const params = useParams<{ id: string }>();
    const { t } = useTranslation();
    const [project, setProject] = useState<Project | undefined>();

    useEffect(() => {
        if (params.id) {
            setProject(getProjectById(params.id));
        }
    }, [params.id]);

    return (
        <div className="flex flex-col items-center p-8">
            <div className="w-full max-w-4xl">
                <div className="mb-8 self-start">
                    <Button variant="outline" asChild>
                        <Link href="/dashboard/projects">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            {t('backToProjectBank')}
                        </Link>
                    </Button>
                </div>
                <div className="flex flex-col items-center text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-bold font-headline text-foreground">
                        {t('project')}: {project?.name || 'Loading...'}
                    </h1>
                    <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
                        {t('selectAModule')}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <Card className="hover:shadow-lg transition-shadow duration-300">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <DollarSign className="text-primary" />
                                {t('financialModule')}
                            </CardTitle>
                            <CardDescription>
                                {t('financialModuleDesc')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button asChild className="w-full">
                                <Link href={`/dashboard/projects/${params.id}/financial`}>{t('openFinancials')}</Link>
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow duration-300">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Briefcase className="text-primary" />
                                {t('operationalModule')}
                            </CardTitle>
                            <CardDescription>
                                {t('operationalModuleDesc')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                             <Button asChild className="w-full">
                                <Link href={`/dashboard/projects/${params.id}/operational`}>{t('openOperational')}</Link>
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow duration-300">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Target className="text-primary" />
                                {t('strategicModule')}
                            </CardTitle>
                            <CardDescription>
                                {t('strategicModuleDesc')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button asChild className="w-full">
                                <Link href={`/dashboard/projects/${params.id}/strategic`}>{t('openStrategic')}</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
