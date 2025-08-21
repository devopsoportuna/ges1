
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Edit, Trash2, Paperclip, MoreVertical, User, Check } from 'lucide-react';
import type { StrategicActivity } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useTranslation } from '@/contexts/language-context';


const initialActivities: StrategicActivity[] = [
    { id: 'sa-1', title: 'Market Research', description: 'Analyze competitor landscape and identify market gaps.', status: 'completed', responsible: 'Analytics Team', attachments: [], dependencies: [], position: { x: 50, y: 50 } },
    { id: 'sa-2', title: 'Develop MVP', description: 'Create the minimum viable product based on research.', status: 'in-progress', responsible: 'Dev Team', attachments: [], dependencies: ['sa-1'], position: { x: 350, y: 150 } },
    { id: 'sa-3', title: 'User Testing & Feedback', description: 'Gather feedback from a closed beta group.', status: 'pending', responsible: 'QA Team', attachments: [], dependencies: ['sa-2'], position: { x: 650, y: 50 } },
    { id: 'sa-4', title: 'Marketing Plan', description: 'Draft a go-to-market strategy.', status: 'on-hold', responsible: 'Marketing Team', attachments: [], dependencies: ['sa-1'], position: { x: 350, y: 350 } },
    { id: 'sa-5', title: 'Product Launch', description: 'Official public release.', status: 'pending', responsible: 'All Hands', attachments: [], dependencies: ['sa-3', 'sa-4'], position: { x: 950, y: 250 } },
];

const statusColors: Record<StrategicActivity['status'], string> = {
    pending: 'bg-gray-500',
    'in-progress': 'bg-blue-500',
    completed: 'bg-green-500',
    'on-hold': 'bg-yellow-500'
};

