
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import { type CalendarEvent } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTranslation } from '@/contexts/language-context';

const initialEvents: CalendarEvent[] = [
    { id: 'evt-1', date: new Date(new Date().setDate(new Date().getDate() + 5)), title: 'Strategic Review Meeting', description: 'Discuss Q3 strategic goals.'},
    { id: 'evt-2', date: new Date(new Date().setDate(new Date().getDate() + 15)), title: 'Milestone 1 Due', description: 'Initial market analysis report submission.'},
];

export function CalendarView() {
    const { t, language } = useTranslation();
    const dateLocale = language === 'es' ? es : enUS;
    const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
    const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(new Date());
    const [isFormOpen, setIsFormOpen] = useState(false);

    const [newEventTitle, setNewEventTitle] = useState('');
    const [newEventDescription, setNewEventDescription] = useState('');

    const eventsOnSelectedDate = selectedDate ? events.filter(event => format(event.date, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')) : [];

    const handleAddEvent = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDate || !newEventTitle) return;
        const newEvent: CalendarEvent = {
            id: `evt-${Date.now()}`,
            date: selectedDate,
            title: newEventTitle,
            description: newEventDescription,
        };
        setEvents([...events, newEvent]);
        setNewEventTitle('');
        setNewEventDescription('');
        setIsFormOpen(false);
    };

    const handleDeleteEvent = (id: string) => {
        setEvents(events.filter(event => event.id !== id));
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('projectCalendar')}</CardTitle>
                <CardDescription>{t('projectCalendarDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        className="rounded-md border"
                        locale={dateLocale}
                        modifiers={{
                            hasEvent: events.map(e => e.date)
                        }}
                        modifiersClassNames={{
                            hasEvent: 'bg-primary/20'
                        }}
                    />
                </div>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">
                            {t('eventsForDate', { date: selectedDate ? format(selectedDate, 'PPP', { locale: dateLocale }) : 'N/A' })}
                        </h3>
                         <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    {t('addEvent')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{t('addEvent')}</DialogTitle>
                                    <DialogDescription>
                                        {t('addNewEventForDate', { date: selectedDate ? format(selectedDate, 'PPP', { locale: dateLocale }) : ''})}
                                    </DialogDescription>
                                </DialogHeader>
                                <form id="event-form" onSubmit={handleAddEvent} className="space-y-4 py-4">
                                     <Input 
                                        placeholder={t('eventTitle')}
                                        value={newEventTitle}
                                        onChange={(e) => setNewEventTitle(e.target.value)}
                                        required
                                    />
                                    <Textarea
                                        placeholder={t('eventDescription')}
                                        value={newEventDescription}
                                        onChange={(e) => setNewEventDescription(e.target.value)}
                                    />
                                </form>
                                <DialogFooter>
                                    <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>{t('cancel')}</Button>
                                    <Button type="submit" form="event-form">{t('saveEvent')}</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>

                    <ScrollArea className="h-72 rounded-md border p-4">
                        {eventsOnSelectedDate.length > 0 ? (
                            <ul className="space-y-3">
                                {eventsOnSelectedDate.map(event => (
                                    <li key={event.id} className="p-3 bg-secondary rounded-md">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <p className="font-semibold">{event.title}</p>
                                                <p className="text-sm text-muted-foreground">{event.description}</p>
                                            </div>
                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteEvent(event.id)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center pt-10">{t('noEventsForDay')}</p>
                        )}
                    </ScrollArea>
                </div>
            </CardContent>
        </Card>
    );
}
