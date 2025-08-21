
"use client";

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/language-context';
import { LayoutDashboard, FolderKanban, Settings, ChevronsLeft, ChevronsRight, LifeBuoy, History } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, labelKey: 'dashboard' },
  { href: '/dashboard/projects', icon: FolderKanban, labelKey: 'projects' },
  { href: '/dashboard/support', icon: LifeBuoy, labelKey: 'support' },
  { href: '/dashboard/audit', icon: History, labelKey: 'audit' },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { state, toggleSidebar } = useSidebar();
  
  const isActive = (href: string) => {
    if (href === '/dashboard' && !pathname.startsWith('/dashboard/projects') && !pathname.startsWith('/dashboard/support') && !pathname.startsWith('/dashboard/audit')) return true;
    if (href !== '/dashboard' && pathname.startsWith(href)) return true;
    return false;
  };
  
  return (
    <>
      <SidebarHeader>
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-2">
            <div className="p-1.5 bg-primary/20 rounded-lg">
                <svg
                  className="w-6 h-6 text-primary-foreground"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12.87 6.09C12.48 6.09 12.11 6.22 11.83 6.45L8.25 9.43C7.79 9.81 7.82 10.5 8.31 10.84C8.8 11.18 9.49 11.08 9.85 10.61L11.23 9.13V15.75C11.23 16.3 11.68 16.75 12.23 16.75C12.78 16.75 13.23 16.3 13.23 15.75V9.13L14.61 10.61C14.97 11.08 15.66 11.18 16.15 10.84C16.64 10.5 16.67 9.81 16.21 9.43L12.63 6.45C12.35 6.22 12.12 6.09 12.87 6.09Z"
                  />
                </svg>
            </div>
            <span className="font-bold text-lg font-headline">FinanceFlow</span>
           </div>
          <SidebarTrigger className="hidden md:flex" />
        </div>
      </SidebarHeader>

      <SidebarContent className="p-2">
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.labelKey}>
              <SidebarMenuButton
                asChild
                isActive={isActive(item.href)}
                tooltip={{ children: t(item.labelKey as any) }}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{t(item.labelKey as any)}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-2 hidden md:block">
        <Button variant="ghost" className="w-full justify-start gap-2" onClick={toggleSidebar}>
            {state === 'expanded' ? <ChevronsLeft /> : <ChevronsRight />}
            <span className={state === 'collapsed' ? 'hidden' : ''}>Collapse</span>
        </Button>
      </SidebarFooter>
    </>
  );
}

// Override /dashboard/projects to redirect to /dashboard
export const
  dynamic = 'force-dynamic';

export const revalidate = 0;
