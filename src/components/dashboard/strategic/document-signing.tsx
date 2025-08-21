
"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, Send, MoreHorizontal, Trash2, PlusCircle, User, FileSignature, Download, Edit } from 'lucide-react';
import type { SigningDocument, DocumentSigner } from '@/lib/types';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from '@/contexts/language-context';

const getStatusVariant = (status: SigningDocument['status']) => {
    switch (status) {
        case 'Draft': return 'secondary';
        case 'Out for Signature': return 'default';
        case 'Completed': return 'destructive'; // Using destructive to show green, as per theme
        case 'Rejected': return 'destructive';
        default: return 'outline';
    }
};

const getSignerStatusVariant = (status: DocumentSigner['status']) => {
    switch (status) {
        case 'Pending': return 'secondary';
        case 'Signed': return 'default';
        case 'Rejected': return 'destructive';
        default: return 'outline';
    }
}

const generateFileHash = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const DocumentSetupDialog = ({
    isOpen,
    setIsOpen,
    document,
    onSave,
}: {
    isOpen: boolean,
    setIsOpen: (open: boolean) => void,
    document: SigningDocument,
    onSave: (doc: SigningDocument) => void,
}) => {
    const { t } = useTranslation();
    const [signers, setSigners] = useState<DocumentSigner[]>(document.signers);
    const { toast } = useToast();
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        let url: string | null = null;
        if (isOpen && document?.file) {
            url = URL.createObjectURL(document.file);
            setPreviewUrl(url);
        }

        return () => {
            if (url) {
                URL.revokeObjectURL(url);
            }
            setPreviewUrl(null);
        };
    }, [document, isOpen]);


    const addSigner = () => {
        setSigners([...signers, { id: `signer-${Date.now()}`, name: '', email: '', idNumber: '', status: 'Pending' }]);
    };

    const removeSigner = (id: string) => {
        setSigners(signers.filter(s => s.id !== id));
    };

    const handleSignerChange = (id: string, field: keyof Omit<DocumentSigner, 'id' | 'status'>, value: string) => {
        setSigners(signers.map(s => s.id === id ? { ...s, [field]: value } : s));
    };

    const handleSaveAndSend = () => {
        if (signers.some(s => !s.name || !s.email || !s.idNumber)) {
            toast({
                title: t('incompleteSignerInfo'),
                description: t('signerInfoDesc'),
                variant: "destructive",
            });
            return;
        }
        onSave({ ...document, signers, status: 'Out for Signature' });
        setIsOpen(false);
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-6xl h-[90vh] flex flex-col p-0">
                <DialogHeader className="p-6 pb-4 border-b">
                    <DialogTitle>{t('setupDocument')}: {document.name}</DialogTitle>
                    <DialogDescription>{t('addSignersDesc')}</DialogDescription>
                </DialogHeader>
                <div className="grid md:grid-cols-5 gap-6 px-6 py-4 flex-1 overflow-y-auto">
                    {/* PDF Preview Area */}
                    <div className="md:col-span-3 bg-muted rounded-md h-full min-h-[400px]">
                        {previewUrl ? (
                            <iframe src={previewUrl} className="w-full h-full border-0" title={document.name} />
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-muted-foreground">{t('generatingPreview')}</p>
                            </div>
                        )}
                    </div>
                    {/* Signer Management */}
                    <div className="md:col-span-2 flex flex-col h-full border rounded-lg">
                        <h3 className="font-semibold p-4 border-b shrink-0">{t('signers')}</h3>
                        <ScrollArea className="flex-grow p-4">
                            <div className="space-y-4">
                                {signers.map(signer => (
                                    <div key={signer.id} className="border p-3 rounded-lg relative group">
                                         <Button
                                            variant="ghost"
                                            size="icon"
                                            className="absolute top-1 right-1 h-7 w-7 opacity-0 group-hover:opacity-100"
                                            onClick={() => removeSigner(signer.id)}
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                        <div className="space-y-2">
                                            <Label htmlFor={`signer-name-${signer.id}`} className="text-xs">{t('fullName')}</Label>
                                            <Input id={`signer-name-${signer.id}`} value={signer.name} onChange={e => handleSignerChange(signer.id, 'name', e.target.value)} required />
                                            <Label htmlFor={`signer-email-${signer.id}`} className="text-xs">{t('email')}</Label>
                                            <Input id={`signer-email-${signer.id}`} type="email" value={signer.email} onChange={e => handleSignerChange(signer.id, 'email', e.target.value)} required />
                                            <Label htmlFor={`signer-id-${signer.id}`} className="text-xs">{t('idNumber')}</Label>
                                            <Input id={`signer-id-${signer.id}`} value={signer.idNumber} onChange={e => handleSignerChange(signer.id, 'idNumber', e.target.value)} required />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                        <div className="p-4 border-t shrink-0">
                            <Button variant="outline" onClick={addSigner} className="w-full">
                                <PlusCircle className="mr-2 h-4 w-4" /> {t('addSigner')}
                            </Button>
                        </div>
                    </div>
                </div>
                <DialogFooter className="p-6 pt-4 border-t">
                    <Button variant="ghost" onClick={() => setIsOpen(false)}>{t('cancel')}</Button>
                    <Button onClick={handleSaveAndSend}>
                        <Send className="mr-2 h-4 w-4" />
                        {t('saveAndSend')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const SignerStatusDialog = ({
    isOpen,
    setIsOpen,
    document,
    onSignerUpdate,
} : {
    isOpen: boolean,
    setIsOpen: (open: boolean) => void,
    document: SigningDocument,
    onSignerUpdate: (docId: string, signerId: string) => void,
}) => {
    const { t } = useTranslation();
     return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('signerStatus')}: {document.name}</DialogTitle>
                    <DialogDescription>{t('signerStatusDesc')}</DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-80 my-4">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('fullName')}</TableHead>
                                <TableHead>{t('email')}</TableHead>
                                <TableHead>{t('status')}</TableHead>
                                <TableHead className="text-right">{t('action')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {document.signers.map(signer => (
                                <TableRow key={signer.id}>
                                    <TableCell>{signer.name}</TableCell>
                                    <TableCell>{signer.email}</TableCell>
                                    <TableCell>
                                        <Badge variant={getSignerStatusVariant(signer.status)}>
                                            {t(signer.status.toLowerCase() as any)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {signer.status === 'Pending' && (
                                            <Button size="sm" onClick={() => onSignerUpdate(document.id, signer.id)}>
                                                {t('mockSign')}
                                            </Button>
                                        )}
                                        {signer.status === 'Signed' && signer.signedAt && (
                                            <span className="text-xs text-muted-foreground">
                                                {new Date(signer.signedAt).toLocaleDateString()}
                                            </span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </ScrollArea>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>{t('close')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function DocumentSigning() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [documents, setDocuments] = useState<SigningDocument[]>([]);
    const [selectedDocument, setSelectedDocument] = useState<SigningDocument | null>(null);
    const [isSetupOpen, setIsSetupOpen] = useState(false);
    const [isStatusOpen, setIsStatusOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            toast({ title: t('invalidFileType'), description: t('uploadPdfDesc'), variant: "destructive" });
            return;
        }

        const hash = await generateFileHash(file);
        
        const newDocument: SigningDocument = {
            id: `doc-${Date.now()}`,
            name: file.name,
            file: file,
            context: 'Strategic Report',
            status: 'Draft',
            createdAt: new Date(),
            hash: hash,
            signers: [],
        };
        
        setDocuments(prev => [newDocument, ...prev]);
        toast({ title: t('documentUploaded'), description: t('documentReadyForSetup', { fileName: file.name }) });

        if(fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleSetupDocument = (doc: SigningDocument) => {
        setSelectedDocument(doc);
        setIsSetupOpen(true);
    };
    
    const handleUpdateDocument = (updatedDoc: SigningDocument) => {
        setDocuments(docs => docs.map(d => d.id === updatedDoc.id ? updatedDoc : d));
        if (updatedDoc.status === 'Out for Signature') {
            toast({ title: t('documentSent'), description: t('invitationsSent') });
        }
    };
    
    const handleDeleteDocument = (docId: string) => {
        if(window.confirm(t('confirmDeleteDocument'))) {
            setDocuments(docs => docs.find(d => d.id === docId && d.status !== 'Draft') 
                ? docs.map(d => d.id === docId ? { ...d, status: 'Rejected' } : d)
                : docs.filter(d => d.id !== docId)
            );
            toast({ title: t('documentDeleted') });
        }
    };
    
    const handleMockSign = (docId: string, signerId: string) => {
        setDocuments(docs => {
            const newDocs = docs.map(doc => {
                 if (doc.id === docId) {
                    const updatedSigners = doc.signers.map(signer => {
                        if (signer.id === signerId) {
                            return { ...signer, status: 'Signed' as 'Signed', signedAt: new Date() };
                        }
                        return signer;
                    });

                    const allSigned = updatedSigners.every(s => s.status === 'Signed');
                    const newStatus = allSigned ? 'Completed' : doc.status;

                    const updatedDoc = { ...doc, signers: updatedSigners, status: newStatus };
                    
                    if (selectedDocument?.id === docId) {
                       setSelectedDocument(updatedDoc);
                    }
                    
                    return updatedDoc;
                }
                return doc;
            });
            return newDocs;
        });
        toast({ title: t('documentSigned'), description: t('signatureRecorded') });
    };

    const handleViewStatus = (doc: SigningDocument) => {
        setSelectedDocument(doc);
        setIsStatusOpen(true);
    };
    
    const handleDownloadDocument = (doc: SigningDocument) => {
        const url = URL.createObjectURL(doc.file);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const getStatusText = (status: SigningDocument['status']) => {
        switch (status) {
            case 'Draft': return t('draft');
            case 'Out for Signature': return t('outForSignature');
            case 'Completed': return t('completed');
            case 'Rejected': return t('rejected');
            default: return status;
        }
    }


    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>{t('documentSigning')}</CardTitle>
                            <CardDescription>{t('documentSigningDesc')}</CardDescription>
                        </div>
                        <Button onClick={() => fileInputRef.current?.click()}>
                            <Upload className="mr-2 h-4 w-4" /> {t('uploadDocument')}
                        </Button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="application/pdf"
                            onChange={handleFileSelect}
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-96">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('document')}</TableHead>
                                    <TableHead>{t('status')}</TableHead>
                                    <TableHead>{t('signers')}</TableHead>
                                    <TableHead>{t('createdAt')}</TableHead>
                                    <TableHead className="text-right">{t('actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {documents.length > 0 ? documents.map(doc => (
                                    <TableRow key={doc.id}>
                                        <TableCell className="font-medium flex items-center gap-2">
                                            <FileText className="h-4 w-4 text-muted-foreground" />
                                            {doc.name}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={getStatusVariant(doc.status)}>{getStatusText(doc.status)}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex -space-x-2">
                                                <button
                                                    type="button"
                                                    className="flex items-center"
                                                    onClick={() => doc.signers.length > 0 && handleViewStatus(doc)}
                                                    disabled={doc.signers.length === 0}
                                                >
                                                    {doc.signers.slice(0, 3).map(signer => (
                                                        <div key={signer.id} className="h-6 w-6 rounded-full bg-secondary text-secondary-foreground text-xs flex items-center justify-center border-2 border-background" title={signer.name}>
                                                            {signer.name.charAt(0).toUpperCase() || <User className="h-3 w-3" />}
                                                        </div>
                                                    ))}
                                                    {doc.signers.length > 3 && (
                                                        <div className="h-6 w-6 rounded-full bg-muted text-muted-foreground text-xs flex items-center justify-center border-2 border-background">
                                                            +{doc.signers.length - 3}
                                                        </div>
                                                    )}
                                                </button>
                                            </div>
                                        </TableCell>
                                        <TableCell>{doc.createdAt.toLocaleDateString()}</TableCell>
                                        <TableCell className="text-right">
                                            {doc.status === 'Draft' ? (
                                                <Button variant="outline" size="sm" onClick={() => handleSetupDocument(doc)}>
                                                    {t('setupAndSend')}
                                                </Button>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                         <DropdownMenuItem onClick={() => handleViewStatus(doc)}>
                                                            <User className="mr-2 h-4 w-4" /> {t('viewSigners')}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleDownloadDocument(doc)}>
                                                            <Download className="mr-2 h-4 w-4" /> {t('download')}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleDeleteDocument(doc.id)} className="text-destructive">
                                                            <Trash2 className="mr-2 h-4 w-4" /> {t('delete')}
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                             )}
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            {t('noDocumentsUploaded')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>

            {selectedDocument && isSetupOpen && (
                <DocumentSetupDialog 
                    isOpen={isSetupOpen}
                    setIsOpen={setIsSetupOpen}
                    document={selectedDocument}
                    onSave={handleUpdateDocument}
                />
            )}
            
            {selectedDocument && isStatusOpen && (
                <SignerStatusDialog
                    isOpen={isStatusOpen}
                    setIsOpen={setIsStatusOpen}
                    document={selectedDocument}
                    onSignerUpdate={handleMockSign}
                />
            )}
        </>
    );
}
