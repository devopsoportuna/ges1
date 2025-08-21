

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import type { SupportTicket, TicketComment, TicketStatus, SupportAgent } from '@/lib/types';
import { useTranslation } from '@/contexts/language-context';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, User, Paperclip, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { getTicketById, updateTicket, getAgents, getCommentsByTicketId, addCommentToTicket, initializeData } from '@/lib/mock-support-db';

const getStatusVariant = (status: TicketStatus) => {
    switch (status) {
        case 'Open': return 'destructive';
        case 'In Process': return 'secondary';
        case 'Resolved': return 'default';
        case 'Closed': return 'outline';
        default: return 'outline';
    }
};

export default function TicketDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const { t } = useTranslation();
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);

    const [ticket, setTicket] = useState<SupportTicket | undefined>();
    const [comments, setComments] = useState<TicketComment[]>([]);
    const [newComment, setNewComment] = useState('');

    const mockAgents = getAgents();

    useEffect(() => {
        setIsClient(true);
        initializeData();
        if (params.id) {
            setTicket(getTicketById(params.id));
            setComments(getCommentsByTicketId(params.id));
        }
    }, [params.id]);

    const handleStatusChange = (status: TicketStatus) => {
        if (ticket) {
            setTicket({ ...ticket, status });
        }
    };

    const handleAgentChange = (agentId: string) => {
        if (ticket) {
            setTicket({ ...ticket, assignedAgentId: agentId === 'unassigned' ? undefined : agentId });
        }
    };

    const handleAddComment = () => {
        if (!newComment.trim() || !ticket) return;
        const currentAgent = mockAgents[0]; // Mock current agent is Alice
        const comment: TicketComment = {
            id: `com-${Date.now()}`,
            authorId: currentAgent.id, 
            authorName: currentAgent.name,
            text: newComment,
            createdAt: new Date(),
        };
        addCommentToTicket(ticket.id, comment);
        setComments(getCommentsByTicketId(ticket.id)); // Refresh comments from storage
        setNewComment('');
    };

    const handleSaveChanges = () => {
        if (ticket) {
            updateTicket(ticket);
            toast({
                title: t('changesSaved'),
                description: t('ticketUpdatedDesc'),
            });
        }
    };
    
    const getStatusText = (status: TicketStatus) => {
        switch (status) {
            case 'Open': return t('open');
            case 'In Process': return t('inProcess');
            case 'Resolved': return t('resolved');
            case 'Closed': return t('closed');
            default: return status;
        }
    };

    if (!isClient) {
        return (
            <div className="text-center py-10">
                <p>{t('loadingTicket')}</p>
            </div>
        );
    }

    if (!ticket) {
        return (
            <div className="text-center py-10">
                <p>{t('ticketNotFound')}</p>
                <Button variant="link" onClick={() => router.back()}>{t('goBack')}</Button>
            </div>
        );
    }
    
    const assignedAgent = mockAgents.find(a => a.id === ticket.assignedAgentId);

    return (
        <div className="space-y-6">
            <Button variant="outline" onClick={() => router.push('/support/dashboard')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('backToInbox')}
            </Button>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div>
                                    <Badge variant={getStatusVariant(ticket.status)}>{getStatusText(ticket.status)}</Badge>
                                    <CardTitle className="mt-2">{ticket.subject}</CardTitle>
                                    <CardDescription>{t('from')} {ticket.createdBy} {t('regarding')} {ticket.projectName}</CardDescription>
                                </div>
                                <span className="text-sm text-muted-foreground font-mono">{ticket.id}</span>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p className="whitespace-pre-wrap">{ticket.description}</p>
                            {ticket.attachments.length > 0 && (
                                <div className="mt-4">
                                    <h4 className="font-semibold text-sm">{t('attachments')}</h4>
                                    <div className="flex flex-col gap-2 mt-2">
                                        {ticket.attachments.map((file, index) => (
                                            <Button key={index} variant="outline" asChild className="justify-start">
                                                <a href={file.url} target="_blank" rel="noopener noreferrer">
                                                    <Paperclip className="mr-2 h-4 w-4" />
                                                    {file.name}
                                                </a>
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>{t('comments')}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <ScrollArea className="h-64 pr-4">
                                <div className="space-y-4">
                                    {comments.length > 0 ? comments.map(comment => (
                                        <div key={comment.id} className="flex gap-3">
                                            <User className="h-5 w-5 mt-1 text-muted-foreground"/>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-semibold text-sm">{comment.authorName}</span>
                                                    <span className="text-xs text-muted-foreground">{isClient && comment.createdAt ? format(comment.createdAt, 'PPp') : null}</span>
                                                </div>
                                                <p className="text-sm mt-1">{comment.text}</p>
                                            </div>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground text-center py-8">{t('noComments')}</p>}
                                </div>
                            </ScrollArea>
                            <Separator />
                            <div className="space-y-2">
                                <Label htmlFor="new-comment">{t('addComment')}</Label>
                                <Textarea 
                                    id="new-comment"
                                    placeholder={t('typeYourResponse')}
                                    value={newComment}
                                    onChange={e => setNewComment(e.target.value)}
                                />
                                <Button onClick={handleAddComment}>{t('submitComment')}</Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
                
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t('ticketDetails')}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">{t('status')}</span>
                                <Select value={ticket.status} onValueChange={handleStatusChange}>
                                    <SelectTrigger className="w-[180px] h-8">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Open">{t('open')}</SelectItem>
                                        <SelectItem value="In Process">{t('inProcess')}</SelectItem>
                                        <SelectItem value="Resolved">{t('resolved')}</SelectItem>
                                        <SelectItem value="Closed">{t('closed')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">{t('assignedTo')}</span>
                                 <Select value={ticket.assignedAgentId || 'unassigned'} onValueChange={handleAgentChange}>
                                    <SelectTrigger className="w-[180px] h-8">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unassigned">{t('unassigned')}</SelectItem>
                                        {mockAgents.map(agent => (
                                            <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Separator/>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{t('requestType')}</span>
                                <span>{ticket.requestType}</span>
                            </div>
                             <div className="flex justify-between">
                                <span className="text-muted-foreground">{t('company')}</span>
                                <span>{ticket.companyName}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{t('createdAt')}</span>
                                <span>{isClient && ticket.createdAt ? format(ticket.createdAt, 'PP') : null}</span>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button className="w-full" onClick={handleSaveChanges}>
                                <Save className="mr-2 h-4 w-4" />
                                {t('saveChanges')}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
}
