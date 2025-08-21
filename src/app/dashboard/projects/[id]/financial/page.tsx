

"use client"

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from "@/contexts/language-context";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Save, Edit, Trash2, CheckCircle, Eye, BarChart2, PlusCircle, X, ChevronRight, Package, Printer, Minimize2, Maximize2, XCircle, ChevronDown, ArrowLeft, FileSpreadsheet, Download, File, CalendarClock, GanttChartSquare, Calendar as CalendarIcon } from 'lucide-react';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';

import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, ChartStyle, ChartContext } from "@/components/ui/chart";
import { BarChart, CartesianGrid, XAxis, Bar, YAxis } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SelectField } from '@/components/dashboard/financial/select-field';
import type { Project, TrafficLightThresholds } from "@/lib/types";
import Link from "next/link";
import { useParams } from 'next/navigation';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { useToast } from '@/hooks/use-toast';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getProjectById } from '@/lib/mock-project-db';
import { ProjectionScheduleDialog } from '@/components/dashboard/financial/projection-schedule-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { PrintableChronogram } from '@/components/dashboard/financial/printable-chronogram';
import { format, eachMonthOfInterval, startOfMonth, endOfMonth, isWithinInterval, addDays } from 'date-fns';
import { es } from 'date-fns/locale';

export type ProgramacionRow = {
  id: string;
  objetivo: string;
  levels: string[];
  rubro: string;
  valor: number;
  projections?: Record<string, number>; // date string 'YYYY-MM-DD' -> amount
  trafficLightThresholds?: TrafficLightThresholds;
};

type FinancialRecord = {
  id: string;
  direccion: string;
  proyecto: string;
  objetivo: string;
  levels: string[];
  rubro: string;
  valor: number;
  adjuntos: File[];
  fechaRegistro: string;
  fechaRelacion: string;
  cuentaPagadora: string;
  estado: string;
  desembolso: string;
  porcentaje: string;
  comentario: string;
  validationStatus: 'validated' | 'invalidated' | 'none';
  signature: string | null;
};

