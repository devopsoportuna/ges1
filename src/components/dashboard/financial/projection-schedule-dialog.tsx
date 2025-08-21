
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTranslation } from '@/contexts/language-context';
import type { ProgramacionRow } from '@/app/dashboard/projects/[id]/financial/page';
import { Progress } from '@/components/ui/progress';
import { Printer, Save, AlertTriangle, PlusCircle, Trash2, CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Switch } from '@/components/ui/switch';
import type { TrafficLightThresholds } from '@/lib/types';
import { getTrafficLightThresholds as getGlobalTrafficLightThresholds } from '@/lib/mock-settings-db';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';


interface ProjectionScheduleDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    programacionRow: ProgramacionRow | null;
    onSave: (updatedRow: ProgramacionRow) => void;
    formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
}

export function ProjectionScheduleDialog({ isOpen, onOpenChange, programacionRow, onSave, formatNumber }: ProjectionScheduleDialogProps) {
    const { t, language } = useTranslation();
    const { toast } = useToast();
    const [projections, setProjections] = useState<Record<string, number>>({});
    const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
    const [error, setError] = useState<string | null>(null);
    const [newProjectionDate, setNewProjectionDate] = useState<Date | undefined>(undefined);
    const [newProjectionAmount, setNewProjectionAmount] = useState('');

    const [useCustomThresholds, setUseCustomThresholds] = useState(false);
    const [customThresholds, setCustomThresholds] = useState<TrafficLightThresholds>(getGlobalTrafficLightThresholds());


    useEffect(() => {
        if (programacionRow) {
            setProjections(programacionRow.projections || {});
            setUseCustomThresholds(!!programacionRow.trafficLightThresholds);
            setCustomThresholds(programacionRow.trafficLightThresholds || getGlobalTrafficLightThresholds());
        }
    }, [programacionRow]);

    const totalProjected = useMemo(() => {
        return Object.values(projections).reduce((sum, value) => sum + (Number(value) || 0), 0);
    }, [projections]);
    
    const remainingToProject = (programacionRow?.valor || 0) - totalProjected;

    const daysInMonth = useMemo(() => {
        const start = startOfMonth(currentMonth);
        const end = endOfMonth(currentMonth);
        return eachDayOfInterval({ start, end });
    }, [currentMonth]);

    const handleProjectionChange = (dateKey: string, value: string) => {
        const numValue = parseFloat(value) || 0;
        
        const newProjections = { ...projections, [dateKey]: numValue };
        const newTotalProjected = Object.values(newProjections).reduce((sum, val) => sum + (Number(val) || 0), 0);

        if (newTotalProjected > (programacionRow?.valor || 0)) {
            setError(t('projectionExceedsBudget'));
        } else {
            setError(null);
        }

        setProjections(newProjections);
    };
    
    const handleThresholdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const [color, key] = name.split('.');
        const numericValue = value === '' ? '' : Number(value);

        setCustomThresholds(prev => ({
            ...prev,
            [color]: {
                ...prev[color as keyof TrafficLightThresholds],
                [key]: numericValue,
            }
        }));
    };
    
    const handleAddProjection = () => {
        if (!newProjectionDate || !newProjectionAmount) {
            toast({ title: "Incomplete Data", description: "Please select a date and enter an amount.", variant: "destructive" });
            return;
        }

        const dateKey = format(newProjectionDate, 'yyyy-MM-dd');
        handleProjectionChange(dateKey, newProjectionAmount);

        // Reset form
        setNewProjectionDate(undefined);
        setNewProjectionAmount('');
    };

    const handleRemoveProjection = (dateKey: string) => {
        const newProjections = { ...projections };
        delete newProjections[dateKey];
        
        const newTotalProjected = Object.values(newProjections).reduce((sum, val) => sum + (Number(val) || 0), 0);
        if (newTotalProjected <= (programacionRow?.valor || 0)) {
            setError(null);
        }

        setProjections(newProjections);
    };

    const handleSave = () => {
        if (totalProjected > (programacionRow?.valor || 0)) {
            toast({
                title: t('saveError'),
                description: t('projectionExceedsBudget'),
                variant: 'destructive',
            });
            return;
        }
        if (programacionRow) {
            const updatedRow = { 
                ...programacionRow, 
                projections, 
                trafficLightThresholds: useCustomThresholds ? customThresholds : undefined 
            };
            onSave(updatedRow);
            toast({ title: t('projectionsSaved') });
            onOpenChange(false);
        }
    };
    
    const handlePrint = () => {
        const printContent = document.getElementById('projection-printable-area');
        if (printContent) {
            const newWindow = window.open('', '_blank', 'height=800,width=1200');
            if(newWindow) {
                newWindow.document.write('<html><head><title>Print Projections</title>');
                // Copy styles from main window
                Array.from(document.styleSheets).forEach(styleSheet => {
                    try {
                        const rules = styleSheet.cssRules;
                        const style = newWindow.document.createElement('style');
                        Array.from(rules).forEach(rule => style.appendChild(newWindow.document.createTextNode(rule.cssText)));
                        newWindow.document.head.appendChild(style);
                    } catch (e) {
                        console.warn("Could not copy stylesheet, may be cross-origin.", e);
                    }
                });
                newWindow.document.write(`
                    <style>
                        @media print {
                            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                            @page { size: A4 landscape; margin: 0.5in; }
                            .non-printable-dialog { display: none !important; }
                        }
                    </style>
                `);
                newWindow.document.write('</head><body>');
                newWindow.document.write(printContent.innerHTML);
                newWindow.document.write('</body></html>');
                newWindow.document.close();
                newWindow.focus();
                setTimeout(() => {
                    newWindow.print();
                    newWindow.close();
                }, 250);
            }
        }
    };


    if (!programacionRow) return null;

    const printableContent = (
         <div className="printable-dialog">
            <div className="mb-8 text-center">
                <h1 className="text-2xl font-bold">{t('budgetProjection')}</h1>
                <h2 className="text-lg text-muted-foreground">{programacionRow.rubro}</h2>
            </div>
             <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('date')}</TableHead>
                        <TableHead className="text-right">{t('projectedAmount')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {Object.entries(projections).sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime()).map(([date, value]) => {
                        if(Number(value) > 0) {
                            return (
                                <TableRow key={`print-${date}`}>
                                    <TableCell>{format(new Date(date), 'PPP')}</TableCell>
                                    <TableCell className="text-right">{formatNumber(Number(value))}</TableCell>
                                </TableRow>
                            )
                        }
                        return null;
                    })}
                </TableBody>
            </Table>
        </div>
    );
    
    const sortedProjections = Object.entries(projections)
        .filter(([, value]) => Number(value) > 0)
        .sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime());

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-4xl h-[90vh] flex flex-col p-0">
                    <DialogHeader className="p-6 pb-4 border-b shrink-0">
                        <DialogTitle>{t('budgetProjection')}: {programacionRow.rubro}</DialogTitle>
                        <DialogDescription>{t('projectionDescription')}</DialogDescription>
                    </DialogHeader>
                    <div className="grid md:grid-cols-2 gap-6 px-6 py-4 flex-1 overflow-y-auto">
                        <div className="flex flex-col gap-4">
                             <div className="p-4 border rounded-lg space-y-3">
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm font-medium">
                                        <span>{t('totalBudgeted')}</span>
                                        <span>{formatNumber(programacionRow.valor)}</span>
                                    </div>
                                    <Progress value={(totalProjected / programacionRow.valor) * 100} />
                                </div>
                                 <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t('totalProjected')}</span>
                                    <span className={cn(totalProjected > programacionRow.valor && "text-destructive font-semibold")}>
                                        {formatNumber(totalProjected)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t('remainingToProject')}</span>
                                    <span>{formatNumber(remainingToProject)}</span>
                                </div>
                                {error && (
                                     <Alert variant="destructive" className="mt-2">
                                        <AlertTriangle className="h-4 w-4" />
                                        <AlertTitle>{t('error')}</AlertTitle>
                                        <AlertDescription>{error}</AlertDescription>
                                    </Alert>
                                )}
                             </div>
                             <div className="border rounded-lg p-4 space-y-4">
                                <h4 className="font-semibold">{t('addProjection')}</h4>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn("justify-start text-left font-normal flex-1", !newProjectionDate && "text-muted-foreground")}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {newProjectionDate ? format(newProjectionDate, "PPP") : <span>{t('pickADate')}</span>}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={newProjectionDate}
                                            onSelect={setNewProjectionDate}
                                            initialFocus
                                        />
                                        </PopoverContent>
                                    </Popover>
                                    <Input 
                                        type="number" 
                                        placeholder={t('projectedAmount')} 
                                        value={newProjectionAmount}
                                        onChange={(e) => setNewProjectionAmount(e.target.value)}
                                        className="sm:w-40"
                                    />
                                    <Button onClick={handleAddProjection} className="shrink-0">
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        {t('add')}
                                    </Button>
                                </div>
                             </div>

                              <Accordion type="single" collapsible className="w-full">
                                <AccordionItem value="thresholds">
                                     <div className="flex items-center justify-between py-4 font-medium border-b">
                                        <AccordionTrigger className="flex-1 py-0 hover:no-underline">
                                            {t('trafficLightSettings')}
                                        </AccordionTrigger>
                                        <Switch id="custom-threshold-switch" checked={useCustomThresholds} onCheckedChange={setUseCustomThresholds} />
                                    </div>
                                    <AccordionContent>
                                        <div className="p-4 border border-t-0 rounded-b-md space-y-4">
                                            <p className="text-sm text-muted-foreground">{t('trafficLightSettingsDesc')}</p>
                                            <div>
                                                <h4 className="font-semibold text-sm mb-1">{t('redThreshold')} (0% - X%)</h4>
                                                <div className="grid grid-cols-2 gap-4 items-center">
                                                    <div className="space-y-1">
                                                        <Label htmlFor="red.upper" className="text-xs">{t('upperLimit')}</Label>
                                                        <Input id="red.upper" name="red.upper" type="number" value={customThresholds.red.upper} onChange={handleThresholdChange} placeholder="80" required disabled={!useCustomThresholds}/>
                                                    </div>
                                                    <span className="h-4 w-4 rounded-full bg-red-500" />
                                                </div>
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-sm mb-1">{t('yellowThreshold')} (X% - Y%)</h4>
                                                <div className="grid grid-cols-3 gap-4 items-center">
                                                    <div className="space-y-1">
                                                        <Label htmlFor="yellow.lower" className="text-xs">{t('lowerLimit')}</Label>
                                                        <Input id="yellow.lower" name="yellow.lower" type="number" value={customThresholds.yellow.lower} onChange={handleThresholdChange} placeholder="80" required disabled={!useCustomThresholds}/>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <Label htmlFor="yellow.upper" className="text-xs">{t('upperLimit')}</Label>
                                                        <Input id="yellow.upper" name="yellow.upper" type="number" value={customThresholds.yellow.upper} onChange={handleThresholdChange} placeholder="95" required disabled={!useCustomThresholds}/>
                                                    </div>
                                                    <span className="h-4 w-4 rounded-full bg-yellow-500" />
                                                </div>
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-sm mb-1">{t('greenThreshold')} (> Y%)</h4>
                                                <div className="grid grid-cols-2 gap-4 items-center">
                                                    <div className="space-y-1">
                                                        <Label htmlFor="green.lower" className="text-xs">{t('lowerLimit')}</Label>
                                                        <Input id="green.lower" name="green.lower" type="number" value={customThresholds.green.lower} onChange={handleThresholdChange} placeholder="95" required disabled={!useCustomThresholds}/>
                                                    </div>
                                                    <span className="h-4 w-4 rounded-full bg-green-500" />
                                                </div>
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        </div>
                        <div className="border rounded-lg flex flex-col">
                            <h3 className="p-4 border-b shrink-0 font-semibold">{t('scheduledProjections')}</h3>
                            <ScrollArea className="flex-1 p-1">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[150px]">{t('date')}</TableHead>
                                            <TableHead>{t('projectedAmount')}</TableHead>
                                            <TableHead className="w-10"></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {sortedProjections.length > 0 ? sortedProjections.map(([dateKey, value]) => (
                                            <TableRow key={dateKey}>
                                                <TableCell>{format(new Date(dateKey), 'PPP')}</TableCell>
                                                <TableCell>
                                                    <Input
                                                        type="number"
                                                        placeholder="0.00"
                                                        value={value || ''}
                                                        onChange={(e) => handleProjectionChange(dateKey, e.target.value)}
                                                        className="h-8"
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveProjection(dateKey)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                                    {t('noProjectionsScheduled')}
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </div>
                    </div>
                    <DialogFooter className="p-6 pt-4 border-t shrink-0">
                         <Button variant="outline" onClick={handlePrint} className="non-printable-dialog">
                            <Printer className="mr-2 h-4 w-4" />
                            {t('print')}
                        </Button>
                        <div className="flex-grow"></div>
                        <Button variant="ghost" onClick={() => onOpenChange(false)} className="non-printable-dialog">{t('cancel')}</Button>
                        <Button onClick={handleSave} disabled={!!error} className="non-printable-dialog">
                            <Save className="mr-2 h-4 w-4"/>
                            {t('saveProjections')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <div id="projection-printable-area" className="hidden">
                {printableContent}
            </div>
        </>
    );
}

    