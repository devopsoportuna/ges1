
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import type { Project } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useTranslation } from '@/contexts/language-context';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, FolderKanban } from 'lucide-react';
import { getProjects } from '@/lib/mock-project-db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Mock progress data for each project
const projectProgress = {
    "proj-1": { financial: 75, operational: 90 },
    "proj-2": { financial: 45, operational: 60 },
    "proj-3": { financial: 100, operational: 100 },
};

export function DashboardOverview() {
    const { t } = useTranslation();
    const [projects, setProjects] = useState<Project[]>([]);
    const [departmentFilter, setDepartmentFilter] = useState('all');

    useEffect(() => {
        const loadProjects = () => setProjects(getProjects());
        loadProjects();

        window.addEventListener('storage', loadProjects);
        window.addEventListener('focus', loadProjects);

        return () => {
            window.removeEventListener('storage', loadProjects);
            window.removeEventListener('focus', loadProjects);
        };
    }, []);
    
    const departments = useMemo(() => {
        const allDepartments = projects.map(p => p.department);
        return ['all', ...Array.from(new Set(allDepartments))];
    }, [projects]);
    
    const filteredProjects = useMemo(() => {
        return projects
            .filter(p => !p.archived)
            .filter(p => departmentFilter === 'all' || p.department === departmentFilter);
    }, [projects, departmentFilter]);


    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight font-headline">{t('dashboard')}</h2>
                    <p className="text-muted-foreground">{t('dashboardOverviewDescription')}</p>
                </div>
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                    <SelectTrigger className="w-full sm:w-auto md:w-[200px]">
                        <SelectValue placeholder={t('filterByDepartment')} />
                    </SelectTrigger>
                    <SelectContent>
                        {departments.map(dept => (
                            <SelectItem key={dept} value={dept}>
                                {dept === 'all' ? t('allDepartments') : dept}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            
            {filteredProjects.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredProjects.map(project => {
                        const progress = projectProgress[project.id as keyof typeof projectProgress] || { financial: 0, operational: 0 };
                        return (
                            <Card key={project.id}>
                                <CardHeader>
                                    <CardTitle>{project.name}</CardTitle>
                                    <CardDescription>{project.department}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <div className="flex justify-between items-baseline mb-1">
                                            <h4 className="text-sm font-medium">{t('financialProgress')}</h4>
                                            <span className="text-sm font-bold text-primary">{progress.financial}%</span>
                                        </div>
                                        <Progress value={progress.financial} aria-label={`${progress.financial}% financial progress`} />
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-baseline mb-1">
                                            <h4 className="text-sm font-medium">{t('operationalProgress')}</h4>
                                            <span className="text-sm font-bold text-accent">{progress.operational}%</span>
                                        </div>
                                        <Progress value={progress.operational} className="[&>div]:bg-accent" aria-label={`${progress.operational}% operational progress`} />
                                    </div>
                                    <Button variant="outline" className="w-full mt-4" asChild>
                                        <Link href={`/dashboard/projects/${project.id}`}>
                                            {t('goToProject')} <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
             ) : (
                <div className="text-center py-20 border-2 border-dashed rounded-lg col-span-full">
                    <FolderKanban className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-medium">{t('noProjectsFoundForDepartment')}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{t('tryADifferentDepartment')}</p>
                </div>
            )}
        </div>
    );
}
