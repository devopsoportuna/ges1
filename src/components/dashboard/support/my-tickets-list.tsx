
"use client";

import React, { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import type { SupportTicket, TicketStatus } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/contexts/language-context';

interface MyTicketsListProps {
    tickets: SupportTicket[];
}

const getStatusVariant = (status: TicketStatus) => {
    switch (status) {
        case 'Open': return 'destructive';
        case 'In Process': return 'secondary';
        case 'Resolved': return 'default';
        case 'Closed': return 'outline';
        default: return 'outline';
    }
};

export function MyTicketsList({ tickets }: MyTicketsListProps) {
    const { t } = useTranslation();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('myTickets')}</CardTitle>
                <CardDescription>A log of your support requests.</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-96">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('status')}</TableHead>
                                <TableHead>{t('ticketId')}</TableHead>
                                <TableHead>{t('subject')}</TableHead>
                                <TableHead>{t('project')}</TableHead>
                                <TableHead>Created</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tickets.length > 0 ? tickets.map(ticket => (
                                <TableRow key={ticket.id}>
                                    <TableCell>
                                        <Badge variant={getStatusVariant(ticket.status)}>{ticket.status}</Badge>
                                    </TableCell>
                                    <TableCell className="font-mono">{ticket.id}</TableCell>
                                    <TableCell className="font-medium">{ticket.subject}</TableCell>
                                    <TableCell>{ticket.projectName}</TableCell>
                                    <TableCell>{isClient ? formatDistanceToNow(ticket.createdAt, { addSuffix: true }) : null}</TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center h-24">
                                        You have not created any tickets yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
