import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { CredentialsTab } from './settings/-credentials-tab';
import { ProvidersTab } from './settings/-providers-tab';
import { PrioritiesTab } from './settings/-priorities-tab';
import { TeamTab } from './settings/-team-tab';
import { DataLifecycleTab } from './settings/-data-lifecycle-tab';
import { SecurityTab } from './settings/-security-tab';
import { SeedDataTab } from './settings/-seed-data-tab';

export const Route = createFileRoute('/_authenticated/settings')({
  component: SettingsPage,
});

interface TabConfig {
  id: string;
  label: string;
  component: React.ComponentType;
}

const tabs: TabConfig[] = [
  {
    id: 'credentials',
    label: 'Credenciais',
    component: CredentialsTab,
  },
  {
    id: 'providers',
    label: 'Provedores',
    component: ProvidersTab,
  },
  {
    id: 'priorities',
    label: 'Prioridades',
    component: PrioritiesTab,
  },
  {
    id: 'data-lifecycle',
    label: 'Ciclo de vida dos dados',
    component: DataLifecycleTab,
  },
  {
    id: 'team',
    label: 'Equipe',
    component: TeamTab,
  },
  {
    id: 'security',
    label: 'Segurança',
    component: SecurityTab,
  },
  {
    id: 'seed-data',
    label: 'Dados de exemplo',
    component: SeedDataTab,
  },
];

function SettingsPage() {
  const [activeTab, setActiveTab] = useState(tabs[0].id);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <PageHeader
        title="Configurações"
        description="Gerencie suas configurações e preferências"
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="border border-border/60 bg-card/40 backdrop-blur-xl">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent
            key={tab.id}
            value={tab.id}
            className="mt-6 focus-visible:outline-none"
          >
            <tab.component />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
