
"use client";

import type { Company } from '@/lib/types';

const initialMockCompanies: Company[] = [
  {
    id: "1",
    name: "Innovate Inc.",
    taxId: "123-456-789",
    logoUrl: "https://placehold.co/40x40.png",
    archived: false,
    projectLimit: 2,
    manager: { email: "manager@innovate.com", language: "en" },
  },
  {
    id: "2",
    name: "Solutions Corp.",
    taxId: "987-654-321",
    logoUrl: "https://placehold.co/40x40.png",
    archived: false,
    manager: { email: "manager@solutions.com", language: "es" },
  },
  {
    id: "3",
    name: "Archived Ventures",
    taxId: "555-555-555",
    logoUrl: "https://placehold.co/40x40.png",
    archived: true,
    manager: { email: "manager@archived.com", language: "en" },
  },
];


const COMPANIES_KEY = 'financeflow-companies';

const isServer = typeof window === 'undefined';

export const initializeCompanies = () => {
    if (isServer) return;
    if (!localStorage.getItem(COMPANIES_KEY)) {
        localStorage.setItem(COMPANIES_KEY, JSON.stringify(initialMockCompanies));
    }
};

export const getCompanies = (): Company[] => {
    if (isServer) return [];
    initializeCompanies();
    const data = localStorage.getItem(COMPANIES_KEY);
    return data ? JSON.parse(data) : [];
};

export const getCompanyById = (id: string): Company | undefined => {
    if (isServer) return undefined;
    const companies = getCompanies();
    return companies.find(c => c.id === id);
}

export const addCompany = (company: Omit<Company, 'id' | 'logoUrl' | 'archived'>) => {
    if (isServer) return;
    const companies = getCompanies();
    const newCompany: Company = {
        ...company,
        id: `comp-${Date.now()}`,
        logoUrl: "https://placehold.co/40x40.png",
        archived: false,
    }
    companies.push(newCompany);
    localStorage.setItem(COMPANIES_KEY, JSON.stringify(companies));
};

export const updateCompany = (updatedCompany: Company) => {
    if (isServer) return;
    let companies = getCompanies();
    companies = companies.map(c => c.id === updatedCompany.id ? updatedCompany : c);
    localStorage.setItem(COMPANIES_KEY, JSON.stringify(companies));
};

export const deleteCompany = (companyId: string) => {
    if (isServer) return;
    let companies = getCompanies();
    companies = companies.filter(c => c.id !== companyId);
    localStorage.setItem(COMPANIES_KEY, JSON.stringify(companies));
};
