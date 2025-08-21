
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { SupportAgent, SupportTicket, TicketStatus } from '@/lib/types';
import { BarChart, CartesianGrid, XAxis, YAxis, Bar, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PlusCircle, MoreHorizontal, FilePenLine, Trash2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getAgents, addAgent, updateAgent, deleteAgent, initializeData, getAllTickets } from '@/lib/mock-support-db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { subWeeks, startOfWeek, endOfWeek } from 'date-fns';
import { useTranslation } from '@/contexts/language-context';

const initialPerformanceData = [
  { agentId: 'agent-1', name: 'Alice', ticketsResolved: 15, avgResolutionTime: 4.5 },
  { agentId: 'agent-2', name: 'Bob', ticketsResolved: 25, avgResolutionTime: 3.2 },
];

const statusColors: { [key in TicketStatus]: string } = {
  'Open': 'hsl(var(--destructive))',
  'In Process': 'hsl(var(--secondary))',
  'Resolved': 'hsl(var(--primary))',
  'Closed': 'hsl(var(--muted-foreground))',
};

const agentChartColors = [
    'hsl(var(--primary))',
    'hsl(var(--accent))',
];

const AgentFormDialog = ({
  isOpen,
  setIsOpen,
  agentToEdit,
  onSave
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  agentToEdit: SupportAgent | null;
  onSave: () => void;
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (agentToEdit) {
      setName(agentToEdit.name);
      setEmail(agentToEdit.email);
      setPassword('');
    } else {
      setName('');
      setEmail('');
      setPassword('');
    }
  }, [agentToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (agentToEdit) {
      updateAgent({ ...agentToEdit, name, email });
      toast({ title: t('agentUpdated') });
    } else {
      addAgent({
        id: `agent-${Date.now()}`,
        name,
        email,
      });
      toast({ title: t('agentAdded') });
    }
    onSave();
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{agentToEdit ? t('editAgent') : t('addAgent')}</DialogTitle>
                <DialogDescription>
                    {agentToEdit ? t('editAgentDesc', { name: agentToEdit.name }) : t('addAgentDesc')}
                </DialogDescription>
            </DialogHeader>
            <form id="agent-form" onSubmit={handleSubmit} className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="agent-name">{t('agentName')}</Label>
                    <Input id="agent-name" value={name} onChange={e => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="agent-email">{t('agentEmail')}</Label>
                    <Input id="agent-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="agent-password">{t('password')}</Label>
                    <Input id="agent-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={agentToEdit ? t('passwordPlaceholder') : ""} required={!agentToEdit} />
                </div>
            </form>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsOpen(false)}>{t('cancel')}</Button>
                <Button type="submit" form="agent-form">{t('save')}</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
  );
};

