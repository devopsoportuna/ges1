
'use client';

import type {
  CriticalPathPair,
  OperationalActivity,
  Project,
  TrafficLightThresholds,
} from '@/lib/types';
import {
  areIntervalsOverlapping,
  eachDayOfInterval,
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isEqual,
  parse,
  startOfMonth,
  startOfWeek,
  differenceInCalendarDays,
  addDays,
  isToday,
} from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ClipboardList,
  FileDown,
  GitCommitHorizontal,
  Lock,
  LockOpen,
  Maximize2,
  Minimize2,
  MoreVertical,
  Package,
  Paperclip,
  PlusCircle,
  Save,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";


import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from '@/contexts/language-context';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getProjects, updateProject } from '@/lib/mock-project-db';
import { getTrafficLightThresholds as getGlobalTrafficLightThresholds } from '@/lib/mock-settings-db';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const initialActivities: OperationalActivity[] = [
  {
    id: 'act-1',
    objective: 'Objective 1',
    levels: ['Training', 'Module 1', 'Session A'],
    unit: 'Sessions',
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 4),
    endDate: new Date(new Date().getFullYear(), new Date().getMonth(), 13),
  },
  {
    id: 'act-2',
    objective: 'Objective 1',
    levels: ['Training', 'Module 2'],
    unit: 'Modules',
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 10),
    endDate: new Date(new Date().getFullYear(), new Date().getMonth(), 14),
  },
];

type OperationalValidation = {
  status: 'validated' | 'invalidated';
  signature: string;
  userId: string;
  timestamp: string;
};

