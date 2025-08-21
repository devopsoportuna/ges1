"use client";

import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SelectFieldProps {
  label: string;
  name: string;
  options: string[];
  value: string;
  onValueChange: (name: string, value: string) => void;
  placeholder?: string;
}

export function SelectField({ label, name, options, value, onValueChange, placeholder }: SelectFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Select onValueChange={(val) => onValueChange(name, val)} value={value} name={name}>
        <SelectTrigger id={name}>
          <SelectValue placeholder={placeholder || "Seleccione"} />
        </SelectTrigger>
        <SelectContent>
          {options.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