const getRecordDigest = async (record: Omit<FinancialRecord, 'signature' | 'adjuntos'>) => {
  const recordString = JSON.stringify(record);
  const encoder = new TextEncoder();
  const data = encoder.encode(recordString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const signDigest = async (digest: string) => {
  // In a real app, this key would be securely managed per user.
  const secret = 'user-specific-secret-key-for-demo';
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(digest));
  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  return signatureArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const initialProgramacionData: { id: string, objetivo: string, nivel1: string, nivel2: string, nivel3: string, rubro: string, valor: number }[] = [
  { id: 'prog-1', objetivo: 'Objective A', nivel1: 'Activity A1', nivel2: 'SubA1-1', nivel3: 'Detail A1', rubro: 'Budget Line A', valor: 1000000 },
  { id: 'prog-2', objetivo: 'Objective B', nivel1: 'Activity B1', nivel2: 'SubB1-1', nivel3: 'Detail B1', rubro: 'Budget Line B', valor: 500000 }
];

const initialDesembolsos = [{ numero: '1', valor: 300000 }, { numero: '2', valor: 450000 }];
const initialCuentasPagadoras = ['Account 1', 'Account 2'];
const initialEstados = ['Pending', 'Approved'];

const chartConfig = {
  programmed: { label: "Programmed", color: "hsl(var(--muted-foreground))" },
  executed: { label: "Executed", color: "hsl(var(--primary))" },
} satisfies ChartConfig;


export default function FinancialModulePage() {
  const params = useParams<{ id: string }>();
  const { t, language } = useTranslation();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isClient, setIsClient] = useState(false);
  
  const [activePrint, setActivePrint] = useState<string | null>(null);

  const [project, setProject] = useState<Project | undefined>();
  const [editingProgramacionRow, setEditingProgramacionRow] = useState<ProgramacionRow | null>(null);
  const [isProjectionDialogOpen, setIsProjectionDialogOpen] = useState(false);

  useEffect(() => {
    setIsClient(true);
    if (params.id) {
        setProject(getProjectById(params.id));
    }
  }, [params.id]);
  
  const [objectiveHeading, setObjectiveHeading] = useState('Objective');
  const [levelHeadings, setLevelHeadings] = useState(['Level 1', 'Level 2', 'Level 3']);

  const initialProgramacion: ProgramacionRow[] = useMemo(() => initialProgramacionData.map(item => ({
    id: item.id,
    objetivo: item.objetivo,
    levels: [item.nivel1, item.nivel2, item.nivel3].slice(0, levelHeadings.length),
    rubro: item.rubro,
    valor: item.valor,
    projections: {},
  })), [levelHeadings.length]);

  const [programacion, setProgramacion] = useState<ProgramacionRow[]>(initialProgramacion);
  const [financialRecords, setFinancialRecords] = useState<FinancialRecord[]>([]);
  const [chartGroupBy, setChartGroupBy] = useState<'rubro' | 'objetivo'>('rubro');
  const [openAccordionItems, setOpenAccordionItems] = useState<string[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<FinancialRecord | null>(null);

  useEffect(() => {
    if (project) {
        setFinancialRecords([
            { 
                id: 'rec-1',
                direccion: project.address,
                proyecto: project.name,
                objetivo: 'Objective A', 
                levels: ['Activity A1', 'SubA1-1', 'Detail A1'], 
                rubro: 'Budget Line A', 
                valor: 750000,
                adjuntos: [],
                fechaRegistro: '2024-01-15',
                fechaRelacion: '2024-01-20',
                cuentaPagadora: 'Account 1',
                estado: 'Approved',
                desembolso: '1',
                porcentaje: '20',
                comentario: 'Initial execution for Objective A.',
                validationStatus: 'none',
                signature: null,
            },
            { 
                id: 'rec-2',
                direccion: project.address,
                proyecto: project.name,
                objetivo: 'Objective B', 
                levels: ['Activity B1', 'SubB1-1', 'Detail B1'], 
                rubro: 'Budget Line B', 
                valor: 400000,
                adjuntos: [],
                fechaRegistro: '2024-02-10',
                fechaRelacion: '2024-02-12',
                cuentaPagadora: 'Account 2',
                estado: 'Approved',
                desembolso: '2',
                porcentaje: '80',
                comentario: 'Initial execution for Objective B.',
                validationStatus: 'none',
                signature: null,
            },
        ]);
    }
  }, [project]);


  const [formData, setFormData] = useState({
    rubro: '',
    objetivo: '',
    levels: Array(levelHeadings.length).fill(''),
    adjuntos: [] as File[],
    fechaRegistro: '',
    fechaRelacion: '',
    cuentaPagadora: '',
    estado: '',
    valor: '',
    desembolso: '',
    porcentaje: '',
    comentario: '',
    busqueda: '',
  });

  const [desembolsos, setDesembolsos] = useState(initialDesembolsos);
  const [cuentasPagadoras, setCuentasPagadoras] = useState(initialCuentasPagadoras);
  const [estados, setEstados] = useState(initialEstados);

  useEffect(() => {
    const newLevels = Array(levelHeadings.length).fill('');
    // Persist levels if a record is being edited
    if (selectedRecord) {
      selectedRecord.levels.forEach((level, i) => {
        if (i < newLevels.length) newLevels[i] = level;
      });
    }
    setFormData(prev => ({ ...prev, levels: newLevels }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelHeadings.length]);


  const objectiveOptions = useMemo(() => {
    return [...new Set(programacion.map(p => p.objetivo))].filter(Boolean);
  }, [programacion]);

  const getLevelOptions = (levelIndex: number): string[] => {
    let filteredProgramacion = programacion;

    if (levelIndex === 0) {
      if (!formData.objetivo) return [];
      filteredProgramacion = filteredProgramacion.filter(p => p.objetivo === formData.objetivo);
    } else {
      const parentLevelValue = formData.levels[levelIndex - 1];
      if (!formData.objetivo || !parentLevelValue) return [];

      filteredProgramacion = filteredProgramacion.filter(p => p.objetivo === formData.objetivo);
      for (let i = 0; i < levelIndex; i++) {
        if (!formData.levels[i]) return [];
        filteredProgramacion = filteredProgramacion.filter(p => p.levels[i] === formData.levels[i]);
      }
    }
    
    return [...new Set(
        filteredProgramacion.map(p => p.levels[levelIndex])
    )].filter(Boolean);
  };

  const budgetLineOptions = useMemo(() => {
    if (!formData.objetivo) return [];
    
    let filteredProgramacion = programacion.filter(p => p.objetivo === formData.objetivo);

    for (let i = 0; i < formData.levels.length; i++) {
        if (formData.levels[i]) {
            filteredProgramacion = filteredProgramacion.filter(p => p.levels[i] === formData.levels[i]);
        } else {
            break;
        }
    }
    
    return [...new Set(filteredProgramacion.map(p => p.rubro))].filter(Boolean);
  }, [formData.objetivo, formData.levels, programacion]);

  const disbursementUsage = useMemo(() => {
    const usageMap = new Map<string, number>();
    financialRecords.forEach(record => {
        if (record.desembolso && record.porcentaje && record.valor) {
        const allocatedValue = record.valor * (parseFloat(record.porcentaje) / 100);
        if (isNaN(allocatedValue)) return;
        const currentUsage = usageMap.get(record.desembolso) || 0;
        usageMap.set(record.desembolso, currentUsage + allocatedValue);
        }
    });
    return usageMap;
  }, [financialRecords]);
  
  const selectedDisbursementInfo = useMemo(() => {
    if (!formData.desembolso) return null;
    const disbursement = desembolsos.find(d => d.numero === formData.desembolso);
    if (!disbursement) return null;

    let used = disbursementUsage.get(formData.desembolso) || 0;
    
    // If editing a record that was previously on this disbursement, subtract its old value from usage
    // to show the balance available for the new value.
    if (selectedRecord && selectedRecord.desembolso === formData.desembolso) {
        const originalAllocatedValue = selectedRecord.valor * (parseFloat(selectedRecord.porcentaje || '0') / 100);
        if (!isNaN(originalAllocatedValue)) {
            used -= originalAllocatedValue;
        }
    }

    const remaining = disbursement.valor - used;
    return { total: disbursement.valor, remaining: remaining, used: used };
  }, [formData.desembolso, desembolsos, disbursementUsage, selectedRecord]);

  const handleProgramacionChange = (index: number, field: keyof ProgramacionRow, value: any) => {
    const updated = [...programacion];
    (updated[index] as any)[field] = value;
    setProgramacion(updated);
  };

  const handleProgramacionLevelChange = (rowIndex: number, levelIndex: number, value: string) => {
    const updated = [...programacion];
    updated[rowIndex].levels[levelIndex] = value;
    setProgramacion(updated);
  };

  const handleLevelHeadingChange = (index: number, value: string) => {
    const updatedHeadings = [...levelHeadings];
    updatedHeadings[index] = value;
    setLevelHeadings(updatedHeadings);
  };

  const addLevel = () => {
    const newLevelName = `Level ${levelHeadings.length + 1}`;
    setLevelHeadings([...levelHeadings, newLevelName]);
    setProgramacion(programacion.map(p => ({
        ...p,
        levels: [...p.levels, '']
    })));
  };

  const removeLevel = (indexToRemove: number) => {
    if (levelHeadings.length <= 1) return; // Prevent removing all levels
    setLevelHeadings(levelHeadings.filter((_, i) => i !== indexToRemove));
    setProgramacion(programacion.map(p => ({
        ...p,
        levels: p.levels.filter((_, i) => i !== indexToRemove)
    })));
  };

  const addProgramacionRow = () => {
      setProgramacion([...programacion, { id: `prog-${Date.now()}`, objetivo: '', levels: Array(levelHeadings.length).fill(''), rubro: '', valor: 0 }]);
  };

  const removeProgramacionRow = (index: number) => {
      const updated = programacion.filter((_, i) => i !== index);
      setProgramacion(updated);
  };

  const handleDesembolsoChange = (index: number, field: keyof typeof desembolsos[0], value: any) => {
      const updated = [...desembolsos];
      updated[index] = { ...updated[index], [field]: value };
      setDesembolsos(updated);
  };

  const addDesembolsoRow = () => {
      setDesembolsos([...desembolsos, { numero: String(desembolsos.length + 1), valor: 0 }]);
  };

  const removeDesembolsoRow = (index: number) => {
      const updated = desembolsos.filter((_, i) => i !== index);
      setDesembolsos(updated);
  };

  const handleCuentaPagadoraChange = (index: number, value: string) => {
      const updated = [...cuentasPagadoras];
      updated[index] = value;
      setCuentasPagadoras(updated);
  };

  const addCuentaPagadoraRow = () => {
      setCuentasPagadoras([...cuentasPagadoras, 'New Account']);
  };

  const removeCuentaPagadoraRow = (index: number) => {
      const updated = cuentasPagadoras.filter((_, i) => i !== index);
      setCuentasPagadoras(updated);
  };

  const handleEstadoChange = (index: number, value: string) => {
      const updated = [...estados];
      updated[index] = value;
      setEstados(updated);
  };

  const addEstadoRow = () => {
      setEstados([...estados, 'New Status']);
  };

  const removeEstadoRow = (index: number) => {
      const updated = estados.filter((_, i) => i !== index);
      setEstados(updated);
  };

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  function handleSelectChange(name: string, value: string) {
    setFormData(prev => {
      const newFormState = { ...prev, [name]: value };
      // When objective changes, reset all levels and budget line
      if (name === 'objetivo') {
        newFormState.levels = Array(levelHeadings.length).fill('');
        newFormState.rubro = '';
      }
      return newFormState;
    });
  }

  function handleLevelSelectChange(index: number, value: string) {
    setFormData(prev => {
        const newLevels = [...prev.levels];
        newLevels[index] = value;

        // Reset all subsequent levels and the budget line
        for (let i = index + 1; i < newLevels.length; i++) {
            newLevels[i] = '';
        }
        
        return { ...prev, levels: newLevels, rubro: '' };
    });
  }
  
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      setFormData(prev => ({ ...prev, adjuntos: [...prev.adjuntos, ...Array.from(e.target.files!) ] }));
    }
  }

  const handleDeleteAttachment = (indexToDelete: number) => {
    setFormData(prev => ({
        ...prev,
        adjuntos: prev.adjuntos.filter((_, index) => index !== indexToDelete)
    }));
  };

  const handleDownloadAttachment = (file: File) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatNumber = (num: number, options?: Intl.NumberFormatOptions) => {
    const locale = language === 'es' ? 'es-ES' : 'en-US';
    return new Intl.NumberFormat(locale, options).format(num);
  }
  
  const resetForm = () => {
    setSelectedRecord(null);
    setFormData(prev => ({
      busqueda: prev.busqueda,
      rubro: '',
      objetivo: '',
      levels: Array(levelHeadings.length).fill(''),
      adjuntos: [],
      fechaRegistro: '',
      fechaRelacion: '',
      cuentaPagadora: '',
      estado: '',
      valor: '',
      desembolso: '',
      porcentaje: '',
      comentario: '',
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSaveRecord = () => {
    if (!formData.objetivo || !formData.rubro || !formData.valor) {
        toast({
            title: t('missingInfoTitle'),
            description: t('missingInfoDesc'),
            variant: "destructive",
        });
        return;
    }
    
    const budgetVector = programacion.find(p => {
        const objectiveMatch = p.objetivo === formData.objetivo;
        const rubroMatch = p.rubro === formData.rubro;
        const levelsMatch = p.levels.length === formData.levels.length && p.levels.every((level, index) => level === formData.levels[index]);
        return objectiveMatch && rubroMatch && levelsMatch;
    });

    if (!budgetVector) {
        toast({
            title: t('budgetNotFound'),
            description: t('budgetNotFoundMessage'),
            variant: "destructive",
        });
        return;
    }

    const budgetLimit = budgetVector.valor;
    const newValue = parseFloat(formData.valor) || 0;

    const currentSpendingForVector = financialRecords.reduce((total, record) => {
        if (selectedRecord && record.id === selectedRecord.id) {
            return total;
        }

        const objectiveMatch = record.objetivo === formData.objetivo;
        const rubroMatch = record.rubro === formData.rubro;
        const levelsMatch = record.levels.length === formData.levels.length && record.levels.every((level, index) => level === formData.levels[index]);

        if (objectiveMatch && rubroMatch && levelsMatch) {
            return total + record.valor;
        }
        
        return total;
    }, 0);

    if (currentSpendingForVector + newValue > budgetLimit) {
        toast({
            title: t('budgetExceeded'),
            description: t('budgetExceededMessage'),
            variant: "destructive",
        });
        return;
    }

    if (formData.desembolso && formData.porcentaje && formData.valor) {
        const disbursement = desembolsos.find(d => d.numero === formData.desembolso);
        if (disbursement) {
            let totalUsedOnDisbursement = disbursementUsage.get(formData.desembolso) || 0;

            if (selectedRecord && selectedRecord.desembolso === formData.desembolso) {
                const originalAllocation = (selectedRecord.valor || 0) * (parseFloat(selectedRecord.porcentaje || '0') / 100);
                if(!isNaN(originalAllocation)) {
                    totalUsedOnDisbursement -= originalAllocation;
                }
            }

            const newAllocation = (parseFloat(formData.valor) || 0) * (parseFloat(formData.porcentaje) / 100);

            if (!isNaN(newAllocation) && totalUsedOnDisbursement + newAllocation > disbursement.valor) {
                toast({
                    title: t('disbursementExceededTitle'),
                    description: t('disbursementExceededMessage'),
                    variant: "destructive",
                });
                return;
            }
        }
    }


    if (selectedRecord) {
        const updatedRecord = {
            ...selectedRecord,
            direccion: project?.address || '',
            proyecto: project?.name || '',
            objetivo: formData.objetivo,
            levels: formData.levels,
            rubro: formData.rubro,
            valor: parseFloat(formData.valor) || 0,
            adjuntos: formData.adjuntos,
            fechaRegistro: formData.fechaRegistro,
            fechaRelacion: formData.fechaRelacion,
            cuentaPagadora: formData.cuentaPagadora,
            estado: formData.estado,
            desembolso: formData.desembolso,
            porcentaje: formData.porcentaje,
            comentario: formData.comentario,
        };
        setFinancialRecords(financialRecords.map(r => r.id === selectedRecord.id ? updatedRecord : r));
        toast({ title: t('recordUpdatedTitle'), description: t('recordUpdatedDesc') });
    } else {
        const newRecord: FinancialRecord = {
            id: `rec-${Date.now()}`,
            direccion: project?.address || '',
            proyecto: project?.name || '',
            objetivo: formData.objetivo,
            levels: formData.levels,
            rubro: formData.rubro,
            valor: parseFloat(formData.valor) || 0,
            adjuntos: formData.adjuntos,
            fechaRegistro: formData.fechaRegistro,
            fechaRelacion: formData.fechaRelacion,
            cuentaPagadora: formData.cuentaPagadora,
            estado: formData.estado,
            desembolso: formData.desembolso,
            porcentaje: formData.porcentaje,
            comentario: formData.comentario,
            validationStatus: 'none',
            signature: null,
        };
        setFinancialRecords(prev => [...prev, newRecord]);
        toast({ title: t('recordSavedTitle'), description: t('recordSavedDesc') });
    }
    resetForm();
  };

  const handleLoadRecordForEdit = (record: FinancialRecord) => {
    setSelectedRecord(record);
    setFormData({
      ...formData, // keep busqueda
      rubro: record.rubro,
      objetivo: record.objetivo,
      levels: record.levels,
      adjuntos: record.adjuntos,
      fechaRegistro: record.fechaRegistro,
      fechaRelacion: record.fechaRelacion,
      cuentaPagadora: record.cuentaPagadora,
      estado: record.estado,
      valor: String(record.valor),
      desembolso: record.desembolso,
      porcentaje: record.porcentaje,
      comentario: record.comentario,
    });
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const handleDeleteRecord = () => {
    if (!selectedRecord) return;
    setFinancialRecords(financialRecords.filter(r => r.id !== selectedRecord.id));
    toast({ title: t('recordDeletedTitle'), description: t('recordDeletedDesc') });
    resetForm();
  };
  
  const handleValidationAction = async (newStatus: 'validated' | 'invalidated') => {
    if (!selectedRecord) {
        toast({ title: t('noRecordSelectedTitle'), description: t('noRecordSelectedDesc'), variant: "destructive" });
        return;
    }

    // Create a new object for signing, excluding the file and signature itself
    const { adjuntos, signature, ...dataToSign } = {
        ...selectedRecord,
        objetivo: formData.objetivo,
        levels: formData.levels,
        rubro: formData.rubro,
        valor: parseFloat(formData.valor) || 0,
        fechaRegistro: formData.fechaRegistro,
        fechaRelacion: formData.fechaRelacion,
        cuentaPagadora: formData.cuentaPagadora,
        estado: formData.estado,
        desembolso: formData.desembolso,
        porcentaje: formData.porcentaje,
        comentario: formData.comentario,
    };
    
    try {
        const digest = await getRecordDigest(dataToSign);
        const newSignature = await signDigest(digest);
        
        const updatedRecord: FinancialRecord = {
            ...selectedRecord,
            ...dataToSign,
            adjuntos: formData.adjuntos,
            validationStatus: newStatus,
            signature: newSignature,
        };

        setFinancialRecords(financialRecords.map(r => r.id === selectedRecord.id ? updatedRecord : r));
        setSelectedRecord(updatedRecord); // Update the selected record in form as well
        toast({ title: `${t('record')} ${t(newStatus)}`, description: t('recordMarked', { status: t(newStatus) }) });
    } catch (error) {
        console.error("Validation error:", error);
        toast({ title: t('validationFailed'), description: t('validationFailedDesc'), variant: "destructive" });
    }
  };

  const handleExportAttachments = async () => {
    const zip = new JSZip();
    let filesAdded = 0;

    financialRecords.forEach(record => {
        if (record.adjuntos && record.adjuntos.length > 0) {
            const sanitize = (name: string) => (name || '').replace(/[^a-zA-Z0-9_.-]/g, '_').trim() || 'untitled';
            
            const objectivePath = sanitize(record.objetivo);
            const levelsPath = record.levels.map(sanitize).join('/');
            const rubroPath = sanitize(record.rubro);
            const datePath = sanitize(record.fechaRelacion);

            record.adjuntos.forEach(file => {
                const filePath = `${objectivePath}/${levelsPath}/${rubroPath}/${datePath}/${file.name}`;
                zip.file(filePath, file);
                filesAdded++;
            });
        }
    });

    if (filesAdded === 0) {
        toast({
            title: t('noFilesTitle'),
            description: t('noFilesDesc'),
        });
        return;
    }

    try {
        const content = await zip.generateAsync({ type: "blob" });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = `project_${params.id}_attachments.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        toast({
            title: t('exportSuccessTitle'),
            description: t('exportSuccessDesc'),
        });
    } catch (error) {
        console.error("Error generating zip file:", error);
        toast({
            title: t('exportFailTitle'),
            description: t('exportFailDesc'),
            variant: "destructive",
        });
    }
  };

  const handleMainPrint = () => {
    setActivePrint('main');
    setTimeout(() => {
        window.print();
        setActivePrint(null);
    }, 250);
  };
  
  const handleExportExcel = (fileType: 'xlsx' | 'xls') => {
    const recordsToExport = financialRecords.filter(r => 
        JSON.stringify(r).toLowerCase().includes(formData.busqueda.toLowerCase())
    );

    if (recordsToExport.length === 0) {
        toast({
            title: t('noDataToExport'),
            description: t('noDataToExportDesc'),
            variant: "destructive",
        });
        return;
    }

    const dataForSheet = recordsToExport.map(record => {
        const row: { [key: string]: any } = {
            [t('projectDirection')]: record.direccion,
            [t('projectName')]: record.proyecto,
            [objectiveHeading]: record.objetivo,
        };

        levelHeadings.forEach((heading, index) => {
            row[heading] = record.levels[index] || '';
        });

        row[t('budgetLine')] = record.rubro;
        row[t('value')] = record.valor;
        row[t('registrationDate')] = record.fechaRegistro;
        row[t('relationDate')] = record.fechaRelacion;
        row[t('payingAccount')] = record.cuentaPagadora;
        row[t('status')] = record.estado;
        row[t('associatedDisbursement')] = record.desembolso;
        row[t('allocationPercentage')] = record.porcentaje;
        row[t('comment')] = record.comentario;
        row['Validation Status'] = record.validationStatus;
        row['Signature'] = record.signature;
        row[t('attachment')] = record.adjuntos.map(f => f.name).join(', ') || 'N/A';
        return row;
    });

    const worksheet = XLSX.utils.json_to_sheet(dataForSheet);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Financial Records");

    // Auto-size columns for better readability
    const colWidths = Object.keys(dataForSheet[0]).map(key => {
        let max_width = key.length;
        for (const row of dataForSheet) {
            const cellValue = row[key];
            if (cellValue != null) {
                const len = String(cellValue).length;
                if (len > max_width) {
                    max_width = len;
                }
            }
        }
        return { wch: max_width + 2 };
    });
    worksheet["!cols"] = colWidths;

    XLSX.writeFile(workbook, `Financial_Report_${project?.name || 'Export'}.${fileType}`);

    toast({
        title: t('exportSuccessTitle'),
        description: t('exportToExcelSuccess', { fileType }),
    });
};

  const chartData = useMemo(() => {
    const programmedMap = new Map<string, number>();
    programacion.forEach(p => {
        const key = chartGroupBy === 'rubro' ? p.rubro : p.objetivo;
        if (!key) return;
        programmedMap.set(key, (programmedMap.get(key) || 0) + p.valor);
    });

    const executedMap = new Map<string, number>();
    financialRecords.forEach(r => {
        const key = chartGroupBy === 'rubro' ? r.rubro : r.objetivo;
        if (!key) return;
        executedMap.set(key, (executedMap.get(key) || 0) + r.valor);
    });

    const allKeys = [...new Set([...programmedMap.keys(), ...executedMap.keys()])];

    return allKeys.map(key => ({
        name: key,
        programmed: programmedMap.get(key) || 0,
        executed: executedMap.get(key) || 0,
    }));
  }, [programacion, financialRecords, chartGroupBy]);

  const objectiveChartData = useMemo(() => {
    const programmedMap = new Map<string, number>();
    programacion.forEach(p => {
        const key = p.objetivo;
        if (!key) return;
        programmedMap.set(key, (programmedMap.get(key) || 0) + p.valor);
    });

    const executedMap = new Map<string, number>();
    financialRecords.forEach(r => {
        const key = r.objetivo;
        if (!key) return;
        executedMap.set(key, (executedMap.get(key) || 0) + r.valor);
    });

    const allKeys = [...new Set([...programmedMap.keys(), ...executedMap.keys()])];

    return allKeys.map(key => ({
        name: key,
        programmed: programmedMap.get(key) || 0,
        executed: executedMap.get(key) || 0,
    }));
  }, [programacion, financialRecords]);

  const barWidth = 80;
  const chartWidth = React.useMemo(() => {
      const calculated = chartData.length * barWidth;
      return Math.max(calculated, 500); // Minimum width of 500px
  }, [chartData]);


  const hierarchicalData = useMemo(() => {
    const dataByObjective: Record<string, any> = {};

    programacion.forEach(p => {
        if (!dataByObjective[p.objetivo]) {
            dataByObjective[p.objetivo] = { budgeted: 0, executed: 0, levels: {} };
        }
        
        let currentLevel = dataByObjective[p.objetivo];
        p.levels.forEach((levelName, i) => {
            if (!currentLevel.levels[levelName]) {
                currentLevel.levels[levelName] = { budgeted: 0, executed: 0, levels: {}, isLast: i === p.levels.length - 1 };
            }
            currentLevel = currentLevel.levels[levelName];
        });

        if (!currentLevel.items) currentLevel.items = [];
        currentLevel.items.push({
            rubro: p.rubro,
            budgeted: p.valor,
            executed: 0
        });
    });

    financialRecords.forEach(r => {
        if (!dataByObjective[r.objetivo]) return; // Skip if no matching objective
        let currentLevel = dataByObjective[r.objetivo];
        let pathExists = true;
        r.levels.forEach(levelName => {
            if (pathExists && currentLevel.levels[levelName]) {
                currentLevel = currentLevel.levels[levelName];
            } else {
                pathExists = false;
            }
        });

        if (pathExists && currentLevel.items) {
            const item = currentLevel.items.find((i:any) => i.rubro === r.rubro);
            if (item) {
                item.executed += r.valor;
            }
        }
    });

    // Aggregate totals up the tree
    const aggregateTotals = (node: any) => {
        if (!node) return { budgeted: 0, executed: 0 };
        if (node.items) {
            node.budgeted = node.items.reduce((sum:number, i:any) => sum + i.budgeted, 0);
            node.executed = node.items.reduce((sum:number, i:any) => sum + i.executed, 0);
        }
        let childrenBudgeted = 0;
        let childrenExecuted = 0;
        Object.values(node.levels || {}).forEach((child: any) => {
            const childTotals = aggregateTotals(child);
            childrenBudgeted += childTotals.budgeted;
            childrenExecuted += childTotals.executed;
        });
        node.budgeted = (node.budgeted || 0) + childrenBudgeted;
        node.executed = (node.executed || 0) + childrenExecuted;
        return { budgeted: node.budgeted, executed: node.executed };
    }

    Object.values(dataByObjective).forEach(obj => aggregateTotals(obj));

    return dataByObjective;
  }, [programacion, financialRecords]);
  
  const allAccordionKeys = useMemo(() => {
    const keys: string[] = [];
    const collectKeys = (node: any, prefix: string) => {
      Object.keys(node).forEach(key => {
        const newPrefix = prefix ? `${prefix}-${key}` : key;
        keys.push(newPrefix);
        if (node[key].levels) {
          collectKeys(node[key].levels, newPrefix);
        }
      });
    }
    collectKeys(hierarchicalData, '');
    return keys;
  }, [hierarchicalData]);
  
  const handleOpenProjectionDialog = (row: ProgramacionRow) => {
      setEditingProgramacionRow(row);
      setIsProjectionDialogOpen(true);
  };
  
  const handleSaveProjection = (updatedRow: ProgramacionRow) => {
      setProgramacion(prev => prev.map(row => row.id === updatedRow.id ? updatedRow : row));
  };
  
    const getComplianceStatus = (row: ProgramacionRow): { color: string; tooltip: string } => {
        const today = new Date();
        const executedTotal = financialRecords
            .filter(r => r.objetivo === row.objetivo && r.levels.join('/') === row.levels.join('/') && r.rubro === row.rubro)
            .reduce((sum, r) => sum + r.valor, 0);

        let projectedToDate = 0;
        if (row.projections) {
            for (const dateStr in row.projections) {
                if (new Date(dateStr) <= today) {
                    projectedToDate += row.projections[dateStr];
                }
            }
        }

        if (projectedToDate === 0) {
            return { color: 'bg-gray-400', tooltip: t('noProjectionsYet') };
        }

        const compliance = (executedTotal / projectedToDate) * 100;
        
        const thresholds = row.trafficLightThresholds || {
            red: { upper: 80 },
            yellow: { lower: 80, upper: 100 },
            green: { lower: 100 }
        };

        if (compliance < Number(thresholds.red.upper)) {
            return { color: 'bg-red-500', tooltip: t('complianceRedTooltip', { value: compliance.toFixed(2) }) };
        }
        if (compliance >= Number(thresholds.yellow.lower) && compliance < Number(thresholds.yellow.upper)) {
            return { color: 'bg-yellow-500', tooltip: t('complianceYellowTooltip', { value: compliance.toFixed(2) }) };
        }
        if (compliance >= Number(thresholds.green.lower)) {
            return { color: 'bg-green-500', tooltip: t('complianceGreenTooltip', { value: compliance.toFixed(2) }) };
        }

        return { color: 'bg-gray-400', tooltip: t('complianceDefaultTooltip') };
    };

    const chronogramMonths = useMemo(() => {
        const allDates: Date[] = [];
        programacion.forEach(row => {
            if (row.projections) {
                allDates.push(...Object.keys(row.projections).map(d => new Date(d)));
            }
        });
        financialRecords.forEach(rec => {
            if(rec.fechaRelacion) allDates.push(new Date(rec.fechaRelacion));
        });

        if (allDates.length === 0) return [];
        
        const minDate = new Date(Math.min(...allDates.map(d => d.getTime())));
        const maxDate = new Date(Math.max(...allDates.map(d => d.getTime())));

        return eachMonthOfInterval({ start: startOfMonth(minDate), end: endOfMonth(maxDate) });

    }, [programacion, financialRecords]);

  const renderHierarchy = (node: any, level = 0) => {
    return Object.keys(node).sort().map(key => {
      const currentItem = node[key];
      const hasChildren = Object.keys(currentItem.levels || {}).length > 0;
      const id = key;
      const percentage = currentItem.budgeted > 0 ? (currentItem.executed / currentItem.budgeted) * 100 : 0;
      const formattedPercentage = percentage.toFixed(3);

      return (
        <AccordionItem value={id} key={id} className="border-none">
          <div className={`pl-${level * 4}`}>
            <AccordionTrigger className="py-2 hover:no-underline">
              <div className="flex items-center gap-2 w-full">
                <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200" />
                <span className="font-semibold flex-1 text-left truncate">{key}</span>
                <span className="font-mono text-sm text-muted-foreground w-24 text-right sm:w-28">${formatNumber(currentItem.budgeted)}</span>
                <span className="font-mono text-sm text-primary w-24 text-right sm:w-28">${formatNumber(currentItem.executed)}</span>
                <span className="font-mono text-sm text-accent w-24 text-right sm:w-28">{formattedPercentage}%</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-0">
              {hasChildren ? (
                <Accordion type="multiple" value={openAccordionItems} onValueChange={setOpenAccordionItems} className="ml-4 border-l">
                  {renderHierarchy(currentItem.levels, level + 1)}
                </Accordion>
              ) : (
                <div className={`pl-${(level + 1) * 4} ml-4 border-l`}>
                  {currentItem.items.map((item:any, index:number) => {
                    const itemPercentage = item.budgeted > 0 ? (item.executed / item.budgeted) * 100 : 0;
                    const formattedItemPercentage = itemPercentage.toFixed(3);
                    return (
                        <div key={index} className="flex items-center py-1 pl-4 text-sm w-full">
                          <span className="flex-1 truncate">{item.rubro}</span>
                          <span className="font-mono text-muted-foreground w-24 text-right sm:w-28">${formatNumber(item.budgeted)}</span>
                          <span className="font-mono text-primary w-24 text-right sm:w-28">${formatNumber(item.executed)}</span>
                          <span className="font-mono text-sm text-accent w-24 text-right sm:w-28">{formattedItemPercentage}%</span>
                        </div>
                    );
                  })}
                </div>
              )}
            </AccordionContent>
          </div>
        </AccordionItem>
      );
    });
  };

  const renderPrintHierarchy = (node: any, level = 0): React.ReactNode[] => {
    return Object.keys(node).sort().map(key => {
      const currentItem = node[key];
      const hasChildren = Object.keys(currentItem.levels || {}).length > 0;
      const id = `${key}-print-${level}`;
      const percentage = currentItem.budgeted > 0 ? (currentItem.executed / currentItem.budgeted) * 100 : 0;
      const formattedPercentage = percentage.toFixed(3);

      return (
        <div key={id} className={cn("py-1", level > 0 && "pl-4 border-l")}>
            <div className="flex items-center gap-2 w-full py-1">
                <span className="font-semibold flex-1 text-left truncate">{key}</span>
                <span className="font-mono text-sm text-muted-foreground w-24 text-right sm:w-28">${formatNumber(currentItem.budgeted)}</span>
                <span className="font-mono text-sm text-primary w-24 text-right sm:w-28">${formatNumber(currentItem.executed)}</span>
                <span className="font-mono text-sm text-accent w-24 text-right sm:w-28">{formattedPercentage}%</span>
            </div>
             {hasChildren ? (
                <div className="ml-4">
                  {renderPrintHierarchy(currentItem.levels, level + 1)}
                </div>
              ) : (
                <div className="ml-4">
                  {currentItem.items?.map((item:any, index:number) => {
                    const itemPercentage = item.budgeted > 0 ? (item.executed / item.budgeted) * 100 : 0;
                    const formattedItemPercentage = itemPercentage.toFixed(3);
                    return (
                        <div key={index} className="flex items-center py-1 pl-4 text-sm w-full">
                          <span className="flex-1 truncate">{item.rubro}</span>
                          <span className="font-mono text-muted-foreground w-24 text-right sm:w-28">${formatNumber(item.budgeted)}</span>
                          <span className="font-mono text-primary w-24 text-right sm:w-28">${formatNumber(item.executed)}</span>
                          <span className="font-mono text-sm text-accent w-24 text-right sm:w-28">{formattedItemPercentage}%</span>
                        </div>
                    );
                  })}
                </div>
              )}
        </div>
      );
    });
  };
  
  const printChartId = "print-chart";
  const printObjectiveChartId = "print-chart-objective";

  return (
    <>
    <div className={cn("main-content space-y-6", activePrint ? "hidden" : "")}>
       <div className="non-printable flex items-start justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight font-headline">{t('financialRegistrationForm')} for Project {project?.name}</h2>
          <p className="text-muted-foreground">{t('financialModuleDesc')}</p>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
                <Link href={`/dashboard/projects/${params.id}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('backToModules')}
                </Link>
            </Button>
        </div>
      </div>

      <Card className="non-printable">
        <CardHeader>
          <CardTitle>{t('newFinancialRecord')}</CardTitle>
          <CardDescription>{t('newFinancialRecordDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 mb-4 grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
            <Input name="direccion" placeholder={t('projectDirection')} value={project?.address || ''} disabled />
            <Input name="proyecto" placeholder={t('projectName')} value={project?.name || ''} disabled />
          </div>

          <div className="grid gap-4 mb-4 grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
            <SelectField
              label={objectiveHeading}
              name="objetivo"
              options={objectiveOptions}
              value={formData.objetivo}
              onValueChange={handleSelectChange}
            />
            {levelHeadings.map((heading, index) => (
              <SelectField
                key={index}
                label={heading}
                name={`level_${index}`}
                options={getLevelOptions(index)}
                value={formData.levels[index]}
                onValueChange={(name, value) => handleLevelSelectChange(index, value)}
                placeholder="Select"
              />
            ))}
            <SelectField
              label={t('budgetLine')}
              name="rubro"
              options={budgetLineOptions}
              value={formData.rubro}
              onValueChange={handleSelectChange}
            />
             <div className="space-y-2">
                <Label htmlFor="adjuntos">{t('attachment')}</Label>
                <Input id="adjuntos" name="adjuntos" type="file" onChange={handleFileChange} ref={fileInputRef} multiple />
            </div>
            <div className="space-y-2">
                <Label htmlFor="fechaRegistro">{t('registrationDate')}</Label>
                <Input id="fechaRegistro" name="fechaRegistro" type="date" onChange={handleChange} value={formData.fechaRegistro} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="fechaRelacion">{t('relationDate')}</Label>
                <Input id="fechaRelacion" name="fechaRelacion" type="date" onChange={handleChange} value={formData.fechaRelacion} />
            </div>
            <SelectField
              label={t('payingAccount')}
              name="cuentaPagadora"
              options={cuentasPagadoras.filter(o => o)}
              value={formData.cuentaPagadora}
              onValueChange={handleSelectChange}
            />
            <SelectField
              label={t('status')}
              name="estado"
              options={estados.filter(o => o)}
              value={formData.estado}
              onValueChange={handleSelectChange}
            />
            <div className="space-y-2">
                <Label htmlFor="valor">{t('value')}</Label>
                <Input id="valor" name="valor" placeholder={t('value')} type="number" onChange={handleChange} value={formData.valor} />
            </div>
            <div className="space-y-1">
                <SelectField
                label={t('associatedDisbursement')}
                name="desembolso"
                options={desembolsos.map(d => d.numero).filter(o => o)}
                value={formData.desembolso}
                onValueChange={handleSelectChange}
                />
                {selectedDisbursementInfo && (
                    <p className="text-xs text-muted-foreground px-1">
                        {t('remainingBalance')}: ${formatNumber(selectedDisbursementInfo.remaining)}
                    </p>
                )}
            </div>
          </div>
          
           {formData.adjuntos.length > 0 && (
            <div className="mb-4 space-y-2">
                <Label>{t('currentAttachments')}</Label>
                <div className="space-y-2 rounded-md border p-2">
                    {formData.adjuntos.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                            <div className="flex items-center gap-2 truncate">
                                <File className="h-4 w-4 shrink-0" />
                                <span className="text-sm truncate">{file.name}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDownloadAttachment(file)}>
                                    <Download className="h-4 w-4" />
                                </Button>
                                <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteAttachment(index)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
           )}

          <div className="mb-4 space-y-2">
            <Label htmlFor="porcentaje">{t('allocationPercentage')}</Label>
            <Input id="porcentaje" name="porcentaje" type="number" step="0.001" placeholder="e.g. 12.345" onChange={handleChange} value={formData.porcentaje} />
          </div>
          
          <div className="mb-6 space-y-2">
            <Label htmlFor="comentario">{t('comment')}</Label>
            <Textarea id="comentario" name="comentario" placeholder={t('comment')} onChange={handleChange} value={formData.comentario}></Textarea>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleSaveRecord}>
                <Save className="mr-2 h-4 w-4"/>
                {selectedRecord ? t('updateRecord') : t('saveRecord')}
            </Button>
            {selectedRecord && (
                <Button variant="outline" onClick={resetForm}>
                    <X className="mr-2 h-4 w-4" />
                    {t('cancelEdit')}
                </Button>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={!selectedRecord}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t('deleteRecord')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('areYouSure')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('permanentDeleteDesc')}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteRecord}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {t('yesDelete')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button variant="outline" disabled={!selectedRecord}>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      <span>{t('validation')}</span>
                      <ChevronDown className="ml-auto h-4 w-4" />
                  </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                  <DropdownMenuItem
                      onClick={() => handleValidationAction('validated')}
                      disabled={selectedRecord?.validationStatus === 'validated'}
                  >
                      <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                      <span>{t('validateRecord')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                      onClick={() => handleValidationAction('invalidated')}
                      disabled={selectedRecord?.validationStatus === 'invalidated'}
                  >
                      <XCircle className="mr-2 h-4 w-4 text-amber-600" />
                      <span>{t('invalidateRecord')}</span>
                  </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Dialog>
              <DialogTrigger asChild>
                  <Button variant="secondary"><Eye className="mr-2 h-4 w-4"/>{t('viewTables')}</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-6xl">
                  <DialogHeader>
                      <DialogTitle>{t('budgetRegistration')}</DialogTitle>
                  </DialogHeader>
                  <Tabs defaultValue="programacion" className="mt-4">
                      <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
                          <TabsTrigger value="programacion">{t('budgetRegistration')}</TabsTrigger>
                          <TabsTrigger value="desembolsos">{t('disbursements')}</TabsTrigger>
                          <TabsTrigger value="cuentas">{t('payingAccounts')}</TabsTrigger>
                          <TabsTrigger value="estados">{t('statuses')}</TabsTrigger>
                      </TabsList>
                      <TabsContent value="programacion">
                        <div className='flex justify-end gap-2 mb-2'>
                        </div>
                        <ScrollArea className="h-72">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                 <TableHead className="w-[40px]"></TableHead>
                                <TableHead>
                                  <Input
                                    defaultValue={objectiveHeading}
                                    onChange={(e) => setObjectiveHeading(e.target.value)}
                                    className="font-bold border-2 border-transparent focus:border-primary"
                                    placeholder={t('objectiveTitle')}
                                  />
                                </TableHead>
                                {levelHeadings.map((heading, index) => (
                                  <TableHead key={index}>
                                    <div className="flex items-center gap-2">
                                      <Input
                                        defaultValue={heading}
                                        onChange={(e) => handleLevelHeadingChange(index, e.target.value)}
                                        className="font-bold border-2 border-transparent focus:border-primary"
                                        placeholder={`${t('levelTitle')} ${index + 1}`}
                                      />
                                      <Button variant="ghost" size="icon" className="h-5 w-5 flex-shrink-0" onClick={() => removeLevel(index)}>
                                          <X className="h-3 w-3 text-destructive" />
                                      </Button>
                                    </div>
                                  </TableHead>
                                ))}
                                <TableHead>{t('budgetLine')}</TableHead>
                                <TableHead className="text-right">{t('value')}</TableHead>
                                 <TableHead className="w-[100px] text-center">{t('actions')}</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {programacion.map((p, rowIndex) => {
                                const status = getComplianceStatus(p);
                                return (
                                <TableRow key={rowIndex}>
                                   <TableCell>
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <div className={cn("h-3 w-3 rounded-full", status.color)}></div>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{status.tooltip}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                   </TableCell>
                                  <TableCell><Input value={p.objetivo} onChange={e => handleProgramacionChange(rowIndex, 'objetivo', e.target.value)} /></TableCell>
                                  {p.levels.map((levelValue, levelIndex) => (
                                      <TableCell key={levelIndex}>
                                          <Input value={levelValue} onChange={e => handleProgramacionLevelChange(rowIndex, levelIndex, e.target.value)} />
                                      </TableCell>
                                  ))}
                                  <TableCell><Input value={p.rubro} onChange={e => handleProgramacionChange(rowIndex, 'rubro', e.target.value)} /></TableCell>
                                  <TableCell className="text-right">
                                     <Input
                                          type="text"
                                          defaultValue={formatNumber(p.valor, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                          onBlur={(e) => {
                                              const cleanValue = parseFloat(e.target.value.replace(/[^0-9.-]+/g,""));
                                              handleProgramacionChange(rowIndex, 'valor', isNaN(cleanValue) ? 0 : cleanValue);
                                              e.target.value = formatNumber(isNaN(cleanValue) ? 0 : cleanValue, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                          }}
                                          onChange={(e) => {
                                              // Allow user to type freely
                                          }}
                                          className="text-right"
                                      />
                                  </TableCell>
                                  <TableCell className="flex gap-1 justify-center">
                                      <Button variant="ghost" size="icon" title={t('scheduleBudget')} onClick={() => handleOpenProjectionDialog(p)}>
                                          <CalendarClock className="h-4 w-4" />
                                      </Button>
                                      <Button variant="ghost" size="icon" onClick={() => removeProgramacionRow(rowIndex)}>
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                      </Button>
                                  </TableCell>
                                </TableRow>
                              )})}
                            </TableBody>
                          </Table>
                        </ScrollArea>
                        <div className="flex justify-end mt-4 gap-2">
                            <Button onClick={addLevel}><PlusCircle className="mr-2 h-4 w-4" />{t('addLevel')}</Button>
                            <Button onClick={addProgramacionRow}><PlusCircle className="mr-2 h-4 w-4" />{t('add_row')}</Button>
                        </div>
                      </TabsContent>
                      <TabsContent value="desembolsos">
                          <ScrollArea className="h-72">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>#</TableHead>
                                  <TableHead className="text-right">{t('value')}</TableHead>
                                  <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {desembolsos.map((d, i) => (
                                  <TableRow key={i}>
                                    <TableCell><Input value={d.numero} onChange={e => handleDesembolsoChange(i, 'numero', e.target.value)} /></TableCell>
                                    <TableCell className="text-right">
                                        <Input
                                            type="text"
                                            defaultValue={formatNumber(d.valor, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            onBlur={(e) => {
                                                const cleanValue = parseFloat(e.target.value.replace(/[^0-9.-]+/g,""));
                                                handleDesembolsoChange(i, 'valor', isNaN(cleanValue) ? 0 : cleanValue);
                                                e.target.value = formatNumber(isNaN(cleanValue) ? 0 : cleanValue, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                            }}
                                            onChange={(e) => {
                                              // Allow user to type freely
                                            }}
                                            className="text-right"
                                        />
                                    </TableCell>
                                     <TableCell>
                                      <Button variant="ghost" size="icon" onClick={() => removeDesembolsoRow(i)}>
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                      </Button>
                                  </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
                           <div className="flex justify-end mt-4">
                            <Button onClick={addDesembolsoRow}><PlusCircle className="mr-2 h-4 w-4" />{t('add_disbursement')}</Button>
                        </div>
                      </TabsContent>
                      <TabsContent value="cuentas">
                          <ScrollArea className="h-72">
                            <Table>
                                  <TableHeader>
                                      <TableRow>
                                          <TableHead>{t('payingAccount')}</TableHead>
                                          <TableHead className="w-[50px]"></TableHead>
                                      </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                      {cuentasPagadoras.map((cuenta, index) => (
                                          <TableRow key={index}>
                                              <TableCell><Input defaultValue={cuenta} onChange={(e) => handleCuentaPagadoraChange(index, e.target.value)} /></TableCell>
                                              <TableCell>
                                                  <Button variant="ghost" size="icon" onClick={() => removeCuentaPagadoraRow(index)}>
                                                      <Trash2 className="h-4 w-4 text-destructive" />
                                                  </Button>
                                              </TableCell>
                                          </TableRow>
                                      ))}
                                  </TableBody>
                              </Table>
                          </ScrollArea>
                            <div className="flex justify-end mt-4">
                                <Button onClick={addCuentaPagadoraRow}><PlusCircle className="mr-2 h-4 w-4" />{t('add_account')}</Button>
                            </div>
                      </TabsContent>
                      <TabsContent value="estados">
                           <ScrollArea className="h-72">
                             <Table>
                                  <TableHeader>
                                      <TableRow>
                                          <TableHead>{t('status')}</TableHead>
                                          <TableHead className="w-[50px]"></TableHead>
                                      </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                      {estados.map((estado, index) => (
                                          <TableRow key={index}>
                                              <TableCell><Input defaultValue={estado} onChange={(e) => handleEstadoChange(index, e.target.value)} /></TableCell>
                                              <TableCell>
                                                  <Button variant="ghost" size="icon" onClick={() => removeEstadoRow(index)}>
                                                      <Trash2 className="h-4 w-4 text-destructive" />
                                                  </Button>
                                              </TableCell>
                                          </TableRow>
                                      ))}
                                  </TableBody>
                              </Table>
                           </ScrollArea>
                            <div className="flex justify-end mt-4">
                                <Button onClick={addEstadoRow}><PlusCircle className="mr-2 h-4 w-4" />{t('add_status')}</Button>
                            </div>
                      </TabsContent>
                  </Tabs>
              </DialogContent>
            </Dialog>
            <Button onClick={handleExportAttachments} variant="outline">
              <Package className="mr-2 h-4 w-4" />
              {t('exportAttachments')}
            </Button>
            <Button variant="outline" onClick={handleMainPrint}>
              <Printer className="mr-2 h-4 w-4" />
              {t('printReport')}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <Card>
          <CardHeader className="non-printable">
              <CardTitle>{t('search')}</CardTitle>
              <CardDescription>{t('searchRecordsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
              <div className="flex flex-wrap items-center gap-2 mb-4 non-printable">
                <Input
                    name="busqueda"
                    defaultValue={formData.busqueda}
                    onChange={handleChange}
                    placeholder={t('searchPlaceholder')}
                />
                <Button variant="outline">{t('search')}</Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                            <FileSpreadsheet className="mr-2 h-4 w-4" />
                            {t('exportToExcel')}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleExportExcel('xlsx')}>{t('exportAsXLSX')}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleExportExcel('xls')}>{t('exportAsXLS')}</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div>
                <ScrollArea className="w-full rounded-md border h-60">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[100px] non-printable">{t('actions')}</TableHead>
                                <TableHead>{t('validation')}</TableHead>
                                <TableHead>{t('projectDirection')}</TableHead>
                                <TableHead>{objectiveHeading}</TableHead>
                                <TableHead>{t('levels')}</TableHead>
                                <TableHead>{t('budgetLine')}</TableHead>
                                <TableHead className="text-right">{t('value')}</TableHead>
                                <TableHead>{t('registrationDate')}</TableHead>
                                <TableHead>{t('relationDate')}</TableHead>
                                <TableHead>{t('payingAccount')}</TableHead>
                                <TableHead>{t('status')}</TableHead>
                                <TableHead>{t('associatedDisbursement')}</TableHead>
                                <TableHead>{t('allocationPercentage')}</TableHead>
                                <TableHead>{t('comment')}</TableHead>
                                <TableHead>{t('attachment')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {financialRecords.filter(r => JSON.stringify(r).toLowerCase().includes(formData.busqueda.toLowerCase())).map((record) => (
                                <TableRow key={record.id}>
                                    <TableCell className="non-printable">
                                        <Button variant="outline" size="sm" onClick={() => handleLoadRecordForEdit(record)}>
                                            <Edit className="mr-2 h-3 w-3" />
                                            {t('load')}
                                        </Button>
                                    </TableCell>
                                    <TableCell>
                                      {record.validationStatus === 'validated' && <CheckCircle className="h-5 w-5 text-green-600" title={`${t('validated')}: ${record.signature}`} />}
                                      {record.validationStatus === 'invalidated' && <XCircle className="h-5 w-5 text-destructive" title={`${t('invalidated')}: ${record.signature}`} />}
                                    </TableCell>
                                    <TableCell>{record.direccion}</TableCell>
                                    <TableCell>{record.objetivo}</TableCell>
                                    <TableCell className="min-w-[200px]">{record.levels.join(' / ')}</TableCell>
                                    <TableCell>{record.rubro}</TableCell>
                                    <TableCell className="text-right">${formatNumber(record.valor)}</TableCell>
                                    <TableCell>{record.fechaRegistro}</TableCell>
                                    <TableCell>{record.fechaRelacion}</TableCell>
                                    <TableCell>{record.cuentaPagadora}</TableCell>
                                    <TableCell>{record.estado}</TableCell>
                                    <TableCell>{record.desembolso}</TableCell>
                                    <TableCell>{record.porcentaje}%</TableCell>
                                    <TableCell className="max-w-[250px] truncate" title={record.comentario}>{record.comentario}</TableCell>
                                    <TableCell>{record.adjuntos.length > 0 ? t('numFiles', {count: record.adjuntos.length}) : 'N/A'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </div>
          </CardContent>
      </Card>

      <Dialog>
        <div className="flex justify-center non-printable">
            <DialogTrigger asChild>
                <Button variant="outline" className="bg-accent text-accent-foreground hover:bg-accent/90 hover:text-accent-foreground">
                    <BarChart2 className="mr-2 h-4 w-4"/>
                    {t('viewExecutionDashboard')}
                </Button>
            </DialogTrigger>
        </div>
        <DialogContent className="sm:max-w-7xl flex flex-col max-h-[90vh]">
            <DialogHeader>
                <DialogTitle>{t('executionDashboard')}</DialogTitle>
                <DialogDescription>{t('executionSummary')}</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="charts" className="flex-1 flex flex-col overflow-y-auto">
                 <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3">
                    <TabsTrigger value="charts">{t('charts')}</TabsTrigger>
                    <TabsTrigger value="hierarchical">{t('hierarchicalView')}</TabsTrigger>
                    <TabsTrigger value="chronogram">{t('chronogram')}</TabsTrigger>
                </TabsList>
                <TabsContent value="charts" className="flex-1 overflow-y-auto -mr-6 pr-6 mt-4">
                    <div className='flex items-center gap-2'>
                        <span className="text-sm font-medium">{t('groupBy')}:</span>
                        <Button variant={chartGroupBy === 'rubro' ? 'secondary' : 'ghost'} size="sm" onClick={() => setChartGroupBy('rubro')}>{t('budgetLine')}</Button>
                        <Button variant={chartGroupBy === 'objetivo' ? 'secondary' : 'ghost'} size="sm" onClick={() => setChartGroupBy('objetivo')}>{t('objective')}</Button>
                    </div>
                    <ScrollArea className="w-full h-[400px] border rounded-md mt-4">
                        <div style={{ width: chartWidth, height: '100%' }} className="pr-4">
                            <ChartContainer config={chartConfig} className="w-full h-full">
                                <BarChart data={chartData} margin={{ top: 20, right: 30, bottom: 50, left: 20 }}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis
                                        dataKey="name"
                                        tickLine={false}
                                        tickMargin={10}
                                        axisLine={false}
                                        stroke="hsl(var(--muted-foreground))"
                                        fontSize={12}
                                        interval={0}
                                        angle={-45}
                                        textAnchor="end"
                                    />
                                    <YAxis
                                        tickFormatter={(value) =>
                                        `$${(Number(value) / 1000000).toFixed(1)}M`
                                        }
                                        stroke="hsl(var(--muted-foreground))"
                                        fontSize={12}
                                    />
                                    <ChartTooltip
                                        cursor={false}
                                        content={<ChartTooltipContent indicator="dot" />}
                                    />
                                    <ChartLegend content={<ChartLegendContent />} />
                                    <Bar
                                        dataKey="programmed"
                                        fill="var(--color-programmed)"
                                        radius={4}
                                    />
                                    <Bar
                                        dataKey="executed"
                                        fill="var(--color-executed)"
                                        radius={4}
                                    />
                                </BarChart>
                            </ChartContainer>
                        </div>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </TabsContent>
                <TabsContent value="hierarchical" className="flex-1 overflow-y-auto -mr-6 pr-6 mt-4">
                     <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold">{t('hierarchicalView')}</h3>
                        <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setOpenAccordionItems(allAccordionKeys)}>{t('expandAll')}</Button>
                        <Button variant="outline" size="sm" onClick={() => setOpenAccordionItems([])}>{t('collapseAll')}</Button>
                        </div>
                    </div>
                    <ScrollArea className="border rounded-md p-2 h-[400px]">
                        <div className="flex justify-end pr-4 py-1">
                            <span className="font-semibold text-sm text-muted-foreground w-24 text-right sm:w-28">{t('budgeted')}</span>
                            <span className="font-semibold text-sm text-primary w-24 text-right sm:w-28">{t('executed')}</span>
                            <span className="font-semibold text-sm text-accent w-24 text-right sm:w-28">{t('executionPercentage')}</span>
                        </div>
                        <Accordion type="multiple" value={openAccordionItems} onValueChange={setOpenAccordionItems} className="w-full">
                        {renderHierarchy(hierarchicalData)}
                        </Accordion>
                    </ScrollArea>
                </TabsContent>
                <TabsContent value="chronogram" className="flex-1 overflow-y-auto mt-4 flex flex-col">
                     <div className="flex justify-end mb-2 non-printable">
                        <Button variant="outline" size="sm" onClick={handleMainPrint}>
                            <Printer className="mr-2 h-4 w-4" /> {t('print')}
                        </Button>
                     </div>
                     <ScrollArea className="w-full rounded-md border flex-1">
                        <Table>
                            <TableHeader className="sticky top-0 bg-background/95 z-10">
                                <TableRow>
                                    <TableHead className="min-w-[300px] sticky left-0 bg-background/95 z-10">{t('budgetLine')}</TableHead>
                                    {chronogramMonths.map(month => (
                                        <TableHead key={month.toString()} className="text-center min-w-[150px] capitalize">
                                            {format(month, 'MMMM yyyy', { locale: language === 'es' ? es : undefined })}
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                             <TableBody>
                                {programacion.map(row => {
                                    let cumulativeProjected = 0;
                                    let cumulativeExecuted = 0;
                                    
                                    return (
                                        <TableRow key={row.id}>
                                            <TableCell className="font-medium text-xs sticky left-0 bg-background/90 z-10 truncate max-w-[300px]" title={`${row.objetivo} / ${row.levels.join(' / ')} / ${row.rubro}`}>
                                                 {row.objetivo} / {row.levels.join(' / ')} / {row.rubro}
                                            </TableCell>
                                            {chronogramMonths.map(month => {
                                                const monthStart = startOfMonth(month);
                                                const monthEnd = endOfMonth(month);

                                                const projectedInMonth = Object.entries(row.projections || {})
                                                    .filter(([dateStr]) => isWithinInterval(new Date(dateStr), { start: monthStart, end: monthEnd }))
                                                    .reduce((sum, [, value]) => sum + Number(value), 0);
                                                
                                                const executedInMonth = financialRecords
                                                    .filter(rec => 
                                                        rec.objetivo === row.objetivo &&
                                                        rec.rubro === row.rubro &&
                                                        rec.levels.join('/') === row.levels.join('/') &&
                                                        isWithinInterval(new Date(rec.fechaRelacion), { start: monthStart, end: monthEnd })
                                                    )
                                                    .reduce((sum, rec) => sum + rec.valor, 0);

                                                cumulativeProjected += projectedInMonth;
                                                cumulativeExecuted += executedInMonth;

                                                const compliance = cumulativeProjected > 0 ? (cumulativeExecuted / cumulativeProjected) * 100 : 0;
                                                
                                                return (
                                                    <TableCell key={`${row.id}-${month.toString()}`} className="text-center text-xs p-2">
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex justify-between">
                                                                <span>{t('projectedShort')}:</span>
                                                                <span>${formatNumber(projectedInMonth)}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span>{t('executedShort')}:</span>
                                                                <span>${formatNumber(executedInMonth)}</span>
                                                            </div>
                                                            <div className="flex justify-between items-center font-semibold">
                                                                <span>%</span>
                                                                <span>{compliance.toFixed(1)}%</span>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                )
                                            })}
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                         <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </TabsContent>
            </Tabs>
        </DialogContent>
      </Dialog>
    </div>
    
    <div id="main-printable-area" className={cn("hidden", activePrint === 'main' ? "print-block" : "")}>
        {/* Page 1: Chart by Budget Line */}
        <div className="break-inside-avoid">
            <div className="text-center mb-4">
                <h1 className="text-2xl font-bold">{t('financialReport')} - {t('project')}: {project?.name}</h1>
                <h2 className="text-lg font-semibold">{t('executionBy', { context: t('budgetLine') })}</h2>
            </div>
            {isClient && <div className="flex justify-center w-full border rounded-md p-4">
                <ChartContext.Provider value={{ config: chartConfig }}>
                  <div data-chart={printChartId}>
                    <ChartStyle id={printChartId} config={chartConfig} />
                    <BarChart
                        width={750}
                        height={400}
                        data={chartData}
                        margin={{ top: 20, right: 30, bottom: 80, left: 20 }}
                    >
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="name"
                            tickLine={false}
                            tickMargin={10}
                            axisLine={false}
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={10}
                            interval={0}
                            angle={-45}
                            textAnchor="end"
                            height={100}
                        />
                        <YAxis
                            tickFormatter={(value) => `$${(Number(value) / 1000000).toFixed(1)}M`}
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={10}
                        />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar dataKey="programmed" fill="var(--color-programmed)" radius={4} />
                        <Bar dataKey="executed" fill="var(--color-executed)" radius={4} />
                    </BarChart>
                  </div>
                </ChartContext.Provider>
            </div>}
        </div>

        {/* Page 2: Chart by Objective */}
        <div className="break-before-page break-inside-avoid">
            <div className="text-center mb-4 pt-8">
                <h2 className="text-lg font-semibold">{t('executionBy', { context: t('objective') })}</h2>
            </div>
            {isClient && <div className="flex justify-center w-full border rounded-md p-4">
                <ChartContext.Provider value={{ config: chartConfig }}>
                <div data-chart={printObjectiveChartId}>
                    <ChartStyle id={printObjectiveChartId} config={chartConfig} />
                    <BarChart
                        width={750}
                        height={400}
                        data={objectiveChartData}
                        margin={{ top: 20, right: 30, bottom: 80, left: 20 }}
                    >
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="name"
                            tickLine={false}
                            tickMargin={10}
                            axisLine={false}
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={10}
                            interval={0}
                            angle={-45}
                            textAnchor="end"
                            height={100}
                        />
                        <YAxis
                            tickFormatter={(value) => `$${(Number(value) / 1000000).toFixed(1)}M`}
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={10}
                        />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar dataKey="programmed" fill="var(--color-programmed)" radius={4} />
                        <Bar dataKey="executed" fill="var(--color-executed)" radius={4} />
                    </BarChart>
                </div>
                </ChartContext.Provider>
            </div>}
        </div>

        {/* Page 3: Hierarchical List */}
        <div className="break-before-page break-inside-avoid">
             <div className="text-center mb-4 pt-8">
                <h2 className="text-lg font-semibold">{t('hierarchicalView')}</h2>
            </div>
            <div className="border rounded-md p-2">
                <div className="flex justify-end pr-4 py-1 font-semibold text-sm">
                    <span className="text-muted-foreground w-24 text-right sm:w-28">{t('budgeted')}</span>
                    <span className="text-primary w-24 text-right sm:w-28">{t('executed')}</span>
                    <span className="text-accent w-24 text-right sm:w-28">{t('executionPercentage')}</span>
                </div>
                <div className="w-full">
                    {renderPrintHierarchy(hierarchicalData)}
                </div>
            </div>
        </div>

        {/* Page 4: Database Table */}
        <div className="break-before-page break-inside-avoid">
             <div className="text-center mb-4 pt-8">
                <h2 className="text-lg font-semibold">{t('financialRecords')}</h2>
            </div>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('validation')}</TableHead>
                        <TableHead>{t('projectDirection')}</TableHead>
                        <TableHead>{objectiveHeading}</TableHead>
                        <TableHead>{t('levels')}</TableHead>
                        <TableHead>{t('budgetLine')}</TableHead>
                        <TableHead className="text-right">{t('value')}</TableHead>
                        <TableHead>{t('registrationDate')}</TableHead>
                        <TableHead>{t('relationDate')}</TableHead>
                        <TableHead>{t('payingAccount')}</TableHead>
                        <TableHead>{t('status')}</TableHead>
                        <TableHead>{t('associatedDisbursement')}</TableHead>
                        <TableHead>{t('allocationPercentage')}</TableHead>
                        <TableHead>{t('comment')}</TableHead>
                        <TableHead>{t('attachment')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {financialRecords.filter(r => JSON.stringify(r).toLowerCase().includes(formData.busqueda.toLowerCase())).map((record) => (
                        <TableRow key={record.id}>
                            <TableCell>
                              {record.validationStatus === 'validated' && '✔️'}
                              {record.validationStatus === 'invalidated' && '✖️'}
                            </TableCell>
                            <TableCell>{record.direccion}</TableCell>
                            <TableCell>{record.objetivo}</TableCell>
                            <TableCell>{record.levels.join(' / ')}</TableCell>
                            <TableCell>{record.rubro}</TableCell>
                            <TableCell className="text-right">${formatNumber(record.valor)}</TableCell>
                            <TableCell>{record.fechaRegistro}</TableCell>
                            <TableCell>{record.fechaRelacion}</TableCell>
                            <TableCell>{record.cuentaPagadora}</TableCell>
                            <TableCell>{record.estado}</TableCell>
                            <TableCell>{record.desembolso}</TableCell>
                            <TableCell>{record.porcentaje}%</TableCell>
                            <TableCell>{record.comentario}</TableCell>
                            <TableCell>{record.adjuntos.map(f=>f.name).join(', ') || 'N/A'}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
        
        {/* Page 5: Chronogram */}
        <div className="break-before-page break-inside-avoid">
            <div className="pt-8">
                <PrintableChronogram
                    programacionData={programacion}
                    financialRecordsData={financialRecords}
                    formatNumber={formatNumber}
                    language={language}
                    t={t}
                />
            </div>
        </div>
    </div>
    
    {editingProgramacionRow && (
        <ProjectionScheduleDialog
            isOpen={isProjectionDialogOpen}
            onOpenChange={setIsProjectionDialogOpen}
            programacionRow={editingProgramacionRow}
            onSave={handleSaveProjection}
            formatNumber={formatNumber}
        />
    )}
    </>
  );
}
