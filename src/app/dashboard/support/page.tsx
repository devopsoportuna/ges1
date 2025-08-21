"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CreateTicketDialog } from '@/components/dashboard/support/create-ticket-dialog';
import { MyTicketsList } from '@/components/dashboard/support/my-tickets-list';
import type { SupportTicket } from '@/lib/types';
import { useTranslation } from '@/contexts/language-context';
import { PlusCircle } from 'lucide-react';

const mockInitialTickets: SupportTicket[] = [
    { id: 'TKT-001', companyName: 'Innovate Inc.', projectName: 'Q1 Marketing Campaign', requestType: 'Technical Issue', subject: 'Cannot access operational module', description: '...', status: 'Open', createdAt: new Date(Date.now() - 3600000), createdBy: 'manager@innovate.com', attachments: [] },
    { id: 'TKT-003', companyName: 'Innovate Inc.', projectName: 'Infrastructure Upgrade', requestType: 'General Question', subject: 'How to add a new user?', description: '...', status: 'Resolved', createdAt: new Date(Date.now() - 172800000), createdBy: 'manager@innovate.com', assignedAgentId: 'agent-2', attachments: [] },
];

export default function ManagerSupportPage() {
    const { t } = useTranslation();
    const [isCreateDialogOpen, setCreateDialogOpen] = useState(false);
    const [myTickets, setMyTickets] = useState<SupportTicket[]>(mockInitialTickets);

    const handleTicketCreated = (newTicketData: Omit<SupportTicket, 'id' | 'createdAt' | 'createdBy' | 'status' | 'companyName'>) => {
        const newTicket: SupportTicket = {
            id: `TKT-${String(Date.now()).slice(-4)}`,
            companyName: 'Innovate Inc.', // Mocked
            status: 'Open',
            createdAt: new Date(),
            createdBy: 'manager@innovate.com', // Mocked
            ...newTicketData
        };
        setMyTickets(prev => [newTicket, ...prev]);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight font-headline">{t('supportCenter')}</h2>
                    <p className="text-muted-foreground">Create and track your support requests.</p>
                </div>
                <Button onClick={() => setCreateDialogOpen(true)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    {t('createTicket')}
                </Button>
            </div>
            
            <MyTicketsList tickets={myTickets} />

            <CreateTicketDialog
                isOpen={isCreateDialogOpen}
                onOpenChange={setCreateDialogOpen}
                onTicketCreated={handleTicketCreated}
            />
        </div>
    );
}
