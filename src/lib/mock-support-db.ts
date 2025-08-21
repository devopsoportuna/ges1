
"use client";

import type { SupportTicket, SupportAgent, TicketComment } from '@/lib/types';

const initialMockAgents: SupportAgent[] = [
    { id: 'agent-1', name: 'Alice', email: 'alice@financeflow.com' },
    { id: 'agent-2', name: 'Bob', email: 'bob@financeflow.com' },
];

const initialMockTickets: SupportTicket[] = [
    { id: 'TKT-001', companyName: 'Innovate Inc.', projectName: 'Q1 Marketing Campaign', requestType: 'Technical Issue', subject: 'Cannot access operational module', description: 'When I try to open the operational module for my Q1 project, I get a blank screen. I have tried clearing my cache and using a different browser, but the issue persists. Please advise.', status: 'Open', createdAt: new Date(Date.now() - 3600000), createdBy: 'manager@innovate.com', attachments: [{name: 'screenshot-error.png', url: '#'}] },
    { id: 'TKT-002', companyName: 'Solutions Corp.', projectName: 'New Website Launch', requestType: 'Billing Inquiry', subject: 'Question about last invoice', description: 'Could you please clarify the "Service Adjustment" charge on invoice #INV-5822?', status: 'In Process', createdAt: new Date(Date.now() - 86400000), createdBy: 'manager@solutions.com', assignedAgentId: 'agent-1', attachments: [] },
    { id: 'TKT-003', companyName: 'Innovate Inc.', projectName: 'Infrastructure Upgrade', requestType: 'General Question', subject: 'How to add a new user?', description: '...', status: 'Resolved', createdAt: new Date(Date.now() - 172800000), createdBy: 'manager@innovate.com', assignedAgentId: 'agent-2', attachments: [] },
];

const initialMockComments: Record<string, TicketComment[]> = {
    'TKT-002': [
        { id: 'com-1', authorId: 'agent-1', authorName: 'Alice', text: 'Looking into this for you now. I will check with the billing department and get back to you shortly.', createdAt: new Date(Date.now() - 82800000) },
    ]
};

const TICKETS_KEY = 'financeflow-support-tickets';
const COMMENTS_KEY = 'financeflow-support-comments';
const AGENTS_KEY = 'financeflow-support-agents';

const isServer = typeof window === 'undefined';

// We need to handle date serialization/deserialization with JSON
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

export const initializeData = () => {
    if (isServer) return;
    if (!localStorage.getItem(TICKETS_KEY)) {
        localStorage.setItem(TICKETS_KEY, JSON.stringify(initialMockTickets, jsonDateReplacer));
    }
    if (!localStorage.getItem(COMMENTS_KEY)) {
        localStorage.setItem(COMMENTS_KEY, JSON.stringify(initialMockComments, jsonDateReplacer));
    }
    if (!localStorage.getItem(AGENTS_KEY)) {
        localStorage.setItem(AGENTS_KEY, JSON.stringify(initialMockAgents));
    }
};

// Agent Management
export const getAgents = (): SupportAgent[] => {
    if (isServer) return [];
    const data = localStorage.getItem(AGENTS_KEY);
    return data ? JSON.parse(data) : [];
};

export const addAgent = (agent: SupportAgent) => {
    if (isServer) return;
    const agents = getAgents();
    agents.push(agent);
    localStorage.setItem(AGENTS_KEY, JSON.stringify(agents));
    window.dispatchEvent(new Event('storage'));
};

export const updateAgent = (updatedAgent: SupportAgent) => {
    if (isServer) return;
    let agents = getAgents();
    agents = agents.map(a => a.id === updatedAgent.id ? updatedAgent : a);
    localStorage.setItem(AGENTS_KEY, JSON.stringify(agents));
    window.dispatchEvent(new Event('storage'));
};

export const deleteAgent = (agentId: string) => {
    if (isServer) return;
    let agents = getAgents();
    agents = agents.filter(a => a.id !== agentId);
    localStorage.setItem(AGENTS_KEY, JSON.stringify(agents));
    window.dispatchEvent(new Event('storage'));
};


// Ticket Management
export const getAllTickets = (): SupportTicket[] => {
    if (isServer) return [];
    const data = localStorage.getItem(TICKETS_KEY);
    return data ? JSON.parse(data, jsonDateReviver) : [];
};

export const getTicketById = (id: string): SupportTicket | undefined => {
    if (isServer) return undefined;
    const tickets = getAllTickets();
    return tickets.find(t => t.id === id);
}

export const updateTicket = (updatedTicket: SupportTicket) => {
    if (isServer) return;
    let tickets = getAllTickets();
    tickets = tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t);
    localStorage.setItem(TICKETS_KEY, JSON.stringify(tickets, jsonDateReplacer));
    // Manually dispatch a storage event to notify other open tabs.
    window.dispatchEvent(new Event('storage'));
}

export const getCommentsByTicketId = (ticketId: string): TicketComment[] => {
    if (isServer) return [];
    const data = localStorage.getItem(COMMENTS_KEY);
    const allComments = data ? JSON.parse(data, jsonDateReviver) : {};
    return allComments[ticketId] || [];
}

export const addCommentToTicket = (ticketId: string, comment: TicketComment) => {
    if (isServer) return;
    const data = localStorage.getItem(COMMENTS_KEY);
    let allComments = data ? JSON.parse(data, jsonDateReviver) : {};
    if (!allComments[ticketId]) {
        allComments[ticketId] = [];
    }
    allComments[ticketId].push(comment);
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(allComments, jsonDateReplacer));
    window.dispatchEvent(new Event('storage'));
}
