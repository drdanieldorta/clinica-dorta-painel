import { Users, Activity, Database } from 'lucide-react';
import { StatsCard, type StatsCardAccent } from './stats-card';
import { cn } from '@/lib/utils';
import type { DashboardStats } from '@/lib/api/types';

export interface StatsGridProps {
  stats: DashboardStats;
  className?: string;
}

export function StatsGrid({ stats, className }: StatsGridProps) {
  const statCards: Array<{
    title: string;
    value: number;
    suffix: string;
    description: string;
    icon: typeof Users;
    growth?: number;
    decimalPlaces?: number;
    accent: StatsCardAccent;
  }> = [
    {
      title: 'Total de pacientes',
      value: stats.total_users.count,
      suffix: '',
      description: 'Pacientes cadastrados',
      icon: Users,
      growth: stats.total_users.weekly_growth,
      accent: 'cyan',
    },
    {
      title: 'Conexões ativas',
      value: stats.active_conn.count,
      suffix: '',
      description: 'Wearables conectados',
      icon: Activity,
      growth: stats.active_conn.weekly_growth,
      accent: 'magenta',
    },
    {
      title: 'Pontos de dados',
      value: stats.data_points.count / 1000,
      suffix: 'K',
      description: 'Dados de saúde coletados',
      icon: Database,
      decimalPlaces: 1,
      growth: stats.data_points.weekly_growth,
      accent: 'purple',
    },
  ];

  return (
    <div className={cn('grid gap-4 md:grid-cols-2 lg:grid-cols-3', className)}>
      {statCards.map((stat) => (
        <StatsCard
          key={stat.title}
          title={stat.title}
          value={stat.value}
          suffix={stat.suffix}
          description={stat.description}
          icon={stat.icon}
          growth={stat.growth}
          decimalPlaces={stat.decimalPlaces}
          accent={stat.accent}
        />
      ))}
    </div>
  );
}
