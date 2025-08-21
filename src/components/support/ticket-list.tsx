

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, formatDistanceToNow } from 'date-fns';
import type { SupportTicket, TicketStatus } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '../ui/scroll-area';
import { getAllTickets, getAgents, initializeData } from '@/lib/mock-support-db';
import { useTranslation } from '@/contexts/language-context';

const getStatusVariant = (status: TicketStatus) => {
    switch (status) {
        case 'Open': return 'destructive';
        case 'In Process': return 'secondary';
        case 'Resolved': return 'default';
        case 'Closed': return 'outline';
        default: return 'outline';
    }
};

export function TicketList() {
    const router = useRouter();
    const { t } = useTranslation();
    const [tickets, setTickets] = useState<SupportTicket[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [agentFilter, setAgentFilter] = useState('All');
    const [isClient, setIsClient] = useState(false);

    const mockAgents = getAgents();

    useEffect(() => {
        setIsClient(true);
        initializeData();
        setTickets(getAllTickets());

        const handleDataChange = () => {
            setTickets(getAllTickets());
        };

        // Listen for changes from other tabs/windows
        window.addEventListener('storage', handleDataChange);
        // Listen for focus changes to catch updates after navigating back
        window.addEventListener('focus', handleDataChange);

        return () => {
            window.removeEventListener('storage', handleDataChange);
            window.removeEventListener('focus', handleDataChange);
        };
    }, []);
    
    const getStatusText = (status: TicketStatus) => {
        switch (status) {
            case 'Open': return t('open');
            case 'In Process': return t('inProcess');
            case 'Resolved': return t('resolved');
            case 'Closed': return t('closed');
            default: return status;
        }
    };

    const filteredTickets = useMemo(() => {
        return tickets
            .filter(ticket =>
                (statusFilter === 'All' || ticket.status === statusFilter)
            )
            .filter(ticket => 
                (agentFilter === 'All' || ticket.assignedAgentId === agentFilter || (agentFilter === 'Unassigned' && !ticket.assignedAgentId))
            )
            .filter(ticket =>
                ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ticket.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ticket.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ticket.id.toLowerCase().includes(searchTerm.toLowerCase())
            );
    }, [tickets, searchTerm, statusFilter, agentFilter]);

    const handleRowClick = (ticketId: string) => {
        router.push(`/support/tickets/${ticketId}`);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
                <Input
                    placeholder={t('searchTicketsPlaceholder')}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="flex-1"
                />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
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
                <Select value={agentFilter} onValueChange={setAgentFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder={t('filterByAgent')} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="All">{t('allAgents')}</SelectItem>
                        <SelectItem value="Unassigned">{t('unassigned')}</SelectItem>
                        {mockAgents.map(agent => (
                            <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <ScrollArea className="h-[60vh] rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('status')}</TableHead>
                            <TableHead>{t('ticketId')}</TableHead>
                            <TableHead>{t('subject')}</TableHead>
                            <TableHead>{t('company')} / {t('project')}</TableHead>
                            <TableHead>{t('createdAt')}</TableHead>
                            <TableHead>{t('assignedTo')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredTickets.map(ticket => {
                            const agent = mockAgents.find(a => a.id === ticket.assignedAgentId);
                            return (
                                <TableRow key={ticket.id} onClick={() => handleRowClick(ticket.id)} className="cursor-pointer">
                                    <TableCell>
                                        <Badge variant={getStatusVariant(ticket.status)}>{getStatusText(ticket.status)}</Badge>
                                    </TableCell>
                                    <TableCell className="font-mono">{ticket.id}</TableCell>
                                    <TableCell className="font-medium">{ticket.subject}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span>{ticket.companyName}</span>
                                            <span className="text-xs text-muted-foreground">{ticket.projectName}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span>{isClient && ticket.createdAt ? format(ticket.createdAt, 'PP') : null}</span>
                                            <span className="text-xs text-muted-foreground">{isClient && ticket.createdAt ? formatDistanceToNow(ticket.createdAt, { addSuffix: true }) : null}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{agent?.name || <span className="text-muted-foreground">{t('unassigned')}</span>}</TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
            </ScrollArea>
        </div>
    );
}