const getRecordDigest = async (record: object) => {
  const recordString = JSON.stringify(record);
  const encoder = new TextEncoder();
  const data = encoder.encode(recordString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const signDigest = async (digest: string) => {
  // In a real app, this key would be securely managed per user.
  const secret = 'operational-user-secret-key-for-demo';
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


const ActivityModal = ({
  isOpen,
  onClose,
  onSubmit,
  activityToEdit,
  objectives,
  totalProgrammedValues,
  onDeleteObjectiveRequest,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    activity: Omit<OperationalActivity, 'id'> & { programmed?: number }
  ) => void;
  activityToEdit?: OperationalActivity | null;
  objectives: string[];
  totalProgrammedValues: Record<string, number>;
  onDeleteObjectiveRequest: (objective: string) => void;
}) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [objective, setObjective] = useState('');
  const [isNewObjective, setIsNewObjective] = useState(false);
  const [levels, setLevels] = useState<string[]>(['']);
  const [unit, setUnit] = useState('');
  const [programmed, setProgrammed] = useState(0);
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  
  const [useCustomThresholds, setUseCustomThresholds] = useState(false);
  const [customThresholds, setCustomThresholds] = useState<TrafficLightThresholds>(getGlobalTrafficLightThresholds());


  useEffect(() => {
    if (isOpen) {
      if (activityToEdit) {
        setObjective(activityToEdit.objective);
        setLevels(
          activityToEdit.levels.length > 0 ? [...activityToEdit.levels] : ['']
        );
        setUnit(activityToEdit.unit || '');
        setProgrammed(totalProgrammedValues[activityToEdit.id] || 0);
        setStartDate(activityToEdit.startDate);
        setEndDate(activityToEdit.endDate);
        setIsNewObjective(false);
        setUseCustomThresholds(!!activityToEdit.trafficLightThresholds);
        setCustomThresholds(activityToEdit.trafficLightThresholds || getGlobalTrafficLightThresholds());
      } else {
        // Reset form for new activity
        setObjective('');
        setLevels(['']); // Start with one empty level
        setUnit('');
        setProgrammed(0);
        setStartDate(undefined);
        setEndDate(undefined);
        setIsNewObjective(false);
        setUseCustomThresholds(false);
        setCustomThresholds(getGlobalTrafficLightThresholds());
      }
    }
  }, [activityToEdit, isOpen, totalProgrammedValues]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLevels = levels.map((l) => l.trim()).filter((l) => l);

    if (
      !objective ||
      finalLevels.length === 0 ||
      !unit ||
      !startDate ||
      !endDate
    ) {
      toast({
        variant: 'destructive',
        title: t('missingFields'),
        description: t('activityFieldsRequired'),
      });
      return;
    }
    if (isAfter(startDate, endDate)) {
      toast({
        variant: 'destructive',
        title: t('invalidDates'),
        description: t('invalidDatesDesc'),
      });
      return;
    }

    onSubmit({
      objective,
      levels: finalLevels,
      unit,
      programmed,
      startDate,
      endDate,
      trafficLightThresholds: useCustomThresholds ? customThresholds : undefined,
    });
    onClose();
  };

  const handleLevelChange = (index: number, value: string) => {
    const newLevels = [...levels];
    newLevels[index] = value;
    setLevels(newLevels);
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

  const addLevel = () => setLevels([...levels, '']);
  const removeLevel = (index: number) =>
    setLevels(levels.filter((_, i) => i !== index));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg p-0">
        <div className="flex flex-col max-h-[80vh]">
          <DialogHeader className="p-6 border-b shrink-0">
            <DialogTitle>
              {activityToEdit ? t('editActivity') : t('addActivity')}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            <form
              id="activity-form"
              onSubmit={handleSubmit}
              className="space-y-4 p-6"
            >
              <div className="space-y-2">
                <Label>{t('objective')}</Label>
                <div className="flex items-center gap-2">
                  {isNewObjective ? (
                    <Input
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      placeholder={t('newObjectivePlaceholder')}
                      required
                      className="flex-1"
                    />
                  ) : (
                    <Select
                      value={objective}
                      onValueChange={setObjective}
                      required
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder={t('selectObjective')} />
                      </SelectTrigger>
                      <SelectContent>
                        {objectives.map((o) => (
                          <SelectItem key={o} value={o}>
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (objective && !isNewObjective) {
                        onDeleteObjectiveRequest(objective);
                      }
                    }}
                    disabled={!objective || isNewObjective}
                    title={t('deleteObjective')}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setIsNewObjective(!isNewObjective)}
                  className="h-auto p-0"
                >
                  {isNewObjective
                    ? t('selectExistingObjective')
                    : t('addNewObjective')}
                </Button>
              </div>

              <div className="space-y-2">
                <Label>{t('levels')}</Label>
                <div className="space-y-2 rounded-md border p-2">
                  {levels.map((level, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        placeholder={`${t('level')} ${index + 1}`}
                        value={level}
                        onChange={(e) => handleLevelChange(index, e.target.value)}
                        required
                      />
                      {levels.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() => removeLevel(index)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addLevel}
                    className="mt-2"
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    {t('addLevel')}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">{t('unitOfMeasurement')}</Label>
                <Input
                  id="unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="programmed">{t('totalProgrammed')}</Label>
                <Input
                  id="programmed"
                  type="number"
                  value={programmed}
                  onChange={(e) =>
                    setProgrammed(parseInt(e.target.value, 10) || 0)
                  }
                  required
                  min="0"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('startDate')}</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={'outline'}
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !startDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate ? (
                          format(startDate, 'PPP')
                        ) : (
                          <span>{t('pickADate')}</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={setStartDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>{t('endDate')}</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={'outline'}
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !endDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {endDate ? format(endDate, 'PPP') : <span>{t('pickADate')}</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={setEndDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="thresholds">
                      <div className="flex items-center justify-between py-4 font-medium">
                          <AccordionTrigger className="flex-1 py-0 hover:no-underline">
                              {t('trafficLightSettings')}
                          </AccordionTrigger>
                          <Switch id="custom-threshold-switch" checked={useCustomThresholds} onCheckedChange={setUseCustomThresholds} />
                      </div>
                      <AccordionContent>
                          <div className="p-4 border rounded-md space-y-4">
                              <p className="text-sm text-muted-foreground">{t('trafficLightSettingsDesc')}</p>
                              <div>
                                  <h4 className="font-semibold text-sm mb-1">{t('redThreshold')} (0% - X%)</h4>
                                  <div className="grid grid-cols-2 gap-4 items-center">
                                      <div className="space-y-1">
                                          <Label htmlFor="red.upper" className="text-xs">{t('upperLimit')}</Label>
                                          <Input
                                              id="red.upper"
                                              name="red.upper"
                                              type="number"
                                              value={customThresholds.red.upper}
                                              onChange={handleThresholdChange}
                                              placeholder="80"
                                              required
                                              disabled={!useCustomThresholds}
                                          />
                                      </div>
                                      <span className="h-4 w-4 rounded-full bg-red-500" />
                                  </div>
                              </div>
                              <div>
                                  <h4 className="font-semibold text-sm mb-1">{t('yellowThreshold')} (X% - Y%)</h4>
                                  <div className="grid grid-cols-3 gap-4 items-center">
                                      <div className="space-y-1">
                                          <Label htmlFor="yellow.lower" className="text-xs">{t('lowerLimit')}</Label>
                                          <Input
                                              id="yellow.lower"
                                              name="yellow.lower"
                                              type="number"
                                              value={customThresholds.yellow.lower}
                                              onChange={handleThresholdChange}
                                              placeholder="80"
                                              required
                                              disabled={!useCustomThresholds}
                                          />
                                      </div>
                                      <div className="space-y-1">
                                          <Label htmlFor="yellow.upper" className="text-xs">{t('upperLimit')}</Label>
                                          <Input
                                              id="yellow.upper"
                                              name="yellow.upper"
                                              type="number"
                                              value={customThresholds.yellow.upper}
                                              onChange={handleThresholdChange}
                                              placeholder="95"
                                              required
                                              disabled={!useCustomThresholds}
                                          />
                                      </div>
                                      <span className="h-4 w-4 rounded-full bg-yellow-500" />
                                  </div>
                              </div>
                              <div>
                                  <h4 className="font-semibold text-sm mb-1">{t('greenThreshold')} (> Y%)</h4>
                                  <div className="grid grid-cols-2 gap-4 items-center">
                                      <div className="space-y-1">
                                          <Label htmlFor="green.lower" className="text-xs">{t('lowerLimit')}</Label>
                                          <Input
                                              id="green.lower"
                                              name="green.lower"
                                              type="number"
                                              value={customThresholds.green.lower}
                                              onChange={handleThresholdChange}
                                              placeholder="95"
                                              required
                                              disabled={!useCustomThresholds}
                                          />
                                      </div>
                                      <span className="h-4 w-4 rounded-full bg-green-500" />
                                  </div>
                              </div>
                          </div>
                      </AccordionContent>
                  </AccordionItem>
              </Accordion>

            </form>
          </div>
          <DialogFooter className="p-6 border-t shrink-0">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('cancel')}
            </Button>
            <Button type="submit" form="activity-form">
              {t('save')}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const CriticalPathModal = ({
  isOpen,
  onClose,
  activities,
  criticalPath,
  setCriticalPath,
}: {
  isOpen: boolean;
  onClose: () => void;
  activities: OperationalActivity[];
  criticalPath: CriticalPathPair[];
  setCriticalPath: React.Dispatch<React.SetStateAction<CriticalPathPair[]>>;
}) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');

  const getActivityName = (id: string) => {
    const act = activities.find((a) => a.id === id);
    if (!act) return 'Unknown';
    return `${act.objective} / ${act.levels.join(' / ')}`;
  };

  const handleAddPair = () => {
    if (!fromId || !toId)
      return toast({
        variant: 'destructive',
        title: t('selectionMissing'),
        description: t('selectBothActivities'),
      });
    if (fromId === toId)
      return toast({
        variant: 'destructive',
        title: t('invalidSelection'),
        description: t('cannotLinkToSelf'),
      });
    if (criticalPath.some((p) => p.fromId === fromId && p.toId === toId))
      return toast({
        variant: 'destructive',
        title: t('duplicateDependency'),
        description: t('dependencyExists'),
      });

    const fromActivity = activities.find((a) => a.id === fromId);
    const toActivity = activities.find((a) => a.id === toId);
    if (
      fromActivity &&
      toActivity &&
      isAfter(fromActivity.endDate, toActivity.startDate)
    ) {
      return toast({
        variant: 'destructive',
        title: t('dependencyError'),
        description: t('dependencyErrorDesc'),
      });
    }

    setCriticalPath((prev) => [...prev, { fromId, toId }]);
    setFromId('');
    setToId('');
  };

  const handleRemovePair = (index: number) => {
    setCriticalPath((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg p-0">
        <div className="flex flex-col max-h-[80vh]">
          <DialogHeader className="p-6 border-b shrink-0">
            <DialogTitle>{t('configureCriticalPath')}</DialogTitle>
            <DialogDescription>
              {t('configureCriticalPathDesc')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t('fromFinishes')}</Label>
                <Select value={fromId} onValueChange={setFromId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('selectFinishingActivity')} />
                  </SelectTrigger>
                  <SelectContent>
                    {activities.map((act) => (
                      <SelectItem key={act.id} value={act.id}>
                        {getActivityName(act.id)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('toStarts')}</Label>
                <Select value={toId} onValueChange={setToId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('selectStartingActivity')} />
                  </SelectTrigger>
                  <SelectContent>
                    {activities.map((act) => (
                      <SelectItem key={act.id} value={act.id}>
                        {getActivityName(act.id)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAddPair}>{t('addDependency')}</Button>
            </div>
            <div className="mt-4 space-y-2">
              <h4 className="font-semibold">{t('existingDependencies')}:</h4>
              <div className="rounded-md border p-2">
                {criticalPath.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t('noDependenciesDefined')}
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {criticalPath.map((pair, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between text-sm"
                      >
                        <span>
                          {getActivityName(pair.fromId)} ➔{' '}
                          {getActivityName(pair.toId)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleRemovePair(index)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="p-6 border-t shrink-0">
            <Button variant="ghost" onClick={onClose}>
              {t('close')}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function OperationalModulePage() {
  const params = useParams<{ id: string }>();
  const { t, language } = useTranslation();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const project = useMemo(() => projects.find((p) => p.id === params.id), [projects, params.id]);

  const [printDate, setPrintDate] = useState<string | null>(null);

  useEffect(() => {
    setPrintDate(format(new Date(), 'PPP'));
    const loadProjects = () => setProjects(getProjects());
    loadProjects();
    window.addEventListener('storage', loadProjects);
    window.addEventListener('focus', loadProjects);
    return () => {
        window.removeEventListener('storage', loadProjects);
        window.removeEventListener('focus', loadProjects);
    };
  }, []);

  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [activities, setActivities] = useState<OperationalActivity[]>(initialActivities);
  const [globalTrafficLightThresholds, setGlobalTrafficLightThresholds] = useState<TrafficLightThresholds | null>(null);
  
  const [totalProgrammedValues, setTotalProgrammedValues] = useState<Record<string, number>>({
    'act-1': 100,
    'act-2': 50,
  });
  const [dailyPlannedValues, setDailyPlannedValues] = useState<Record<string, number>>({});
  const [reportedValues, setReportedValues] = useState<Record<string, number>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, boolean>>({});

  const [validations, setValidations] = useState<Record<string, OperationalValidation>>({});
  const [attachments, setAttachments] = useState<Record<string, File>>({});
  
  const scheduleViewType = project?.scheduleViewType || 'daily';

  const [isProjectionLocked, setIsProjectionLocked] = useState(true);

  useEffect(() => {
    const savedState = localStorage.getItem('projectionLocked');
    if (savedState !== null) {
      setIsProjectionLocked(JSON.parse(savedState));
    }
    // Load thresholds on mount
    setGlobalTrafficLightThresholds(getGlobalTrafficLightThresholds());
  }, []);

  useEffect(() => {
    localStorage.setItem('projectionLocked', JSON.stringify(isProjectionLocked));
  }, [isProjectionLocked]);

  const [criticalPath, setCriticalPath] = useState<CriticalPathPair[]>([
    { fromId: 'act-1', toId: 'act-2' },
  ]);
  const [showCriticalPath, setShowCriticalPath] = useState(true);

  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [activityToEdit, setActivityToEdit] = useState<OperationalActivity | null>(null);
  const [isCriticalPathModalOpen, setIsCriticalPathModalOpen] = useState(false);
  const scheduleTableRef = useRef<HTMLDivElement>(null);

  const [objectiveToDelete, setObjectiveToDelete] = useState<string | null>(null);
  const [isDeleteObjectiveDialogOpen, setIsDeleteObjectiveDialogOpen] = useState(false);
    
  const dateLocale = language === 'es' ? es : enUS;

  useEffect(() => {
    const newValidationErrors: Record<string, boolean> = {};
    activities.forEach(act => {
      const totalProgrammed = totalProgrammedValues[act.id] || 0;
      const totalPlanned = Object.keys(dailyPlannedValues)
        .filter(key => key.startsWith(act.id))
        .reduce((sum, key) => sum + (dailyPlannedValues[key] || 0), 0);
      
      newValidationErrors[act.id] = totalPlanned > totalProgrammed;
    });
    setValidationErrors(newValidationErrors);
  }, [dailyPlannedValues, totalProgrammedValues, activities]);

  const { scheduleDaysByMonth, allScheduleDays } = useMemo(() => {
    if (activities.length === 0) {
      const start = startOfMonth(new Date());
      const end = endOfMonth(new Date());
      const days = eachDayOfInterval({ start, end });
      const monthKey = format(start, 'yyyy-MM');
      return {
        scheduleDaysByMonth: { [monthKey]: days },
        allScheduleDays: days,
      };
    }

    let minDate = activities[0].startDate;
    let maxDate = activities[0].endDate;

    activities.forEach((act) => {
      if (isBefore(act.startDate, minDate)) minDate = act.startDate;
      if (isAfter(act.endDate, maxDate)) maxDate = act.endDate;
    });

    const start = startOfMonth(minDate);
    const end = endOfMonth(maxDate);
    const allDays = eachDayOfInterval({ start, end });

    const groupedDays = allDays.reduce<Record<string, Date[]>>((acc, day) => {
      const monthKey = format(day, 'yyyy-MM');
      if (!acc[monthKey]) {
        acc[monthKey] = [];
      }
      acc[monthKey].push(day);
      return acc;
    }, {});

    return {
      scheduleDaysByMonth: groupedDays,
      allScheduleDays: allDays,
    };
  }, [activities]);

  const scheduleWeeks = useMemo(() => {
      if (activities.length === 0) return [];
      let minDate = activities[0].startDate;
      let maxDate = activities[0].endDate;
      activities.forEach((act) => {
          if (isBefore(act.startDate, minDate)) minDate = act.startDate;
          if (isAfter(act.endDate, maxDate)) maxDate = act.endDate;
      });
      return eachWeekOfInterval({ start: minDate, end: maxDate }, { locale: dateLocale, weekStartsOn: 1 });
  }, [activities, dateLocale]);

  const scheduleMonths = useMemo(() => {
      if (!allScheduleDays.length) return [];
      const monthSet = new Set<string>();
      allScheduleDays.forEach(day => monthSet.add(format(day, 'yyyy-MM')));
      return Array.from(monthSet).map(monthStr => parse(monthStr, 'yyyy-MM', new Date()));
  }, [allScheduleDays]);


  const objectives = useMemo(
    () => [...new Set(activities.map((a) => a.objective))],
    [activities]
  );

  const summaryData = useMemo(() => {
    const summary: Record<
      string,
      {
        totalPlanned: number;
        totalReported: number;
        activities: Record<string, { planned: number; reported: number }>;
      }
    > = {};

    activities.forEach((act) => {
      const { objective } = act;
      if (!summary[objective]) {
        summary[objective] = {
          totalPlanned: 0,
          totalReported: 0,
          activities: {},
        };
      }

      const activityKey = act.levels.join(' / ');

      const planned = totalProgrammedValues[act.id] || 0;

      let reported = 0;
      allScheduleDays.forEach((day) => {
        const dayKey = `${act.id}-${format(day, 'yyyy-MM-dd')}`;
        reported += reportedValues[dayKey] || 0;
      });

      summary[objective].totalPlanned += planned;
      summary[objective].totalReported += reported;

      if (!summary[objective].activities[activityKey]) {
        summary[objective].activities[activityKey] = {
          planned: 0,
          reported: 0,
        };
      }
      summary[objective].activities[activityKey].planned += planned;
      summary[objective].activities[activityKey].reported += reported;
    });

    return Object.entries(summary).map(([objective, data]) => ({
      objective,
      ...data,
      completion:
        data.totalPlanned > 0
          ? (data.totalReported / data.totalPlanned) * 100
          : 0,
      activityDetails: Object.entries(data.activities).map(([name, ad]) => ({
        name,
        ...ad,
        completion: ad.planned > 0 ? (ad.reported / ad.planned) * 100 : 0,
      })),
    }));
  }, [activities, totalProgrammedValues, reportedValues, allScheduleDays]);
  
  const printChartData = useMemo(() => {
    return summaryData.map(item => ({
        name: item.objective,
        planned: item.totalPlanned,
        reported: item.totalReported,
    }))
  }, [summaryData]);

  const handleSave = () => {
    // Mock saving to Firebase
    console.log({
      activities,
      totalProgrammedValues,
      dailyPlannedValues,
      reportedValues,
      validations,
      attachments,
      criticalPath,
    });
    toast({
      title: t('dataSaved'),
      description: t('dataSavedDesc'),
    });
  };

  const handleExport = () => {
    window.print();
  };

  const handleExportAttachments = async () => {
    const zip = new JSZip();
    let filesAdded = 0;

    const sanitize = (name: string) => (name || '').replace(/[^a-zA-Z0-9_.-]/g, '_').trim() || 'untitled';

    for (const dayKey in attachments) {
      if (attachments.hasOwnProperty(dayKey)) {
        const file = attachments[dayKey];
        const activityId = dayKey.slice(0, -11);
        const dateString = dayKey.slice(-10);

        const activity = activities.find(a => a.id === activityId);

        if (activity && file) {
          const objectivePath = sanitize(activity.objective);
          const levelsPath = activity.levels.map(sanitize).join('/');
          
          const filePath = `${objectivePath}/${levelsPath}/${dateString}/${file.name}`;
          zip.file(filePath, file);
          filesAdded++;
        }
      }
    }

    if (filesAdded === 0) {
      toast({
        title: t('noFilesToExportOperational'),
        description: t('noFilesToExportOperationalDesc'),
      });
      return;
    }

    try {
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `project_${params.id}_operational_attachments.zip`;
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

  const propagateDateChanges = (
      activitiesList: OperationalActivity[],
      startActivityId: string
  ): { finalActivities: OperationalActivity[], affectedActivities: Set<string> } => {
      let updatedActivities = [...activitiesList];
      const affectedActivities = new Set<string>();

      const durations = new Map<string, number>();
      updatedActivities.forEach(act => {
          durations.set(act.id, differenceInCalendarDays(act.endDate, act.startDate));
      });

      const dependencyQueue: string[] = [startActivityId];
      const processed = new Set<string>();

      while (dependencyQueue.length > 0) {
          const currentId = dependencyQueue.shift()!;
          if (processed.has(currentId)) continue;
          processed.add(currentId);
          
          const predecessor = updatedActivities.find(a => a.id === currentId);
          if (!predecessor) continue;

          const dependents = criticalPath
              .filter(p => p.fromId === currentId)
              .map(p => p.toId);
          
          dependents.forEach(dependentId => {
              const dependentIndex = updatedActivities.findIndex(a => a.id === dependentId);
              if (dependentIndex > -1) {
                  const dependent = updatedActivities[dependentIndex];
                  const duration = durations.get(dependent.id);

                  if (typeof duration !== 'undefined') {
                      const newStartDate = addDays(predecessor.endDate, 1);
                      const newEndDate = addDays(newStartDate, duration);
                      
                      if (!isEqual(dependent.startDate, newStartDate) || !isEqual(dependent.endDate, newEndDate)) {
                          updatedActivities[dependentIndex] = { ...dependent, startDate: newStartDate, endDate: newEndDate };
                          affectedActivities.add(dependent.objective + ' / ' + dependent.levels.join(' / '));
                          if (!dependencyQueue.includes(dependentId)) {
                              dependencyQueue.push(dependentId);
                          }
                      }
                  }
              }
          });
      }
      
      return { finalActivities: updatedActivities, affectedActivities };
  };

  const handleAddOrUpdateActivity = (activityData: Omit<OperationalActivity, 'id'> & { programmed?: number }) => {
    const { programmed, ...restOfActivityData } = activityData;
    let finalActivities: OperationalActivity[];
    let affectedActivities = new Set<string>();

    let updatedActivityList: OperationalActivity[];
    let activityIdForPropagation: string | null = null;
    let hasDateChanged = false;

    if (activityToEdit) {
        const activityId = activityToEdit.id;
        const oldActivity = activities.find(a => a.id === activityId)!;
        const updatedActivity: OperationalActivity = { ...activityToEdit, ...restOfActivityData };
        
        hasDateChanged = !isEqual(oldActivity.startDate, updatedActivity.startDate) || !isEqual(oldActivity.endDate, updatedActivity.endDate);

        updatedActivityList = activities.map((act) =>
            act.id === activityId ? updatedActivity : act
        );
        activityIdForPropagation = activityId;
        
        toast({ title: t('activityUpdated') });

    } else { // This is a new activity
      const newActivity: OperationalActivity = {
        ...restOfActivityData,
        id: `act-${Date.now()}`,
      };
      updatedActivityList = [...activities, newActivity];
      // Note: New activities don't propagate changes automatically. Dependencies must be set first.
      
      toast({ title: t('activityAdded') });
    }

    if (hasDateChanged && !isProjectionLocked && activityIdForPropagation) {
        const propagationResult = propagateDateChanges(updatedActivityList, activityIdForPropagation);
        finalActivities = propagationResult.finalActivities;
        affectedActivities = propagationResult.affectedActivities;
    } else {
        finalActivities = updatedActivityList;
    }

    setActivities(finalActivities);

    if (activityData.hasOwnProperty('programmed')) {
      const activityId = activityToEdit ? activityToEdit.id : finalActivities[finalActivities.length - 1].id;
      setTotalProgrammedValues((prev) => ({
        ...prev,
        [activityId]: programmed || 0,
      }));
    }

    if (affectedActivities.size > 0) {
      toast({
        title: t('scheduleUpdated'),
        description: `${t('scheduleUpdatedDesc')}: ${Array.from(affectedActivities).join(', ')}`,
      });
    }
  };

  const handleEditActivity = (activity: OperationalActivity) => {
    setActivityToEdit(activity);
    setIsActivityModalOpen(true);
  };

  const handleDeleteActivity = (id: string) => {
    if (window.confirm(t('confirmDeleteActivity'))) {
      setActivities((prev) => prev.filter((act) => act.id !== id));
      // Also clean up related data
      setCriticalPath((prev) =>
        prev.filter((p) => p.fromId !== id && p.toId !== id)
      );
    }
  };

  const handleDailyValueChange = (
    activityId: string,
    date: Date,
    value: string,
    type: 'planned' | 'reported'
  ) => {
    const dayKey = `${activityId}-${format(date, 'yyyy-MM-dd')}`;
    const numValue = parseInt(value, 10);
     const setter = type === 'planned' ? setDailyPlannedValues : setReportedValues;

    if (!Number.isNaN(numValue) || value === '') {
      setter((prev) => ({
        ...prev,
        [dayKey]: Number.isNaN(numValue) ? 0 : numValue,
      }));
    }
  };
  
  const handleAggregatedValueChange = (
    activityId: string,
    interval: { start: Date, end: Date },
    value: string,
    type: 'planned' | 'reported'
  ) => {
    const daysInInterval = eachDayOfInterval(interval);
    const numValue = parseInt(value, 10) || 0;
    const valuePerDay = daysInInterval.length > 0 ? numValue / daysInInterval.length : 0;
    
    const setter = type === 'planned' ? setDailyPlannedValues : setReportedValues;

    setter(prev => {
      const updatedValues = { ...prev };
      daysInInterval.forEach((day, index) => {
        const dayKey = `${activityId}-${format(day, 'yyyy-MM-dd')}`;
        // Distribute the value, adding remainder to the first day
        const distributedValue = index === 0 
          ? numValue - Math.floor(valuePerDay) * (daysInInterval.length - 1)
          : Math.floor(valuePerDay);
          
        updatedValues[dayKey] = distributedValue;
      });
      return updatedValues;
    });
  };

  const handleValidationAction = async (
    activityId: string,
    date: Date,
    newStatus: 'validated' | 'invalidated'
  ) => {
    const dayKey = `${activityId}-${format(date, 'yyyy-MM-dd')}`;
    const existingValidation = validations[dayKey];

    if (existingValidation?.status === newStatus) {
      const newValidations = { ...validations };
      delete newValidations[dayKey];
      setValidations(newValidations);
      toast({ title: t('validationCleared'), description: t('validationClearedDesc') });
      return;
    }

    const activity = activities.find(a => a.id === activityId);
    if (!activity) return;

    const reportedValue = reportedValues[dayKey] || 0;
    const plannedValue = dailyPlannedValues[dayKey] || 0;
    const userId = 'manager@example.com'; // Mock user ID
    const timestamp = new Date().toISOString();

    const dataToSign = {
        activityId,
        objective: activity.objective,
        levels: activity.levels,
        unit: activity.unit,
        date: format(date, 'yyyy-MM-dd'),
        reportedValue,
        plannedValue,
        status: newStatus,
        signedBy: userId, 
        signedAt: timestamp,
    };

    try {
        const digest = await getRecordDigest(dataToSign);
        const signature = await signDigest(digest);
        
        const newValidation: OperationalValidation = {
            status: newStatus,
            signature,
            userId,
            timestamp,
        };

        setValidations(prev => ({
            ...prev,
            [dayKey]: newValidation
        }));

        toast({ title: t('record' as any) + ` ${newStatus}`, description: t('recordMarked', { status: newStatus }) });

    } catch (error) {
        console.error("Validation error:", error);
        toast({ title: t('validationFailed'), description: t('validationFailedDesc'), variant: "destructive" });
    }
  };

  const handleAttachment = (
    activityId: string,
    date: Date,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (e.target.files && e.target.files[0]) {
      const dayKey = `${activityId}-${format(date, 'yyyy-MM-dd')}`;
      setAttachments((prev) => ({ ...prev, [dayKey]: e.target.files![0] }));
      toast({ title: t('fileAttached'), description: e.target.files[0].name });
    }
  };

  const getCriticalPathLines = () => {
    if (!showCriticalPath || !scheduleTableRef.current || scheduleViewType !== 'daily') return [];
    
    const lines = [];
    const tableRect = scheduleTableRef.current.getBoundingClientRect();

    criticalPath.forEach((pair, i) => {
        const fromActivity = activities.find((a) => a.id === pair.fromId);
        const toActivity = activities.find((a) => a.id === pair.toId);

        if (!fromActivity || !toActivity) return;
        
        const fromCell = document.getElementById(`cell-${pair.fromId}-${format(fromActivity.endDate, 'yyyy-MM-dd')}`);
        const toCell = document.getElementById(`cell-${pair.toId}-${format(toActivity.startDate, 'yyyy-MM-dd')}`);

        if (!fromCell || !toCell) return;

        const fromCellRect = fromCell.getBoundingClientRect();
        const toCellRect = toCell.getBoundingClientRect();
        
        const fromRowRect = fromCell.closest('tr')?.getBoundingClientRect();
        const toRowRect = toCell.closest('tr')?.getBoundingClientRect();
        
        if(!fromRowRect || !toRowRect) return;

        // Start point: right edge of the 'from' cell, vertically centered in its row block
        const y1 = fromRowRect.top - tableRect.top + (fromRowRect.height / 2);
        const x1 = fromCellRect.right - tableRect.left;
        
        // End point: left edge of the 'to' cell, vertically centered in its row block
        const y2 = toRowRect.top - tableRect.top + (toRowRect.height / 2);
        const x2 = toCellRect.left - tableRect.left;
        
        // Don't draw if 'to' is before 'from'
        if(x2 < x1) return;

        // Midpoint for the turn.
        const midX = x1 + (x2 - x1) / 2;

        const pathData = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;

        lines.push(
            <path
                key={`line-${i}`}
                d={pathData}
                stroke="hsl(var(--destructive))"
                strokeWidth="1.5"
                fill="none"
                markerEnd="url(#arrowhead)"
            />
        );
    });
    return lines;
  };

  const handleDeleteObjectiveRequest = (objective: string) => {
    setObjectiveToDelete(objective);
    setIsDeleteObjectiveDialogOpen(true);
  };

  const handleConfirmDeleteObjective = () => {
    if (objectiveToDelete) {
      setActivities((prev) =>
        prev.filter((act) => act.objective !== objectiveToDelete)
      );
      toast({ title: t('objectiveDeleted', { objective: objectiveToDelete || ''}) });
      setObjectiveToDelete(null);
      setIsActivityModalOpen(false); // Close the activity modal as well
    }
    setIsDeleteObjectiveDialogOpen(false);
  };
  
  const handleSetScheduleViewType = (viewType: 'daily' | 'weekly' | 'monthly') => {
    if (project) {
        updateProject({ ...project, scheduleViewType: viewType });
    }
  };

  const getComplianceStatus = (activity: OperationalActivity) => {
      const thresholds = activity.trafficLightThresholds || globalTrafficLightThresholds;
      if (!thresholds) return 'bg-gray-400';

      const today = new Date();
      let cumulativePlanned = 0;
      let cumulativeReported = 0;

      eachDayOfInterval({ start: activity.startDate, end: today }).forEach(day => {
          if (isAfter(day, activity.endDate)) return;

          const dayKey = `${activity.id}-${format(day, 'yyyy-MM-dd')}`;
          cumulativePlanned += dailyPlannedValues[dayKey] || 0;
          cumulativeReported += reportedValues[dayKey] || 0;
      });

      if (cumulativePlanned === 0) {
        return 'bg-gray-400'; // Neutral color if nothing is planned yet
      }

      const compliance = (cumulativeReported / cumulativePlanned) * 100;
        
      const { red, yellow, green } = thresholds;
        
      const redUpper = Number(red.upper);
      const yellowLower = Number(yellow.lower);
      const yellowUpper = Number(yellow.upper);
      const greenLower = Number(green.lower);
        
      if (compliance < redUpper) {
          return 'bg-red-500';
      }
      if (compliance >= yellowLower && compliance < yellowUpper) {
          return 'bg-yellow-500';
      }
      if (compliance >= greenLower) {
          return 'bg-green-500';
      }
      
      return 'bg-gray-400';
  };

  if (!project) {
    return (
        <div className="flex items-center justify-center h-full">
            <p>{t('projectNotFound')}</p>
        </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="non-printable flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsProjectionLocked(!isProjectionLocked)}
            title={isProjectionLocked ? t('unlockProjections') : t('lockProjections')}
          >
            {isProjectionLocked ? <Lock className="mr-2 h-4 w-4" /> : <LockOpen className="mr-2 h-4 w-4" />}
            {isProjectionLocked ? t('unlockProjections') : t('lockProjections')}
          </Button>
          <Button
            onClick={() => {
              setActivityToEdit(null);
              setIsActivityModalOpen(true);
            }}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            {t('addActivity')}
          </Button>
          <Button
            onClick={() => setIsCriticalPathModalOpen(true)}
            variant="outline"
          >
            <GitCommitHorizontal className="mr-2 h-4 w-4" />
            {t('criticalPath')}
          </Button>
          <Button onClick={handleExport} variant="outline">
            <FileDown className="mr-2 h-4 w-4" />
            {t('exportToPDF')}
          </Button>
           <Button onClick={handleExportAttachments} variant="outline">
            <Package className="mr-2 h-4 w-4" />
            {t('exportAttachments')}
           </Button>
           <div className="flex items-center gap-2">
            <Button onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" />
                {t('saveChanges')}
            </Button>
             <Button variant="outline" asChild>
                <Link href={`/dashboard/projects/${params.id}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('backToModules')}
                </Link>
            </Button>
           </div>
          <Button
            onClick={() => setIsSummaryOpen(!isSummaryOpen)}
            variant="outline"
          >
            <ClipboardList className="mr-2 h-4 w-4" />
            {isSummaryOpen ? t('hideSummary') : t('showSummary')}
          </Button>
        </div>
      </div>

      {/* Summary Card */}
      {isSummaryOpen && (
        <Card className="non-printable">
          <CardHeader>
            <CardTitle>{t('operationalSummary')}</CardTitle>
            <CardDescription>
              {t('operationalSummaryDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-72">
              <div className="space-y-4 pr-4">
                {summaryData.map((summary) => (
                  <div key={summary.objective}>
                    <h4 className="font-bold">{summary.objective}</h4>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{t('totalPlanned')}: {summary.totalPlanned}</span>
                      <span>{t('totalReported')}: {summary.totalReported}</span>
                      <span>{t('completion')}: {summary.completion.toFixed(1)}%</span>
                    </div>
                    <Progress value={summary.completion} className="my-1 h-2" />
                    <ul className="ml-4 mt-2 space-y-1">
                      {summary.activityDetails.map((ad) => (
                        <li key={ad.name} className="text-sm">
                          <p>
                            {ad.name} -{' '}
                            <span className="text-muted-foreground">
                              {t('planned')}:
                            </span>{' '}
                            {ad.planned},{' '}
                            <span className="text-muted-foreground">
                              {t('reported')}:
                            </span>{' '}
                            {ad.reported} ({ad.completion.toFixed(1)}%)
                          </p>
                          <Progress value={ad.completion} className="h-1.5" />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Schedule */}
      <Card>
        <CardHeader className="non-printable">
          <div className="flex flex-col items-start">
            <div>
                <CardTitle>{t('operationalSchedule')}</CardTitle>
                <CardDescription>{project?.name}</CardDescription>
            </div>
            <div className="flex flex-col items-start mt-2">
              <div className="flex items-center rounded-md bg-muted p-1 text-sm">
                <Button variant={scheduleViewType === 'daily' ? 'secondary' : 'ghost'} size="sm" onClick={() => handleSetScheduleViewType('daily')}>{t('daily')}</Button>
                <Button variant={scheduleViewType === 'weekly' ? 'secondary' : 'ghost'} size="sm" onClick={() => handleSetScheduleViewType('weekly')}>{t('weekly')}</Button>
                <Button variant={scheduleViewType === 'monthly' ? 'secondary' : 'ghost'} size="sm" onClick={() => handleSetScheduleViewType('monthly')}>{t('monthly')}</Button>
              </div>
              {scheduleViewType === 'daily' && (
                <div className="flex items-center space-x-2 mt-2">
                    <Switch
                    id="critical-path-toggle"
                    checked={showCriticalPath}
                    onCheckedChange={setShowCriticalPath}
                    />
                    <Label htmlFor="critical-path-toggle">{t('showCriticalPath')}</Label>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div ref={scheduleTableRef} className="relative">
            <ScrollArea className="w-full whitespace-nowrap rounded-md border">
              <Table className="min-w-max">
                <TableHeader className="sticky top-0 z-20 bg-background/95 backdrop-blur">
                   <TableRow>
                    <TableHead rowSpan={2} className="min-w-[200px] sticky left-0 z-10 bg-background/95">{t('activity')}</TableHead>
                    <TableHead rowSpan={2} className="min-w-[100px] text-center sticky left-[200px] z-10 bg-background/95">{t('unit')}</TableHead>
                    <TableHead rowSpan={2} className="min-w-[150px] text-center sticky left-[300px] z-10 bg-background/95">{t('totalProgrammed')}</TableHead>
                    <TableHead rowSpan={2} className="min-w-[120px] text-center sticky left-[450px] z-10 bg-background/95">{t('totalReported')}</TableHead>
                    <TableHead rowSpan={2} className="w-[50px] sticky left-[570px] z-10 bg-background/95" />
                     {scheduleViewType === 'daily' && Object.entries(scheduleDaysByMonth).map(
                      ([month, days]) => (
                        <TableHead
                          key={month}
                          colSpan={days.length}
                          className="p-2 text-center"
                        >
                          {format(
                            parse(month, 'yyyy-MM', new Date()),
                            'MMMM yyyy',
                            { locale: dateLocale }
                          )}
                        </TableHead>
                      )
                    )}
                    {scheduleViewType !== 'daily' && <TableHead colSpan={scheduleViewType === 'weekly' ? scheduleWeeks.length : scheduleMonths.length} className="text-center p-2">{t(scheduleViewType as any)} View</TableHead>}
                  </TableRow>
                  <TableRow>
                     {scheduleViewType === 'daily' && allScheduleDays.map((day) => (
                      <TableHead
                        key={day.toString()}
                        className="w-28 text-center"
                      >
                        {format(day, 'EEE d', { locale: dateLocale })}
                      </TableHead>
                    ))}
                    {scheduleViewType === 'weekly' && scheduleWeeks.map((weekStart) => (
                         <TableHead key={weekStart.toString()} className="w-32 text-center">
                            <div className="flex flex-col">
                                <span>{t('week')} {format(weekStart, 'w', { locale: dateLocale })}</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    {format(weekStart, 'MMM d')} - {format(endOfWeek(weekStart, { locale: dateLocale }), 'MMM d')}
                                </span>
                            </div>
                        </TableHead>
                    ))}
                    {scheduleViewType === 'monthly' && scheduleMonths.map((monthStart) => (
                        <TableHead key={monthStart.toString()} className="w-32 p-2 text-center">
                            {format(monthStart, 'MMMM yyyy', { locale: dateLocale })}
                        </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activities.map((act) => {
                    const totalProgrammed = totalProgrammedValues[act.id] || 0;
                    
                    const totalDailyPlanned = Object.keys(dailyPlannedValues)
                        .filter(key => key.startsWith(act.id))
                        .reduce((sum, key) => sum + (dailyPlannedValues[key] || 0), 0);

                    const totalReported = Object.keys(reportedValues)
                        .filter(key => key.startsWith(act.id))
                        .reduce((sum, key) => sum + (reportedValues[key] || 0), 0);
                        
                    const isEditingDisabled = scheduleViewType !== 'daily';

                    return (
                      <React.Fragment key={act.id}>
                        <TableRow
                          id={`planned-row-${act.id}`}
                          className="bg-secondary/20 hover:bg-secondary/40"
                        >
                          <TableCell
                            rowSpan={2}
                            className="sticky left-0 z-10 bg-background/95 font-medium align-top"
                          >
                            <div className="flex items-center gap-2">
                              <span className={cn('h-3 w-3 rounded-full', getComplianceStatus(act))}></span>
                              <div className="flex flex-col">
                                <span>{act.objective}</span>
                                <span className="text-xs text-muted-foreground">
                                  {act.levels.join(' / ')}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            className="text-center sticky left-[200px] z-10 bg-background/95 align-top"
                          >
                            {act.unit}
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            className={cn(
                                "text-center sticky left-[300px] z-10 bg-background/95 align-top",
                                validationErrors[act.id] && "text-destructive"
                            )}
                          >
                            <div>{totalDailyPlanned} / {totalProgrammed}</div>
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            className="text-center sticky left-[450px] z-10 bg-background/95 align-top"
                          >
                            {totalReported}
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            className="align-middle p-0 sticky left-[570px] z-10 bg-background/95 align-top"
                          >
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-40">
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handleEditActivity(act)}
                                >
                                  {t('edit')}
                                </Button>
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start text-destructive hover:text-destructive"
                                  onClick={() => handleDeleteActivity(act.id)}
                                >
                                  {t('delete')}
                                </Button>
                              </PopoverContent>
                            </Popover>
                          </TableCell>
                          {scheduleViewType === 'daily' && allScheduleDays.map((day) => {
                                const dayKey = `${act.id}-${format(day, 'yyyy-MM-dd')}`;
                                const isWithinRange = (isAfter(day, act.startDate) || isEqual(day, act.startDate)) && (isBefore(day, act.endDate) || isEqual(day, act.endDate));
                                return (
                                    <TableCell key={`planned-${dayKey}`} className="h-10 p-1 text-center align-middle">
                                        {isWithinRange && (
                                            <Input
                                                type="number"
                                                value={dailyPlannedValues[dayKey] || ''}
                                                onChange={(e) => handleDailyValueChange(act.id, day, e.target.value, 'planned')}
                                                className={cn('h-7 w-16 text-center mx-auto', validationErrors[act.id] && 'border-destructive')}
                                                disabled={isProjectionLocked || isEditingDisabled}
                                            />
                                        )}
                                    </TableCell>
                                );
                            })}
                          {scheduleViewType === 'weekly' && scheduleWeeks.map(weekStart => {
                                const weekEnd = endOfWeek(weekStart, { locale: dateLocale });
                                const isWithinRange = areIntervalsOverlapping({ start: act.startDate, end: act.endDate }, { start: weekStart, end: weekEnd });
                                const sum = eachDayOfInterval({start: weekStart, end: weekEnd}).reduce((acc, day) => acc + (dailyPlannedValues[`${act.id}-${format(day, 'yyyy-MM-dd')}`] || 0), 0);
                                return (
                                    <TableCell key={`planned-week-${act.id}-${weekStart.toString()}`} className="h-10 p-1 text-center align-middle">
                                        {isWithinRange && (
                                            <Input
                                                type="number"
                                                value={sum}
                                                onChange={(e) => handleAggregatedValueChange(act.id, { start: weekStart, end: weekEnd }, e.target.value, 'planned')}
                                                className={cn('h-7 w-20 text-center mx-auto', validationErrors[act.id] && 'border-destructive')}
                                                disabled={isEditingDisabled}
                                            />
                                        )}
                                    </TableCell>
                                )
                          })}
                           {scheduleViewType === 'monthly' && scheduleMonths.map(monthStart => {
                                const monthEnd = endOfMonth(monthStart);
                                const isWithinRange = areIntervalsOverlapping({ start: act.startDate, end: act.endDate }, { start: monthStart, end: monthEnd });
                                const sum = eachDayOfInterval({start: monthStart, end: monthEnd}).reduce((acc, day) => acc + (dailyPlannedValues[`${act.id}-${format(day, 'yyyy-MM-dd')}`] || 0), 0);
                                return (
                                    <TableCell key={`planned-month-${act.id}-${monthStart.toString()}`} className="h-10 p-1 text-center align-middle">
                                        {isWithinRange && (
                                             <Input
                                                type="number"
                                                value={sum}
                                                onChange={(e) => handleAggregatedValueChange(act.id, { start: monthStart, end: monthEnd }, e.target.value, 'planned')}
                                                className={cn('h-7 w-20 text-center mx-auto', validationErrors[act.id] && 'border-destructive')}
                                                disabled={isEditingDisabled}
                                            />
                                        )}
                                    </TableCell>
                                )
                          })}
                        </TableRow>
                        <TableRow
                          id={`reported-row-${act.id}`}
                          className="bg-background hover:bg-muted/30"
                        >
                          {scheduleViewType === 'daily' && allScheduleDays.map((day) => {
                            const dayKey = `${act.id}-${format(day, 'yyyy-MM-dd')}`;
                            const isWithinRange = (isAfter(day, act.startDate) || isEqual(day, act.startDate)) && (isBefore(day, act.endDate) || isEqual(day, act.endDate));
                            const validation = validations[dayKey];
                            const hasAttachment = attachments[dayKey];

                            return (
                              <TableCell
                                key={`reported-${dayKey}`}
                                id={`cell-${act.id}-${format(day, 'yyyy-MM-dd')}`}
                                className="h-10 p-1 text-center"
                              >
                                {isWithinRange && (
                                  <div className="flex items-center justify-center gap-1">
                                    <Input
                                      type="number"
                                      value={reportedValues[dayKey] || ''}
                                      onChange={(e) => handleDailyValueChange(act.id, day, e.target.value, 'reported')}
                                      className={cn('h-7 w-16 text-center', validation?.status === 'validated' && 'border-green-500', validation?.status === 'invalidated' && 'border-destructive')}
                                      disabled={isEditingDisabled}
                                    />
                                    <div className="flex items-center">
                                      {validation && (
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <span className="cursor-help">
                                              {validation.status === 'validated' && <Check className="h-4 w-4 text-green-600" />}
                                              {validation.status === 'invalidated' && <XCircle className="h-4 w-4 text-destructive" />}
                                            </span>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <div className="text-xs space-y-1">
                                                <p><strong>{t('status')}:</strong> {validation.status}</p>
                                                <p><strong>{t('by')}:</strong> {validation.userId}</p>
                                                <p><strong>{t('on')}:</strong> {format(new Date(validation.timestamp), 'PPpp')}</p>
                                                <p className="max-w-[200px] truncate"><strong>{t('signature')}:</strong> {validation.signature}</p>
                                            </div>
                                          </TooltipContent>
                                        </Tooltip>
                                      )}
                                      {hasAttachment && (
                                         <Tooltip>
                                           <TooltipTrigger><Paperclip className="h-4 w-4 text-blue-600 ml-1" /></TooltipTrigger>
                                           <TooltipContent>{attachments[dayKey]?.name}</TooltipContent>
                                         </Tooltip>
                                      )}
                                      <Popover>
                                        <PopoverTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-7 w-7">
                                            <MoreVertical className="h-4 w-4 text-muted-foreground" />
                                          </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-1">
                                          <div className="flex flex-col">
                                            <Button variant="ghost" size="sm" className="justify-start" onClick={() => handleValidationAction(act.id, day, 'validated')}>
                                              {validation?.status === 'validated' ? t('clearValidation') : t('validate')}
                                            </Button>
                                            <Button variant="ghost" size="sm" className="justify-start text-destructive hover:text-destructive" onClick={() => handleValidationAction(act.id, day, 'invalidated')}>
                                              {validation?.status === 'invalidated' ? t('clearInvalidation') : t('invalidate')}
                                            </Button>
                                            <Button asChild variant="ghost" size="sm" className="justify-start">
                                              <Label htmlFor={`file-${dayKey}`}>
                                                {t('attachFile')}
                                                <Input id={`file-${dayKey}`} type="file" className="hidden" onChange={(e) => handleAttachment(act.id, day, e)} />
                                              </Label>
                                            </Button>
                                          </div>
                                        </PopoverContent>
                                      </Popover>
                                    </div>
                                  </div>
                                )}
                              </TableCell>
                            );
                          })}
                          {scheduleViewType === 'weekly' && scheduleWeeks.map(weekStart => {
                                const weekEnd = endOfWeek(weekStart, { locale: dateLocale });
                                const isWithinRange = areIntervalsOverlapping({ start: act.startDate, end: act.endDate }, { start: weekStart, end: weekEnd });
                                const sum = eachDayOfInterval({start: weekStart, end: weekEnd}).reduce((acc, day) => acc + (reportedValues[`${act.id}-${format(day, 'yyyy-MM-dd')}`] || 0), 0);
                                return (
                                    <TableCell key={`reported-week-${act.id}-${weekStart.toString()}`} className="h-10 p-1 text-center align-middle">
                                       {isWithinRange && (
                                            <Input
                                                type="number"
                                                value={sum}
                                                onChange={(e) => handleAggregatedValueChange(act.id, { start: weekStart, end: weekEnd }, e.target.value, 'reported')}
                                                className="h-7 w-20 text-center mx-auto"
                                                disabled={isEditingDisabled}
                                            />
                                        )}
                                    </TableCell>
                                )
                          })}
                          {scheduleViewType === 'monthly' && scheduleMonths.map(monthStart => {
                                const monthEnd = endOfMonth(monthStart);
                                const isWithinRange = areIntervalsOverlapping({ start: act.startDate, end: act.endDate }, { start: monthStart, end: monthEnd });
                                const sum = eachDayOfInterval({start: monthStart, end: monthEnd}).reduce((acc, day) => acc + (reportedValues[`${act.id}-${format(day, 'yyyy-MM-dd')}`] || 0), 0);
                                return (
                                    <TableCell key={`reported-month-${act.id}-${monthStart.toString()}`} className="h-10 p-1 text-center align-middle">
                                        {isWithinRange && (
                                            <Input
                                                type="number"
                                                value={sum}
                                                onChange={(e) => handleAggregatedValueChange(act.id, { start: monthStart, end: monthEnd }, e.target.value, 'reported')}
                                                className="h-7 w-20 text-center mx-auto"
                                                disabled={isEditingDisabled}
                                            />
                                        )}
                                    </TableCell>
                                )
                          })}
                        </TableRow>
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
            {scheduleViewType === 'daily' && 
              <svg
                  className="pointer-events-none absolute left-0 top-0 h-full w-full"
                  style={{ zIndex: 5 }}
              >
                  <defs>
                      <marker
                          id="arrowhead"
                          viewBox="0 0 10 10"
                          refX="10"
                          refY="5"
                          markerWidth="6"
                          markerHeight="6"
                          orient="auto"
                      >
                          <path d="M 0 0 L 10 5 L 0 10 z" fill="hsl(var(--destructive))" />
                      </marker>
                  </defs>
                  {getCriticalPathLines()}
              </svg>
            }
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <ActivityModal
        isOpen={isActivityModalOpen}
        onClose={() => setIsActivityModalOpen(false)}
        onSubmit={handleAddOrUpdateActivity}
        activityToEdit={activityToEdit}
        objectives={objectives}
        totalProgrammedValues={totalProgrammedValues}
        onDeleteObjectiveRequest={handleDeleteObjectiveRequest}
      />
      <CriticalPathModal
        isOpen={isCriticalPathModalOpen}
        onClose={() => setIsCriticalPathModalOpen(false)}
        activities={activities}
        criticalPath={criticalPath}
        setCriticalPath={setCriticalPath}
      />

      <AlertDialog
        open={isDeleteObjectiveDialogOpen}
        onOpenChange={setIsDeleteObjectiveDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteObjectiveConfirmation')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteObjectiveConfirmationDesc', { objective: objectiveToDelete || '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setObjectiveToDelete(null)}>
              {t('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteObjective}
              className="bg-destructive hover:bg-destructive/90"
            >
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Print Only Section */}
      <div className="hidden print:block printable">
        <div className="mb-4 text-center">
          <h1 className="mt-2 text-2xl font-bold">
            {project?.name} - {t('operationalReport')}
          </h1>
          {printDate && <p className="text-muted-foreground">{printDate}</p>}
        </div>

        <h2 className="mb-2 mt-6 text-xl font-bold">{t('operationalSummary')}</h2>
        <div className="mb-4 space-y-4 break-inside-avoid">
            {summaryData.map((summary) => (
              <div key={summary.objective} className="mb-4">
                <h4 className="font-bold">{summary.objective}</h4>
                <div className="flex items-center gap-4 text-sm text-black">
                  <span>{t('totalPlanned')}: {summary.totalPlanned}</span>
                  <span>{t('totalReported')}: {summary.totalReported}</span>
                  <span>{t('completion')}: {summary.completion.toFixed(1)}%</span>
                </div>
                <div className="w-full my-1">
                    <div className="bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${summary.completion}%` }}></div>
                    </div>
                </div>
                 <ul className="ml-4 mt-2 space-y-2 text-xs">
                    {summary.activityDetails.map((ad) => (
                    <li key={ad.name}>
                        <p>{ad.name} ({ad.completion.toFixed(1)}%)</p>
                        <div className="w-full my-1">
                           <div className="bg-gray-200 rounded-full h-1.5">
                               <div className="bg-green-600 h-1.5 rounded-full" style={{ width: `${ad.completion}%` }}></div>
                           </div>
                        </div>
                    </li>
                    ))}
                </ul>
              </div>
            ))}
        </div>
        
        <div className="w-full h-[400px] my-6 break-inside-avoid">
            <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart
                    data={printChartData}
                    layout="vertical"
                    margin={{
                        top: 5, right: 30, left: 20, bottom: 5,
                    }}
                >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={150} />
                    <RechartsTooltip />
                    <Legend />
                    <Bar dataKey="planned" name={t('planned')} fill="#8884d8" />
                    <Bar dataKey="reported" name={t('reported')} fill="#82ca9d" />
                </RechartsBarChart>
            </ResponsiveContainer>
        </div>


        <h2 className="mb-2 mt-6 text-xl font-bold break-before-page">{t('weeklySchedule')}</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('activity')}</TableHead>
              <TableHead>{t('unit')}</TableHead>
              <TableHead>{t('totalProgrammed')}</TableHead>
              <TableHead>{t('totalReported')}</TableHead>
              {scheduleWeeks.map((weekStart) => (
                <TableHead key={`print-week-header-${weekStart.toString()}`} className="text-center">
                  <div className="flex flex-col text-xs">
                    <span>{t('week')} {format(weekStart, 'w', { locale: dateLocale })}</span>
                    <span className="font-normal">
                      {format(weekStart, 'MMM d')} - {format(endOfWeek(weekStart, { locale: dateLocale }), 'MMM d')}
                    </span>
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {activities.map((act) => {
              const totalProgrammed = totalProgrammedValues[act.id] || 0;
              const totalReported = Object.keys(reportedValues)
                .filter((key) => key.startsWith(act.id))
                .reduce((sum, key) => sum + (reportedValues[key] || 0), 0);

              return (
                <TableRow key={`print-row-${act.id}`} className="break-inside-avoid">
                  <TableCell>
                    <p className="font-semibold">{act.objective}</p>
                    <p className="text-xs text-muted-foreground">{act.levels.join(' / ')}</p>
                  </TableCell>
                  <TableCell>{act.unit}</TableCell>
                  <TableCell>{totalProgrammed}</TableCell>
                  <TableCell>{totalReported}</TableCell>
                  {scheduleWeeks.map((weekStart) => {
                    const weekEnd = endOfWeek(weekStart, { locale: dateLocale });
                    const isWithinRange = areIntervalsOverlapping(
                      { start: act.startDate, end: act.endDate },
                      { start: weekStart, end: weekEnd }
                    );

                    if (!isWithinRange) {
                      return <TableCell key={`print-week-cell-${act.id}-${weekStart.toString()}`} />;
                    }

                    const weeklyPlanned = eachDayOfInterval({ start: weekStart, end: weekEnd }).reduce(
                      (acc, day) => acc + (dailyPlannedValues[`${act.id}-${format(day, 'yyyy-MM-dd')}`] || 0),
                      0
                    );
                    const weeklyReported = eachDayOfInterval({ start: weekStart, end: weekEnd }).reduce(
                      (acc, day) => acc + (reportedValues[`${act.id}-${format(day, 'yyyy-MM-dd')}`] || 0),
                      0
                    );

                    return (
                      <TableCell key={`print-week-cell-${act.id}-${weekStart.toString()}`} className="text-center">
                        <p>{t('plannedShort')}: {weeklyPlanned}</p>
                        <p>{t('reportedShort')}: {weeklyReported}</p>
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
