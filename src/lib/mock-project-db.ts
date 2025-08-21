
"use client";

import type { Project } from '@/lib/types';

const initialMockProjects: Project[] = [
    { id: "proj-1", companyId: "1", name: "Q1 Marketing Campaign", department: "Marketing", address: "Online", users: [{ email: 'director@innovate.com', role: 'director'}, {email: 'op@innovate.com', role: 'operational_operator'}], archived: false },
    { id: "proj-2", companyId: "1", name: "New Website Launch", department: "IT", address: "Digital", users: [{ email: 'director@solutions.com', role: 'director' }], archived: false, scheduleViewType: 'weekly' },
    { id: "proj-3", companyId: "2", name: "Infrastructure Upgrade", department: "Operations", address: "HQ", users: [], archived: true },
];

const PROJECTS_KEY = 'financeflow-projects';

const isServer = typeof window === 'undefined';

// We need to handle date serialization/deserialization with JSON if dates were used
const jsonDateReplacer = (key: any, value: any) => {
    if (value instanceof Date) {
        return { __dataType: 'Date', value: value.toISOString() };
    }
    return value;
};

const jsonDateReviver = (key: any, value: any) => {
    if (value && value.__dataType === 'Date') {
        return new Date(value.value);
    }
    return value;
};

export const initializeProjects = () => {
    if (isServer) return;
    if (!localStorage.getItem(PROJECTS_KEY)) {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(initialMockProjects, jsonDateReplacer));
    }
};

export const getProjects = (): Project[] => {
    if (isServer) return [];
    initializeProjects(); // Ensure data is initialized
    const data = localStorage.getItem(PROJECTS_KEY);
    return data ? JSON.parse(data, jsonDateReviver) : [];
};

export const getProjectById = (id: string): Project | undefined => {
    if (isServer) return undefined;
    const projects = getProjects();
    return projects.find(p => p.id === id);
}

export const addProject = (project: Project) => {
    if (isServer) return;
    const projects = getProjects();
    projects.unshift(project); // Add to the beginning of the list
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects, jsonDateReplacer));
    window.dispatchEvent(new Event('storage'));
};


export const updateProject = (updatedProject: Project) => {
    if (isServer) return;
    let projects = getProjects();
    projects = projects.map(p => p.id === updatedProject.id ? updatedProject : p);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects, jsonDateReplacer));
    window.dispatchEvent(new Event('storage'));
};

export const deleteProject = (projectId: string) => {
    if (isServer) return;
    let projects = getProjects();
    projects = projects.filter(p => p.id !== projectId);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects, jsonDateReplacer));
    window.dispatchEvent(new Event('storage'));
};
