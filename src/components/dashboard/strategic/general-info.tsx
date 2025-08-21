
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Save, Trash2, FilePenLine } from 'lucide-react';
import type { DynamicField } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';

// Initial data matching the new structure.
const initialFields: DynamicField[] = [
    { id: 'field-1', title: 'Objetivo Estratégico', description: 'Incrementar la cuota de mercado en un 5% para el tercer trimestre.' },
    { id: 'field-2', title: 'Métrica de Éxito Clave', description: 'Alcanzar 1,000 nuevas suscripciones de pago.' },
];

export function GeneralInfo() {
    const [fields, setFields] = useState<DynamicField[]>(initialFields);
    const [isEditing, setIsEditing] = useState(false);
    const { toast } = useToast();

    const handleAddField = () => {
        const newField: DynamicField = {
            id: `field-${Date.now()}`,
            title: 'Nuevo Título',
            description: 'Nueva Descripción',
        };
        setFields([...fields, newField]);
    };

    const handleFieldChange = (id: string, property: 'title' | 'description', value: string) => {
        setFields(fields.map(field => field.id === id ? { ...field, [property]: value } : field));
    };

    const handleRemoveField = (id: string) => {
        setFields(fields.filter(field => field.id !== id));
    };

    const handleToggleEdit = () => {
        if (isEditing) {
            // Logic when saving
            toast({
                title: "Cambios Guardados",
                description: "La información general del proyecto ha sido actualizada.",
            });
            console.log("Saving fields:", fields);
        }
        setIsEditing(!isEditing);
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Información General del Proyecto</CardTitle>
                        <CardDescription>
                            {isEditing 
                                ? "Añada, elimine o modifique los bloques de información." 
                                : "Vea la información general del proyecto. Pulse Editar para realizar cambios."}
                        </CardDescription>
                    </div>
                     <Button onClick={handleToggleEdit} size="sm">
                        {isEditing ? <Save className="mr-2 h-4 w-4"/> : <FilePenLine className="mr-2 h-4 w-4"/>}
                        {isEditing ? 'Guardar Cambios' : 'Editar'}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[60vh] pr-4">
                    <div className="space-y-6">
                        {fields.map(field => (
                            <div key={field.id} className="relative group transition-all">
                                {isEditing ? (
                                    <div className="space-y-4 p-4 border rounded-lg">
                                        <div>
                                            <Label htmlFor={`title-${field.id}`} className="text-xs font-semibold text-muted-foreground">Título</Label>
                                            <Input
                                                id={`title-${field.id}`}
                                                placeholder="Título"
                                                value={field.title}
                                                onChange={(e) => handleFieldChange(field.id, 'title', e.target.value)}
                                                className="text-lg font-semibold !mt-1"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor={`desc-${field.id}`} className="text-xs font-semibold text-muted-foreground">Descripción</Label>
                                            <Textarea
                                                id={`desc-${field.id}`}
                                                placeholder="Descripción"
                                                value={field.description}
                                                onChange={(e) => handleFieldChange(field.id, 'description', e.target.value)}
                                                className="!mt-1 min-h-[80px]"
                                            />
                                        </div>
                                         <Button 
                                            variant="destructive" 
                                            size="icon" 
                                            className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => handleRemoveField(field.id)}
                                        >
                                            <Trash2 className="h-4 w-4"/>
                                            <span className="sr-only">Remove field</span>
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="rounded-lg border">
                                        <h3 className="font-semibold text-primary-foreground bg-primary px-4 py-2 rounded-t-md">{field.title}</h3>
                                        <div className="bg-card p-4 rounded-b-md">
                                            <p className="text-sm text-card-foreground whitespace-pre-wrap min-h-[4rem]">
                                                {field.description}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                         {isEditing && (
                            <Button variant="outline" onClick={handleAddField} className="w-full border-dashed mt-6">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Añadir Bloque
                            </Button>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
