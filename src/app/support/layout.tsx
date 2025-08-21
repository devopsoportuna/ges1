
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogOut, LifeBuoy, Languages } from "lucide-react";
import { useTranslation } from "@/contexts/language-context";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function SupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { language, setLanguage, t } = useTranslation();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold font-headline">
              {t('supportCenter')}
            </h1>
          </div>
          <div className="flex items-center gap-2">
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
            <Button variant="outline" asChild>
              <Link href="/">
                <LogOut className="mr-2 h-4 w-4" />
                {t('logout')}
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto p-4 sm:p-6 md:p-8">{children}</main>
    </div>
  );
}