export function AgentManagement() {
  const { t } = useTranslation();
  const [agents, setAgents] = useState<SupportAgent[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [agentToEdit, setAgentToEdit] = useState<SupportAgent | null>(null);
  
  const [metric, setMetric] = useState<'count' | 'time'>('count');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'All'>('All');
  const [agentFilter, setAgentFilter] = useState<string>('All');


  useEffect(() => {
    initializeData();
    refreshAgents();
    setTickets(getAllTickets());
  }, []);

  const refreshAgents = () => {
    setAgents(getAgents());
  };

  const handleAddNew = () => {
    setAgentToEdit(null);
    setIsFormOpen(true);
  };

  const handleEdit = (agent: SupportAgent) => {
    setAgentToEdit(agent);
    setIsFormOpen(true);
  };

  const handleDelete = (agentId: string) => {
    if (window.confirm(t('confirmDeleteAgent'))) {
      deleteAgent(agentId);
      refreshAgents();
    }
  };

  const performanceMetrics = useMemo(() => {
    // This is mock data. In a real app, you would fetch and calculate this.
    return agents.map(agent => {
        const perf = initialPerformanceData.find(p => p.agentId === agent.id) || { ticketsResolved: 0, avgResolutionTime: 0 };
        return {
            ...agent,
            ...perf
        }
    });
  }, [agents]);

  const { chartData, chartKeys, chartColors, chartStackId } = useMemo(() => {
    if (metric === 'time') {
      const data = performanceMetrics
        .filter(p => agentFilter === 'All' || p.id === agentFilter)
        .map(p => ({
          name: p.name,
          'Avg. Time (h)': p.avgResolutionTime
        }));
      return {
        chartData: data,
        chartKeys: ['Avg. Time (h)'],
        chartColors: { 'Avg. Time (h)': 'hsl(var(--primary))' },
        chartStackId: undefined,
      };
    }
    
    // metric === 'count'
    const now = new Date();
    const last4Weeks = Array.from({ length: 4 }, (_, i) => {
        const date = subWeeks(now, 3 - i); // Iterate from 3 weeks ago to now
        return {
            start: startOfWeek(date, { weekStartsOn: 1 }),
            end: endOfWeek(date, { weekStartsOn: 1 }),
            label: `${t('week')} ${i + 1}`
        };
    });

    let filteredTickets = tickets;
    if (statusFilter !== 'All') {
      filteredTickets = filteredTickets.filter(t => t.status === statusFilter);
    }
    
    if (agentFilter !== 'All') {
      const agentTickets = filteredTickets.filter(t => t.assignedAgentId === agentFilter);
      const statuses: TicketStatus[] = ['Open', 'In Process', 'Resolved', 'Closed'];
      const data = last4Weeks.map(week => {
          const weeklyData: {[key: string]: string | number} = { name: week.label };
          statuses.forEach(status => {
              weeklyData[t(status.toLowerCase() as any)] = agentTickets.filter(t => 
                  t.status === status &&
                  new Date(t.createdAt) >= week.start &&
                  new Date(t.createdAt) <= week.end
              ).length;
          });
          return weeklyData;
      });
      return { chartData: data, chartKeys: statuses.map(s => t(s.toLowerCase() as any)), chartColors: statusColors, chartStackId: 'a' };
    } else {
      const data = last4Weeks.map(week => {
        const weeklyData: {[key: string]: string | number} = { name: week.label };
        agents.forEach(agent => {
            weeklyData[agent.name] = filteredTickets.filter(t =>
                t.assignedAgentId === agent.id &&
                new Date(t.createdAt) >= week.start &&
                new Date(t.createdAt) <= week.end
            ).length;
        });
        return weeklyData;
      });
      const agentNameKeys = agents.map(a => a.name);
      const agentNameColors = agents.reduce((acc, agent, index) => {
          acc[agent.name] = agentChartColors[index % agentChartColors.length];
          return acc;
      }, {} as {[key: string]: string});
      return { chartData: data, chartKeys: agentNameKeys, chartColors: agentNameColors, chartStackId: undefined };
    }
  }, [agents, tickets, metric, statusFilter, agentFilter, performanceMetrics, t]);


  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>{t('agentList')}</CardTitle>
                        <CardDescription>{t('agentListDesc')}</CardDescription>
                    </div>
                    <Button onClick={handleAddNew}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        {t('addAgent')}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-72">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('name')}</TableHead>
                                <TableHead>{t('email')}</TableHead>
                                <TableHead>{t('ticketsResolved30d')}</TableHead>
                                <TableHead>{t('avgResolutionTime')}</TableHead>
                                <TableHead className="text-right">{t('actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {performanceMetrics.map(agent => (
                                <TableRow key={agent.id}>
                                    <TableCell className="font-medium">{agent.name}</TableCell>
                                    <TableCell>{agent.email}</TableCell>
                                    <TableCell>{agent.ticketsResolved}</TableCell>
                                    <TableCell>{agent.avgResolutionTime}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onClick={() => handleEdit(agent)}>
                                                    <FilePenLine className="mr-2 h-4 w-4" />
                                                    {t('edit')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(agent.id)}>
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    {t('delete')}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>{t('agentPerformanceDashboard')}</CardTitle>
                <CardDescription>
                    {metric === 'count' 
                        ? t('ticketCounts4Weeks')
                        : t('avgResolutionTimeDesc')}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                    <div className="flex items-center rounded-md bg-muted p-1 text-sm">
                        <Button variant={metric === 'count' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMetric('count')}>{t('ticketCount')}</Button>
                        <Button variant={metric === 'time' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMetric('time')}>{t('avgTime')}</Button>
                    </div>
                    {metric === 'count' && (
                        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as TicketStatus | 'All')}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder={t('filterByStatus')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="All">{t('allStatuses')}</SelectItem>
                                <SelectItem value="Open">{t('open')}</SelectItem>
                                <SelectItem value="In Process">{t('inProcess')}</SelectItem>
                                <SelectItem value="Resolved">{t('resolved')}</SelectItem>
                                <SelectItem value="Closed">{t('closed')}</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                     <Select value={agentFilter} onValueChange={setAgentFilter}>
                        <SelectTrigger className="w-full sm:w-[180px]">
                            <SelectValue placeholder={t('filterByAgent')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="All">{t('allAgents')}</SelectItem>
                            {agents.map(agent => (
                                <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis allowDecimals={false} />
                        <RechartsTooltip />
                        <Legend />
                        {chartKeys.map(key => (
                            <Bar key={key} dataKey={key} stackId={chartStackId} fill={chartColors[key]} />
                        ))}
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>

        <AgentFormDialog
            isOpen={isFormOpen}
            setIsOpen={setIsFormOpen}
            agentToEdit={agentToEdit}
            onSave={refreshAgents}
        />
    </div>
  );
}
