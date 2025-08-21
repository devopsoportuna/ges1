"use client";

import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { TableHeadings } from "@/lib/types";
import { useTranslation } from "@/contexts/language-context";
import { Save } from "lucide-react";

const initialHeadings: TableHeadings = {
  objective: "Objective",
  level1: "Level 1",
  level2: "Level 2",
  level3: "Level 3",
  budgetLine: "Budget Line",
};

export function ConfigurableTables() {
  const { t } = useTranslation();
  const [headings, setHeadings] = useState<TableHeadings>(initialHeadings);
  const { toast } = useToast();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setHeadings(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, this would save to Firestore for the current company
    console.log("Updated headings:", headings);
    toast({
      title: "Labels Updated",
      description: "Your custom table headings have been saved.",
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('configurableTables')}</CardTitle>
        <CardDescription>{t('renameTableHeadings')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {(Object.keys(initialHeadings) as Array<keyof TableHeadings>).map((key) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={key} className="capitalize">{t('currentLabel')}: <span className="font-mono text-muted-foreground">{initialHeadings[key]}</span></Label>
                <Input
                  id={key}
                  name={key}
                  value={headings[key]}
                  onChange={handleInputChange}
                  placeholder={t('newLabel')}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit">
              <Save className="mr-2 h-4 w-4" />
              {t('updateLabels')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
