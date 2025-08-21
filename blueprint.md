# **App Name**: FinanceFlow

## Core Features:

- Company & Manager Module: Separate Company & Manager module with company registration and manager account generation.
- Manager Login: Manager login with email, password, and company name validation using Firebase Auth multitenancy.
- Company Dashboard: Company dashboard with a paginated view of projects, creation/deletion/archiving capabilities, and user role assignment.
- Configurable Tables: Configurable Tables module for renaming headings of each record level, including percentage fields.
- Financial Submodule: Financial submodule replicating the provided base code for forms, table modals, and execution dashboard.
- File Management: File upload/view functionality using Cloud Storage, with metadata and URLs stored in Firestore.
- Multilingual Support: Full multilingual support (Spanish / English) using react-i18next for all UI elements and dynamic messages.

## Style Guidelines:

- Primary color: Soft teal (#79D6C7), providing a sense of calmness and sophistication suitable for financial applications.
- Background color: Light gray (#F5F7FA), ensuring readability and a clean interface.
- Accent color: Coral (#FF7F50), used sparingly for key CTAs to draw attention without overwhelming the user.
- Body font: 'PT Sans', a modern, readable sans-serif font suitable for both headings and body text.
- Code font: 'Source Code Pro' for displaying code snippets.
- Minimalist icons with a consistent stroke weight, using the accent color for active states.
- Clean and well-spaced layout, leveraging Tailwind's grid system to ensure responsiveness and clarity.
- Subtle transitions and animations for loading states and UI updates, enhancing user experience without being distracting.