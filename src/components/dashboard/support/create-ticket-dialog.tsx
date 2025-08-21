
"use client";

import React, { useState, useEffect } from 'react';
import type { SupportTicket, TicketRequestType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/contexts/language-context';
import { getProjects } from '@/lib/mock-project-db';

interface CreateTicketDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    onTicketCreated: (ticketData: Omit<SupportTicket, 'id' | 'createdAt' | 'createdBy' | 'status' | 'companyName'>) => void;
}

export function CreateTicketDialog({ isOpen, onOpenChange, onTicketCreated }: CreateTicketDialogProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [projectName, setProjectName] = useState('');
    const [requestType, setRequestType] = useState<TicketRequestType | ''>('');
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [attachment, setAttachment] = useState<File | null>(null);

    const [mockProjects, setMockProjects] = useState<{ id: string; name: string }[]>([]);

    useEffect(() => {
        if (isOpen) {
            setMockProjects(getProjects().filter(p => !p.archived).map(p => ({ id: p.id, name: p.name })));
        }
    }, [isOpen]);

    const resetForm = () => {
        setProjectName('');
        setRequestType('');
        setSubject('');
        setDescription('');
        setAttachment(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectName || !requestType || !subject || !description) {
            toast({
                title: "Missing Information",
                description: "Please fill out all required fields.",
                variant: "destructive"
            });
            return;
        }
        
        onTicketCreated({
            projectName,
            requestType,
            subject,
            description,
            attachments: attachment ? [{ name: attachment.name, url: '#' }] : [],
        });
        
        toast({
            title: "Ticket Created",
            description: "Your support request has been submitted.",
        });
        
        resetForm();
        onOpenChange(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('newTicket')}</DialogTitle>
                    <DialogDescription>
                        Fill out the form below to submit a new support request.
                    </DialogDescription>
                </DialogHeader>
                <form id="create-ticket-form" onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="project">{t('project')}</Label>
                            <Select value={projectName} onValueChange={setProjectName} required>
                                <SelectTrigger id="project">
                                    <SelectValue placeholder="Select a project" />
                                </SelectTrigger>
                                <SelectContent>
                                    {mockProjects.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="request-type">{t('requestType')}</Label>
                            <Select value={requestType} onValueChange={(v) => setRequestType(v as TicketRequestType)} required>
                                <SelectTrigger id="request-type">
                                    <SelectValue placeholder="Select a type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Technical Issue">{t('technicalIssue')}</SelectItem>
                                    <SelectItem value="Billing Inquiry">{t('billingInquiry')}</SelectItem>
                                    <SelectItem value="General Question">{t('generalQuestion')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="subject">{t('subject')}</Label>
                        <Input id="subject" value={subject} onChange={e => setSubject(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">{t('description')}</Label>
                        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="attachment">{t('attachment')} (optional)</Label>
                        <Input id="attachment" type="file" onChange={e => setAttachment(e.target.files?.[0] || null)} />
                    </div>
                </form>
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t('close')}</Button>
                    <Button type="submit" form="create-ticket-form">{t('save')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
