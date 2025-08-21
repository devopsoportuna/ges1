
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Calendar as CalendarIcon, FileDown, FileText } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import type { AuditLog, AuditModule } from '@/lib/types';
import { useTranslation } from '@/contexts/language-context';
import { cn } from '@/lib/utils';

const mockAuditLogs: AuditLog[] = [
    { id: 'log-1', timestamp: new Date(Date.now() - 3600000), user: 'manager@innovate.com', module: 'Project', action: 'create', recordId: 'proj-4', details: { key: 'logDetail_createProject', params: { projectName: 'Annual Company Retreat' } } },
    { id: 'log-2', timestamp: new Date(Date.now() - 7200000), user: 'op@innovate.com', module: 'Operational', action: 'update', recordId: 'act-1', details: { key: 'logDetail_updateActivity', params: { activityName: 'Training / Module 1' } } },
    { id: 'log-3', timestamp: new Date(Date.now() - 86400000), user: 'manager@solutions.com', module: 'Financial', action: 'invalidate', recordId: 'rec-1', details: { key: 'logDetail_invalidateFinancial', params: { reason: 'incorrect budget line association' } } },
    { id: 'log-4', timestamp: new Date(Date.now() - 172800000), user: 'manager@innovate.com', module: 'User', action: 'delete', recordId: 'user-temp', details: { key: 'logDetail_deleteUser', params: { userEmail: 'temp@external.com', projectName: 'Q1 Marketing Campaign' } } },
    { id: 'log-5', timestamp: new Date(), user: 'manager@innovate.com', module: 'Financial', action: 'create', recordId: 'rec-3', details: { key: 'logDetail_createFinancial', params: { value: '$5000' } } },
];

const modules: AuditModule[] = ['Financial', 'Operational', 'Strategic', 'Project', 'User'];

export function AuditLog() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);
    const [userFilter, setUserFilter] = useState('');
    const [moduleFilter, setModuleFilter] = useState<AuditModule | 'All'>('All');
    const [date, setDate] = useState<DateRange | undefined>({
        from: addDays(new Date(), -30),
        to: new Date(),
    });
    
    useEffect(() => {
        setIsClient(true);
    }, []);
    
    const formatLogDetails = (log: AuditLog) => {
        if (typeof log.details === 'object' && log.details !== null) {
            const { key, params } = log.details;
            // A type guard to ensure the key is valid
            const isValidKey = (k: string): k is Parameters<typeof t>[0] => true;
            if(isValidKey(key)) {
                return t(key, params);
            }
        }
        // Fallback for plain string details
        return String(log.details);
    }

    const filteredLogs = useMemo(() => {
        return mockAuditLogs.filter(log => {
            const logDate = log.timestamp;
            const userMatch = log.user.toLowerCase().includes(userFilter.toLowerCase());
            const moduleMatch = moduleFilter === 'All' || log.module === moduleFilter;
            
            let dateMatch = true;
            if (date?.from && !date.to) {
                dateMatch = logDate >= date.from;
            } else if (date?.from && date.to) {
                dateMatch = logDate >= date.from && logDate <= addDays(date.to, 1);
            }
            
            return userMatch && moduleMatch && dateMatch;
        });
    }, [userFilter, moduleFilter, date]);

    const handleExportExcel = () => {
        const dataForSheet = filteredLogs.map(log => ({
            [t('timestamp')]: format(log.timestamp, 'PPpp'),
            [t('user')]: log.user,
            [t('module')]: log.module,
            [t('action')]: t(log.action as any),
            'Record ID': log.recordId,
            [t('details')]: formatLogDetails(log),
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataForSheet);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Audit Log");

        XLSX.writeFile(workbook, `Audit_Log_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);

        toast({ title: t('exportSuccessTitle'), description: "Audit log exported to Excel." });
    };

    const handleExportPdf = () => {
        window.print();
    };

    if (!isClient) {
        // You can return a skeleton loader here if you prefer
        return <div>Loading...</div>;
    }

    return (
        <>
            <Card className="non-printable">
                <CardHeader>
                    <CardTitle>{t('activityHistory')}</CardTitle>
                    <CardDescription>{t('activityHistoryDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row flex-wrap gap-2 mb-4">
                        <Input
                            placeholder={t('filterByUser')}
                            value={userFilter}
                            onChange={(e) => setUserFilter(e.target.value)}
                            className="max-w-sm"
                        />
                         <Select value={moduleFilter} onValueChange={(v) => setModuleFilter(v as AuditModule | 'All')}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder={t('filterByModule')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="All">{t('allModules')}</SelectItem>
                                {modules.map(mod => <SelectItem key={mod} value={mod}>{mod}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                "w-full sm:w-[300px] justify-start text-left font-normal",
                                !date && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date?.from ? (
                                date.to ? (
                                    <>
                                    {format(date.from, "LLL dd, y")} -{" "}
                                    {format(date.to, "LLL dd, y")}
                                    </>
                                ) : (
                                    format(date.from, "LLL dd, y")
                                )
                                ) : (
                                <span>{t('pickADate')}</span>
                                )}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={date?.from}
                                selected={date}
                                onSelect={setDate}
                                numberOfMonths={2}
                            />
                            </PopoverContent>
                        </Popover>
                        <div className="flex-grow" />
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={handleExportPdf}>
                                <FileText className="mr-2 h-4 w-4"/>
                                {t('exportToPDF')}
                            </Button>
                            <Button variant="outline" onClick={handleExportExcel}>
                                <FileDown className="mr-2 h-4 w-4"/>
                                {t('exportToExcel')}
                            </Button>
                        </div>
                    </div>

                    <ScrollArea className="h-[60vh]">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[200px]">{t('timestamp')}</TableHead>
                                    <TableHead className="w-[180px]">{t('user')}</TableHead>
                                    <TableHead className="w-[120px]">{t('module')}</TableHead>
                                    <TableHead className="w-[100px]">{t('action')}</TableHead>
                                    <TableHead>{t('details')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredLogs.map(log => (
                                    <TableRow key={log.id}>
                                        <TableCell>{isClient && format(log.timestamp, 'PPpp')}</TableCell>
                                        <TableCell className="font-medium">{log.user}</TableCell>
                                        <TableCell>{log.module}</TableCell>
                                        <TableCell><span className="capitalize">{t(log.action as any)}</span></TableCell>
                                        <TableCell>{formatLogDetails(log)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>
            <div className="hidden print:block printable">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold">Audit Log Report</h1>
                    <h2 className="text-xl text-muted-foreground">Generated on {isClient && format(new Date(), 'PP')}</h2>
                </div>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('timestamp')}</TableHead>
                            <TableHead>{t('user')}</TableHead>
                            <TableHead>{t('module')}</TableHead>
                            <TableHead>{t('action')}</TableHead>
                            <TableHead>{t('details')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredLogs.map(log => (
                            <TableRow key={`print-${log.id}`}>
                                <TableCell>{isClient && format(log.timestamp, 'PPpp')}</TableCell>
                                <TableCell>{log.user}</TableCell>
                                <TableCell>{log.module}</TableCell>
                                <TableCell>{t(log.action as any)}</TableCell>
                                <TableCell>{formatLogDetails(log)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </>
    )
}
