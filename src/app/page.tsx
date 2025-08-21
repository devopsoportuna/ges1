
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Briefcase, LogIn, LifeBuoy, Languages } from "lucide-react";
import { useTranslation } from "@/contexts/language-context";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function Home() {
  const { t, language, setLanguage } = useTranslation();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
      <div className="absolute top-4 right-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <Languages className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setLanguage('en')} disabled={language === 'en'}>
              {t('english')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLanguage('es')} disabled={language === 'es'}>
              {t('spanish')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-col items-center text-center mb-12">
        <div className="p-4 bg-primary/20 rounded-full mb-4">
          <div className="p-3 bg-primary/50 rounded-full">
            <svg
              className="w-12 h-12 text-primary-foreground"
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
        </div>
        <h1 className="text-4xl md:text-5xl font-bold font-headline text-foreground">
          {t('welcomeToFinanceFlow')}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
          {t('platformDescription')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl">
        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LogIn className="text-accent" />
              {t('managerPortal')}
            </CardTitle>
            <CardDescription>
              {t('managerPortalDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
              <Link href="/login">{t('managerLogin')}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="text-primary" />
              {t('companyAdministration')}
            </CardTitle>
            <CardDescription>
              {t('adminDashboardDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/admin/login">{t('adminDashboard')}</Link>
            </Button>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LifeBuoy className="text-secondary" />
              {t('supportCenter')}
            </CardTitle>
            <CardDescription>
              {t('supportCenterDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" variant="secondary">
              <Link href="/support/login">{t('agentLogin')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
