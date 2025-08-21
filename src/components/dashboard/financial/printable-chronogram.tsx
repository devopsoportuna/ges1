
"use client";

import React, { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProgramacionRow } from '@/app/dashboard/projects/[id]/financial/page';
import { format, eachMonthOfInterval, startOfMonth, endOfMonth, getDaysInMonth, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import type { TFunction } from '@/lib/translations';

interface FinancialRecord {
  objetivo: string;
  levels: string[];
  rubro: string;
  valor: number;
  fechaRelacion: string;
}

interface PrintableChronogramProps {
    programacionData: ProgramacionRow[];
    financialRecordsData: FinancialRecord[];
    formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
    language: string;
    t: TFunction;
}

export function PrintableChronogram({ programacionData, financialRecordsData, formatNumber, language, t }: PrintableChronogramProps) {

    const { months, minDate, maxDate } = useMemo(() => {
        let min: Date | null = null;
        let max: Date | null = null;

        const allDates: Date[] = [];
        programacionData.forEach(row => {
            if (row.projections) {
                allDates.push(...Object.keys(row.projections).map(d => new Date(d)));
            }
        });
        financialRecordsData.forEach(rec => {
            if(rec.fechaRelacion) allDates.push(new Date(rec.fechaRelacion));
        });

        if (allDates.length === 0) return { months: [], minDate: null, maxDate: null };
        
        const minDateValue = new Date(Math.min(...allDates.map(d => d.getTime())));
        const maxDateValue = new Date(Math.max(...allDates.map(d => d.getTime())));

        const interval = { start: startOfMonth(minDateValue), end: endOfMonth(maxDateValue) };
        return { months: eachMonthOfInterval(interval), minDate: minDateValue, maxDate: maxDateValue };

    }, [programacionData, financialRecordsData]);

    const dateLocale = language === 'es' ? es : undefined;
    
    if (months.length === 0) {
        return (
            <div className="p-8 text-center">
                <p>{t('noProjectionsYet')}</p>
            </div>
        );
    }
    
    return (
        <div className="p-4 printable-chronogram">
            <h1 className="text-xl font-bold text-center mb-4">{t('budgetProjectionChronogram')}</h1>
            <Table className="border-collapse border border-slate-400">
                <TableHeader>
                    <TableRow>
                        <TableHead rowSpan={2} className="min-w-[200px] border border-slate-300 align-middle text-center font-bold bg-slate-100">{t('budgetLine')}</TableHead>
                        {months.map(month => (
                            <TableHead 
                                key={month.toString()} 
                                className="text-center p-1 border border-slate-300 font-bold bg-slate-100 capitalize"
                            >
                                {format(month, 'MMMM yyyy', { locale: dateLocale })}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {programacionData.map(row => (
                        <TableRow key={row.id}>
                            <TableCell className="font-medium text-xs border border-slate-300">
                                {row.objetivo} / {row.levels.join(' / ')} / {row.rubro}
                            </TableCell>
                             {months.map(month => {
                                 const monthStart = startOfMonth(month);
                                 const monthEnd = endOfMonth(month);
                                 
                                 const projectedInMonth = Object.entries(row.projections || {})
                                     .filter(([dateStr]) => isWithinInterval(new Date(dateStr), { start: monthStart, end: monthEnd }))
                                     .reduce((sum, [, value]) => sum + Number(value), 0);
                                     
                                 const executedInMonth = financialRecordsData
                                     .filter(rec => 
                                         rec.objetivo === row.objetivo &&
                                         rec.rubro === row.rubro &&
                                         rec.levels.join('/') === row.levels.join('/') &&
                                         isWithinInterval(new Date(rec.fechaRelacion), { start: monthStart, end: monthEnd })
                                     )
                                     .reduce((sum, rec) => sum + rec.valor, 0);

                                return (
                                    <TableCell 
                                        key={`${row.id}-${month.toString()}`} 
                                        className="p-1 text-center border border-slate-300 text-xs"
                                    >
                                       <div className="space-y-1">
                                            <div className="bg-blue-100 p-1 rounded-sm" title={`Projected: $${formatNumber(projectedInMonth)}`}>
                                                P: ${formatNumber(projectedInMonth, {notation: 'compact'})}
                                            </div>
                                            <div className="bg-green-100 p-1 rounded-sm" title={`Executed: $${formatNumber(executedInMonth)}`}>
                                                E: ${formatNumber(executedInMonth, {notation: 'compact'})}
                                            </div>
                                       </div>
                                    </TableCell>
                                )
                            })}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
