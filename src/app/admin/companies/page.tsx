
"use client";

import { CompanyList } from "@/components/admin/company-list";
import { AgentManagement } from "@/components/admin/agent-management";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building, Users } from "lucide-react";
import { useTranslation } from "@/contexts/language-context";

export default function AdminCompaniesPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight font-headline">{t('companyAdministration')}</h2>
        <p className="text-muted-foreground">
          {t('companyAdminDesc')}
        </p>
      </div>
      <Tabs defaultValue="companies" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="companies">
                  <Building className="mr-2 h-4 w-4" />
                  {t('companies')}
              </TabsTrigger>
              <TabsTrigger value="agents">
                  <Users className="mr-2 h-4 w-4" />
                  {t('supportAgents')}
              </TabsTrigger>
          </TabsList>
          <TabsContent value="companies" className="mt-6">
             <CompanyList />
          </TabsContent>
          <TabsContent value="agents" className="mt-6">
            <AgentManagement />
          </TabsContent>
      </Tabs>
    </div>
  );
}
