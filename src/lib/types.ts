


export interface Company {
  id: string;
  name: string;
  taxId: string;
  logoUrl: string;
  archived: boolean;
  projectLimit?: number;
  manager: {
    email: string;
    language: "en" | "es";
  };
}

export type UserRole = 
  | 'director' 
  | 'financial_operator' 
  | 'operational_operator' 
  | 'external' 
  | 'validator';

export interface ProjectUser {
  email: string;
  role: UserRole;
  password?: string;
}

export interface Project {
  id: string;
  companyId: string;
  name: string;
  address: string;
  department: string;
  users: ProjectUser[];
  archived: boolean;
  scheduleViewType?: 'daily' | 'weekly' | 'monthly';
}

export interface FinancialRecord {
  id:string;
  direction: string;
  projectName: string;
  objective: string;
  levels: string[];
  budgetLine: string;
  value: number;
  registrationDate: string;
  relationDate: string;
  payingAccount: string;
  status: string;
  associatedDisbursement: string;
  allocationPercentage: string;
  comment: string;
  fileUrl?: string;
  fileMetadata?: any;
  validationStatus: 'validated' | 'invalidated' | 'none';
  signature: string | null;
}


export interface User {
  id: string;
  name: string;
  email: string;
  role: "manager" | "operational" | "external";
}

export type TableHeadings = {
  objective: string;
  level1: string;
  level2: string;
  level3: string;
  budgetLine: string;
};

export interface OperationalActivity {
  id:string;
  objective: string;
  levels: string[];
  unit: string;
  startDate: Date;
  endDate: Date;
  trafficLightThresholds?: TrafficLightThresholds;
}

export interface CriticalPathPair {
  fromId: string;
  toId: string;
}

// Strategic Module Types
export interface StrategicActivity {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'on-hold';
  responsible: string;
  dependencies: string[];
  attachments: File[];
  position: { x: number; y: number };
}

export interface DynamicField {
  id: string;
  title: string;
  description: string;
}

export interface CalendarEvent {
  id: string;
  date: Date;
  title: string;
  description: string;
}

export interface InvalidatedRecord {
  moduleId: 'Financial' | 'Operational';
  recordId: string;
  invalidatedBy: string; // user email
  timestamp: string;
  details: string; // summary of the record that was invalidated
  signature: string;
}

// Document Signing Types
export interface DocumentSigner {
    id: string;
    name: string;
    email: string;
    idNumber: string;
    status: 'Pending' | 'Signed' | 'Rejected';
    signedAt?: Date;
}

export interface SigningDocument {
    id: string;
    name: string;
    file: File;
    context: string;
    status: 'Draft' | 'Out for Signature' | 'Completed' | 'Rejected';
    createdAt: Date;
    hash: string;
    signers: DocumentSigner[];
}


// Support Center Types
export type TicketStatus = 'Open' | 'In Process' | 'Resolved' | 'Closed';
export type TicketRequestType = 'Technical Issue' | 'Billing Inquiry' | 'General Question';

export interface SupportTicket {
  id: string;
  companyName: string;
  projectName: string;
  requestType: TicketRequestType;
  subject: string;
  description: string;
  status: TicketStatus;
  createdAt: Date;
  createdBy: string; // manager email
  assignedAgentId?: string;
  attachments: { name: string; url: string }[];
}

export interface TicketComment {
  id: string;
  authorId: string; // agent or manager email
  authorName: string;
  text: string;
  createdAt: Date;
}

export interface SupportAgent {
    id: string;
    name: string;
    email: string;
}

// Audit Module Types
export type AuditAction = 'create' | 'update' | 'delete' | 'archive' | 'validate' | 'invalidate';
export type AuditModule = 'Financial' | 'Operational' | 'Strategic' | 'Project' | 'User';

export type AuditLogDetail = string | {
    key: string;
    params?: Record<string, string | number>;
};

export interface AuditLog {
  id: string;
  timestamp: Date;
  user: string; // email of the user who performed the action
  module: AuditModule;
  action: AuditAction;
  recordId: string; // ID of the record that was changed
  details: AuditLogDetail; // Human-readable description of the change
}


// Settings Types
export interface TrafficLightThresholds {
  red: { upper: number | '' };
  yellow: { lower: number | '', upper: number | '' };
  green: { lower: number | '' };
}
