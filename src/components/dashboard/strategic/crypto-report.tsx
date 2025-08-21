
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { InvalidatedRecord } from '@/lib/types';
import { ShieldAlert, Mail, Loader2, FileText, Printer } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { generateAlert } from '@/ai/flows/generate-alert-flow';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogCancel,
  AlertDialogFooter
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import { useTranslation } from '@/contexts/language-context';

const getReportDigest = async (records: InvalidatedRecord[], projectName: string) => {
  const reportString = JSON.stringify({ projectName, records, timestamp: new Date().toISOString() });
  const encoder = new TextEncoder();
  const data = encoder.encode(reportString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const mockInvalidatedRecords: InvalidatedRecord[] = [
    {
        moduleId: 'Financial',
        recordId: 'rec-1',
        invalidatedBy: 'manager@solutions.com',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        details: 'Initial execution for Objective A. Invalidated due to incorrect budget line association.',
        signature: 'a1b2c3d4e5f6g7h8...'
    },
    {
        moduleId: 'Operational',
        recordId: 'day-act-2-2024-07-28',
        invalidatedBy: 'manager@innovate.com',
        timestamp: new Date().toISOString(),
        details: 'Reported value for "Training / Module 2" on 2024-07-28. Invalidated because of missing attachment proof.',
        signature: 'f9e8d7c6b5a4...'
    }
];

export function CryptoReport() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [reportSignature, setReportSignature] = useState('');
    const [emailContent, setEmailContent] = useState<{subject: string, body: string} | null>(null);

    const handleGenerateReport = async () => {
        setIsLoading(true);
        try {
            const signature = await getReportDigest(mockInvalidatedRecords, "Q1 Marketing Campaign");
            setReportSignature(signature);

            const alertResult = await generateAlert({
                projectName: 'Q1 Marketing Campaign',
                managerName: 'Current Manager',
                invalidatedRecords: mockInvalidatedRecords,
            });

            setEmailContent(alertResult);

            toast({
                title: t('reportGenSuccessTitle'),
                description: t('reportGenSuccessDesc', { signature: signature.substring(0, 20) + '...' }),
            });
        } catch (error) {
            console.error("Failed to generate report or alert:", error);
            toast({
                title: t('reportGenFailTitle'),
                description: t('reportGenFailDesc'),
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handlePrint = () => {
        window.print();
    };

    return (
        <>
            <div className="non-printable">
                <Card>
                    <CardHeader>
                        <CardTitle>{t('cryptoReportTitle')}</CardTitle>
                        <CardDescription>
                            {t('cryptoReportDesc')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="p-4 border-dashed border-2 rounded-lg">
                            <div className="flex items-center justify-between">
                                 <h3 className="text-lg font-semibold">{t('invalidatedRecords')}</h3>
                                 <Button onClick={handleGenerateReport} disabled={isLoading}>
                                    {isLoading ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <FileText className="mr-2 h-4 w-4" />
                                    )}
                                    {t('generateReportAlert')}
                                </Button>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                                {t('invalidatedRecordsDesc')}
                            </p>
                            <ScrollArea className="h-72 mt-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t('module')}</TableHead>
                                            <TableHead>{t('recordDetails')}</TableHead>
                                            <TableHead>{t('invalidatedBy')}</TableHead>
                                            <TableHead>{t('timestamp')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {mockInvalidatedRecords.map((record, index) => (
                                            <TableRow key={index}>
                                                <TableCell>
                                                    <span className={`px-2 py-1 text-xs rounded-full ${record.moduleId === 'Financial' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                                                        {t(record.moduleId.toLowerCase() as any)}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="max-w-sm truncate" title={record.details}>{record.details}</TableCell>
                                                <TableCell>{record.invalidatedBy}</TableCell>
                                                <TableCell>{format(new Date(record.timestamp), 'PPpp')}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </div>

                        {reportSignature && (
                             <Card>
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <ShieldAlert className="h-6 w-6 text-green-600"/>
                                        <CardTitle>{t('reportDetails')}</CardTitle>
                                    </div>
                                    <CardDescription>{t('reportDetailsDesc')}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h4 className="font-semibold text-sm">{t('reportSignature')}</h4>
                                        <p className="text-xs text-muted-foreground break-all font-mono p-2 bg-muted rounded-md mt-1">
                                            {reportSignature}
                                        </p>
                                    </div>
                                     <div className="flex items-center gap-2">
                                         <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="outline" disabled={!emailContent}>
                                                    <Mail className="mr-2 h-4 w-4" />
                                                    {t('viewEmailAlert')}
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="sm:max-w-2xl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{t('emailAlertTitle')}</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        {t('emailAlertDesc')}
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <div className="mt-4 p-4 border rounded-lg bg-secondary/50 max-h-[60vh] overflow-y-auto">
                                                    <p className="font-semibold text-sm">{t('subject')}: <span className="font-normal">{emailContent?.subject}</span></p>
                                                    <hr className="my-2"/>
                                                    <div className="prose prose-sm dark:prose-invert" dangerouslySetInnerHTML={{ __html: emailContent?.body.replace(/\n/g, '<br />') ?? '' }} />
                                                </div>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>{t('close')}</AlertDialogCancel>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                         <Button variant="outline" onClick={handlePrint}>
                                            <Printer className="mr-2 h-4 w-4" />
                                            {t('printReport')}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </CardContent>
                </Card>
            </div>
            
            <div className="hidden print:block printable">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold">{t('cryptoReportTitle')}</h1>
                    <h2 className="text-xl text-muted-foreground">{t('project')}: Q1 Marketing Campaign</h2>
                    {reportSignature && <p className="text-xs text-muted-foreground mt-2">{t('generatedOn')} {format(new Date(), 'PP')}</p>}
                </div>

                {reportSignature && (
                    <div className="mb-8 break-inside-avoid">
                        <h4 className="font-semibold">{t('reportSignature')}</h4>
                        <p className="text-xs text-muted-foreground break-all font-mono p-2 bg-slate-100 dark:bg-slate-800 rounded-md mt-1">
                            {reportSignature}
                        </p>
                    </div>
                )}
                
                <h3 className="text-xl font-bold mb-4">{t('invalidatedRecords')}</h3>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('module')}</TableHead>
                            <TableHead>{t('recordDetails')}</TableHead>
                            <TableHead>{t('invalidatedBy')}</TableHead>
                            <TableHead>{t('timestamp')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {mockInvalidatedRecords.map((record, index) => (
                            <TableRow key={`print-${index}`} className="break-inside-avoid">
                                <TableCell>{t(record.moduleId.toLowerCase() as any)}</TableCell>
                                <TableCell>{record.details}</TableCell>
                                <TableCell>{record.invalidatedBy}</TableCell>
                                <TableCell>{format(new Date(record.timestamp), 'PPpp')}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </>
    );
}
