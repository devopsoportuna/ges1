
"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  MoreHorizontal,
  PlusCircle,
  Archive,
  FilePenLine,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Company } from "@/lib/types";
import { useTranslation } from "@/contexts/language-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { getCompanies, updateCompany, deleteCompany, addCompany } from "@/lib/mock-company-db";
import { useToast } from "@/hooks/use-toast";

export function CompanyList() {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  const refreshCompanies = () => {
    setCompanies(getCompanies());
  };

  useEffect(() => {
    refreshCompanies();
  }, []);

  const handleEdit = (company: Company) => {
    setEditingCompany(company);
    setIsDialogOpen(true);
  };

  const handleCreateNew = () => {
    setEditingCompany(null);
    setIsDialogOpen(true);
  };
  
  const handleArchive = (company: Company) => {
      updateCompany({ ...company, archived: !company.archived });
      refreshCompanies();
  }

  const handleDelete = (id: string) => {
      if(window.confirm(t('confirmDeleteCompany'))){
          deleteCompany(id);
          refreshCompanies();
      }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>{t('companies')}</CardTitle>
              <CardDescription>{t('companyListDesc')}</CardDescription>
            </div>
            <Button onClick={handleCreateNew}>
              <PlusCircle className="mr-2 h-4 w-4" />
              {t('newCompany')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('logo')}</TableHead>
                  <TableHead>{t('businessName')}</TableHead>
                  <TableHead>{t('taxId')}</TableHead>
                  <TableHead>{t('projectLimit')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('managerEmail')}</TableHead>
                  <TableHead className="text-right">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((company) => (
                  <TableRow key={company.id}>
                    <TableCell>
                      <Image
                        src={company.logoUrl}
                        alt={`${company.name} logo`}
                        width={40}
                        height={40}
                        className="rounded-md"
                        data-ai-hint="logo"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{company.name}</TableCell>
                    <TableCell>{company.taxId}</TableCell>
                    <TableCell>{company.projectLimit || t('unlimited')}</TableCell>
                    <TableCell>
                      <Badge variant={company.archived ? "secondary" : "default"}>
                        {company.archived ? t('archived') : t('active')}
                      </Badge>
                    </TableCell>
                    <TableCell>{company.manager.email}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEdit(company)}>
                            <FilePenLine className="mr-2 h-4 w-4" />
                            <span>{t('edit')}</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleArchive(company)}>
                            <Archive className="mr-2 h-4 w-4" />
                            <span>{company.archived ? t('unarchive') : t('archive')}</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(company.id)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>{t('delete')}</span>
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

      <CompanyFormDialog
        isOpen={isDialogOpen}
        setIsOpen={setIsDialogOpen}
        company={editingCompany}
        onSave={refreshCompanies}
      />
    </>
  );
}

function CompanyFormDialog({ isOpen, setIsOpen, company, onSave }: { isOpen: boolean, setIsOpen: (open: boolean) => void, company: Company | null, onSave: () => void }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const title = company ? t('editCompany') : t('newCompany');
  const description = company ? t('editCompanyDesc', {name: company.name}) : t('newCompanyDesc');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const companyData = {
        name: formData.get('name') as string,
        taxId: formData.get('taxId') as string,
        projectLimit: Number(formData.get('projectLimit')) || undefined,
        manager: {
            email: formData.get('managerEmail') as string,
            language: formData.get('language') as 'en' | 'es',
        }
    };
    
    if (company) {
      updateCompany({ ...company, ...companyData });
      toast({ title: t('companyUpdated') });
    } else {
      addCompany(companyData as any);
      toast({ title: t('companyCreated') });
    }
    
    onSave();
    setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('businessName')}</Label>
              <Input id="name" name="name" defaultValue={company?.name} required/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="taxId">{t('taxId')}</Label>
              <Input id="taxId" name="taxId" defaultValue={company?.taxId} required/>
            </div>
             <div className="space-y-2">
              <Label htmlFor="projectLimit">{t('projectLimit')}</Label>
              <Input id="projectLimit" name="projectLimit" type="number" min="0" defaultValue={company?.projectLimit} placeholder={t('unlimitedPlaceholder')}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="logo">{t('logo')}</Label>
              <Input id="logo" name="logo" type="file" accept="image/png, image/jpeg" />
            </div>

            <h3 className="col-span-4 font-medium text-lg pt-4 border-t mt-2">{t('managerAccount')}</h3>

            <div className="space-y-2">
              <Label htmlFor="managerEmail">{t('managerEmail')}</Label>
              <Input id="managerEmail" name="managerEmail" type="email" defaultValue={company?.manager.email} required/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="managerPassword">{t('password')}</Label>
              <Input id="managerPassword" name="managerPassword" type="password" placeholder={company ? t('passwordPlaceholder') : ""} required={!company}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">{t('defaultLanguage')}</Label>
              <Select name="language" defaultValue={company?.manager.language || "en"}>
                <SelectTrigger id="language">
                  <SelectValue placeholder={t('selectLanguage')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">{t('english')}</SelectItem>
                  <SelectItem value="es">{t('spanish')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>{t('close')}</Button>
            <Button type="submit">{t('save')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