function ActivityForm({ 
    isOpen, 
    setIsOpen, 
    activity, 
    setActivities, 
    activities 
}: {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    activity: StrategicActivity | null;
    activities: StrategicActivity[];
    setActivities: React.Dispatch<React.SetStateAction<StrategicActivity[]>>;
}) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState<StrategicActivity['status']>('pending');
    const [responsible, setResponsible] = useState('');
    const [selectedDependencies, setSelectedDependencies] = useState<string[]>([]);
    
    React.useEffect(() => {
        if (activity) {
            setTitle(activity.title);
            setDescription(activity.description);
            setStatus(activity.status);
            setResponsible(activity.responsible);
            setSelectedDependencies(activity.dependencies);
        } else {
            setTitle('');
            setDescription('');
            setStatus('pending');
            setResponsible('');
            setSelectedDependencies([]);
        }
    }, [activity, isOpen]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (activity) {
            // Update existing activity
            const updatedActivities = activities.map(a => 
                a.id === activity.id ? { ...a, title, description, status, responsible, dependencies: selectedDependencies } : a
            );
            setActivities(updatedActivities);
            toast({ title: t('activityUpdated') });
        } else {
            // Create new activity
            const newActivity: StrategicActivity = {
                id: `sa-${Date.now()}`,
                title,
                description,
                status,
                responsible,
                dependencies: selectedDependencies,
                attachments: [],
                position: { x: Math.random() * 200 + 20, y: Math.random() * 400 + 20 },
            };
            setActivities(prev => [...prev, newActivity]);
            toast({ title: t('activityAdded') });
        }
        setIsOpen(false);
    };

    const handleDependencyToggle = (dependencyId: string) => {
        setSelectedDependencies(prev => 
            prev.includes(dependencyId) 
                ? prev.filter(id => id !== dependencyId)
                : [...prev, dependencyId]
        );
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{activity ? t('editActivity') : t('newActivity')}</DialogTitle>
                </DialogHeader>
                <form id="activity-form" onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">{t('title')}</Label>
                        <Input id="title" value={title} onChange={e => setTitle(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">{t('description')}</Label>
                        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="status">{t('status')}</Label>
                            <Select value={status} onValueChange={(val: StrategicActivity['status']) => setStatus(val)}>
                                <SelectTrigger id="status">
                                    <SelectValue placeholder={t('selectStatus')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">{t('pending')}</SelectItem>
                                    <SelectItem value="in-progress">{t('inProgress')}</SelectItem>
                                    <SelectItem value="completed">{t('completed')}</SelectItem>
                                    <SelectItem value="on-hold">{t('onHold')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="responsible">{t('responsible')}</Label>
                            <Input id="responsible" value={responsible} onChange={e => setResponsible(e.target.value)} placeholder={t('responsiblePlaceholder')} />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>{t('dependencies')}</Label>
                         <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start font-normal" type="button">
                                    {selectedDependencies.length > 0 
                                        ? `${selectedDependencies.length} ${t('selected')}` 
                                        : t('selectDependencies')}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                <Command>
                                    <CommandInput placeholder={t('searchActivities')} />
                                    <CommandList>
                                        <CommandEmpty>{t('noActivitiesFound')}</CommandEmpty>
                                        <CommandGroup>
                                            {activities.filter(a => a.id !== activity?.id).map(dep => (
                                                <CommandItem 
                                                    key={dep.id}
                                                    onSelect={() => handleDependencyToggle(dep.id)}
                                                    className="cursor-pointer"
                                                >
                                                    <div className={cn(
                                                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                                                        selectedDependencies.includes(dep.id)
                                                            ? "bg-primary text-primary-foreground"
                                                            : "opacity-50 [&_svg]:invisible"
                                                    )}>
                                                        <Check className={cn("h-4 w-4")} />
                                                    </div>
                                                    <span>{dep.title}</span>
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>
                </form>
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit" form="activity-form">{t('save')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function WorkflowView() {
    const { t } = useTranslation();
    const [activities, setActivities] = useState<StrategicActivity[]>(initialActivities);
    const refs = useRef<Record<string, HTMLDivElement | null>>({});
    const containerRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingActivity, setEditingActivity] = useState<StrategicActivity | null>(null);
    const [dragging, setDragging] = useState<{ id: string; offset: { x: number; y: number } } | null>(null);

    // Ensure refs are populated
    useEffect(() => {
        activities.forEach(activity => {
            refs.current[activity.id] = refs.current[activity.id] || null;
        });
    }, [activities]);

    const handleOpenForm = (activity: StrategicActivity | null) => {
        setEditingActivity(activity);
        setIsFormOpen(true);
    };

    const handleDeleteActivity = (id: string) => {
        // Also remove this id from any other activity's dependency list
        setActivities(prev => prev.filter(a => a.id !== id).map(a => ({
            ...a,
            dependencies: a.dependencies.filter(depId => depId !== id)
        })));
        toast({ title: t('activityDeleted') });
    };

    const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>, activityId: string) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            setActivities(prev =>
                prev.map(activity =>
                    activity.id === activityId
                        ? { ...activity, attachments: [...activity.attachments, file] }
                        : activity
                )
            );
            toast({
                title: t('fileAttached'),
                description: t('fileAttachedDesc', { fileName: file.name }),
            });
            e.target.value = ''; // Reset input to allow attaching the same file again
        }
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>, activityId: string) => {
        const activity = activities.find(a => a.id === activityId);
        if (!activity || !containerRef.current) return;
        
        const containerRect = containerRef.current.getBoundingClientRect();
        
        setDragging({
            id: activityId,
            offset: {
                x: e.clientX - containerRect.left - activity.position.x + containerRef.current.scrollLeft,
                y: e.clientY - containerRect.top - activity.position.y + containerRef.current.scrollTop,
            },
        });
        e.preventDefault();
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!dragging || !containerRef.current) return;
        
        const containerRect = containerRef.current.getBoundingClientRect();

        let newX = e.clientX - containerRect.left - dragging.offset.x + containerRef.current.scrollLeft;
        let newY = e.clientY - containerRect.top - dragging.offset.y + containerRef.current.scrollTop;

        const cardElement = refs.current[dragging.id];
        if (cardElement) {
            const cardRect = cardElement.getBoundingClientRect();
            // Clamp position to stay within the container bounds
            const buffer = 16; // 1rem
            if (newX < 0) newX = 0;
            if (newY < 0) newY = 0;
            if (newX + cardRect.width + buffer > containerRef.current.scrollWidth) newX = containerRef.current.scrollWidth - cardRect.width - buffer;
            if (newY + cardRect.height + buffer > containerRef.current.scrollHeight) newY = containerRef.current.scrollHeight - cardRect.height - buffer;
        }

        setActivities(prevActivities =>
            prevActivities.map(a =>
                a.id === dragging.id ? { ...a, position: { x: newX, y: newY } } : a
            )
        );
    };

    const handleMouseUp = () => {
        setDragging(null);
    };
    
    const getConnectingLines = () => {
        const lines: React.ReactNode[] = [];
        activities.forEach(toActivity => {
            toActivity.dependencies.forEach(fromId => {
                const fromActivity = activities.find(a => a.id === fromId);
                const fromEl = refs.current[fromId];
                const toEl = refs.current[toActivity.id];

                if (fromActivity && toActivity && fromEl && toEl) {
                    const fromRect = fromEl.getBoundingClientRect();
                    const toRect = toEl.getBoundingClientRect();
                    
                    const startX = fromActivity.position.x + fromRect.width;
                    const startY = fromActivity.position.y + fromRect.height / 2;
                    const endX = toActivity.position.x;
                    const endY = toActivity.position.y + toRect.height / 2;
                    
                    const midX = startX + (endX - startX) / 2;
                    
                    const pathData = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
                    
                    lines.push(
                        <path
                            key={`${fromId}-${toActivity.id}`}
                            d={pathData}
                            stroke="hsl(var(--border))"
                            strokeWidth="2"
                            fill="none"
                            markerEnd="url(#arrowhead)"
                        />
                    );
                }
            });
        });
        return lines;
    };


    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>{t('strategicWorkflow')}</CardTitle>
                            <CardDescription>{t('strategicWorkflowDesc')}</CardDescription>
                        </div>
                        <Button onClick={() => handleOpenForm(null)}>
                            <PlusCircle className="mr-2 h-4 w-4"/>
                            {t('newActivity')}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="w-full h-[60vh] border rounded-lg bg-muted/20">
                        <div 
                            ref={containerRef}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                            className={cn(
                                "relative w-[1400px] h-[600px] p-4",
                                dragging && "cursor-grabbing"
                            )}
                        >
                            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                                <defs>
                                    <marker
                                        id="arrowhead"
                                        viewBox="0 0 10 10"
                                        refX="8"
                                        refY="5"
                                        markerWidth="6"
                                        markerHeight="6"
                                        orient="auto-start-reverse"
                                    >
                                        <path d="M 0 0 L 10 5 L 0 10 z" fill="hsl(var(--border))" />
                                    </marker>
                                </defs>
                                {getConnectingLines()}
                            </svg>
                            {activities.map(activity => (
                                <div
                                    key={activity.id}
                                    ref={el => { if (el) refs.current[activity.id] = el; }}
                                    className="absolute z-10"
                                    style={{ top: `${activity.position.y}px`, left: `${activity.position.x}px` }}
                                >
                                    <input
                                        type="file"
                                        id={`file-input-${activity.id}`}
                                        className="hidden"
                                        onChange={(e) => handleFileAttach(e, activity.id)}
                                    />
                                    <Card className="w-64 shadow-lg hover:shadow-xl transition-shadow bg-card">
                                        <CardHeader 
                                            onMouseDown={(e) => handleMouseDown(e, activity.id)}
                                            className="pb-2 cursor-grab"
                                        >
                                            <div className="flex items-start justify-between">
                                                <CardTitle className="text-base leading-tight flex items-center pr-2">
                                                    <span className={`mr-2 h-2 w-2 p-0 rounded-full ${statusColors[activity.status]}`}/>
                                                    {activity.title}
                                                </CardTitle>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-6 w-6 -mt-2 -mr-2 cursor-pointer flex-shrink-0">
                                                            <MoreVertical className="h-4 w-4"/>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleOpenForm(activity)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            <span>{t('edit')}</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onSelect={(e) => {
                                                                e.preventDefault();
                                                                document.getElementById(`file-input-${activity.id}`)?.click();
                                                            }}
                                                        >
                                                            <Paperclip className="mr-2 h-4 w-4" />
                                                            <span>{t('attachFile')}</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleDeleteActivity(activity.id)} className="text-destructive">
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            <span>{t('delete')}</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="pb-3">
                                            <p className="text-xs text-muted-foreground">{activity.description}</p>
                                            {activity.responsible && (
                                                <div className="flex items-center text-xs text-muted-foreground mt-2">
                                                    <User className="h-3 w-3 mr-1.5" />
                                                    <span className="truncate" title={activity.responsible}>
                                                        {activity.responsible}
                                                    </span>
                                                </div>
                                            )}
                                        </CardContent>
                                        <CardFooter className="flex justify-between items-center text-xs">
                                            <div>
                                                <Badge variant={activity.status === 'completed' ? 'default' : 'secondary'}>{activity.status}</Badge>
                                            </div>
                                            <div className="flex items-center text-muted-foreground">
                                                <Paperclip className="h-3 w-3 mr-1"/>
                                                {activity.attachments.length}
                                            </div>
                                        </CardFooter>
                                    </Card>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>
             <ActivityForm
                isOpen={isFormOpen}
                setIsOpen={setIsFormOpen}
                activity={editingActivity}
                setActivities={setActivities}
                activities={activities}
            />
        </>
    );
}
