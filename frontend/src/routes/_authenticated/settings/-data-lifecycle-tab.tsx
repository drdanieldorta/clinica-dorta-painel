import { useState, useEffect, useMemo } from 'react';
import {
  useArchivalSettings,
  useUpdateArchivalSettings,
  useTriggerArchival,
} from '@/hooks/api/use-archival';
import {
  Loader2,
  CheckCircle2,
  Archive,
  Trash2,
  HardDrive,
  Play,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import { EarlyAccessBanner } from '@/components/ui/early-access-banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import type { StorageEstimate } from '@/lib/api/services/archival.service';

export function DataLifecycleTab() {
  const { data, isLoading, error, refetch } = useArchivalSettings();
  const updateMutation = useUpdateArchivalSettings();
  const triggerMutation = useTriggerArchival();

  const [archiveEnabled, setArchiveEnabled] = useState(false);
  const [archiveDays, setArchiveDays] = useState<string>('90');
  const [deleteEnabled, setDeleteEnabled] = useState(false);
  const [deleteDays, setDeleteDays] = useState<string>('365');

  useEffect(() => {
    if (data) {
      const s = data.settings;
      setArchiveEnabled(s.archive_after_days !== null);
      setArchiveDays(s.archive_after_days?.toString() ?? '90');
      setDeleteEnabled(s.delete_after_days !== null);
      setDeleteDays(s.delete_after_days?.toString() ?? '365');
    }
  }, [data]);

  const hasChanges = useMemo(() => {
    if (!data) return false;
    const s = data.settings;
    const newArchive = archiveEnabled ? parseInt(archiveDays) || null : null;
    const newDelete = deleteEnabled ? parseInt(deleteDays) || null : null;
    return (
      newArchive !== s.archive_after_days || newDelete !== s.delete_after_days
    );
  }, [data, archiveEnabled, archiveDays, deleteEnabled, deleteDays]);

  const validationError = useMemo(() => {
    if (
      archiveEnabled &&
      (isNaN(parseInt(archiveDays)) || parseInt(archiveDays) < 1)
    ) {
      return 'Os dias de arquivamento devem ser no mínimo 1';
    }
    if (
      deleteEnabled &&
      (isNaN(parseInt(deleteDays)) || parseInt(deleteDays) < 1)
    ) {
      return 'Os dias de exclusão devem ser no mínimo 1';
    }
    return null;
  }, [archiveEnabled, archiveDays, deleteEnabled, deleteDays]);

  const policyWarning = useMemo(() => {
    if (archiveEnabled && deleteEnabled) {
      const a = parseInt(archiveDays);
      const d = parseInt(deleteDays);
      if (!isNaN(a) && !isNaN(d) && d <= a) {
        return `A retenção (${d}d) ocorre antes do arquivamento (${a}d) — os dados serão excluídos antes de poderem ser arquivados. Com esta configuração, o arquivamento fica efetivamente desativado.`;
      }
    }
    return null;
  }, [archiveEnabled, archiveDays, deleteEnabled, deleteDays]);

  const handleSave = async () => {
    if (validationError) return;
    const newArchive = archiveEnabled ? parseInt(archiveDays) : null;
    const newDelete = deleteEnabled ? parseInt(deleteDays) : null;
    await updateMutation.mutateAsync({
      archive_after_days: newArchive,
      delete_after_days: newDelete,
    });
  };

  const handleRunNow = async () => {
    if (hasChanges && !validationError) {
      // Auto-save any pending changes before running
      await handleSave();
    }
    // Only proceed if no validation errors (handleSave would have returned early)
    if (!validationError) {
      triggerMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-12">
        <div className="flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-12 text-center">
        <p className="text-muted-foreground mb-4">
          Falha ao carregar as configurações de arquivamento
        </p>
        <Button variant="outline" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  const storage = data?.storage;

  return (
    <div className="space-y-6">
      <EarlyAccessBanner />
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-medium text-foreground">
            Ciclo de vida dos dados
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Configure políticas de arquivamento e retenção para dados de séries temporais
          </p>
        </div>
        <div className="flex gap-2">
          {hasChanges && (
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending || !!validationError}
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Salvar alterações
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Storage Overview */}
      {storage && (
        <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border/60 flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-medium text-foreground">
              Visão geral do armazenamento
            </h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StorageStat
                label="Dados ativos (data_point_series)"
                value={storage.live_total_pretty}
                sub={`${storage.live_row_count.toLocaleString()} linhas`}
                detail={`${storage.live_data_pretty} + ${storage.live_index_pretty} índices`}
              />
              <StorageStat
                label="Dados arquivados"
                value={storage.archive_total_pretty}
                sub={`${storage.archive_row_count.toLocaleString()} linhas`}
                detail={`${storage.archive_data_pretty} + ${storage.archive_index_pretty} índices`}
              />
              <StorageStat
                label="Outras tabelas"
                value={storage.other_tables_pretty}
              />
              <StorageStat
                label="Banco de dados total"
                value={storage.total_pretty}
                highlight
              />
            </div>
          </div>
        </div>
      )}

      {/* Growth Projection */}
      {storage && (
        <GrowthProjection
          storage={storage}
          archiveEnabled={archiveEnabled}
          archiveDays={Number(archiveDays)}
          deleteEnabled={deleteEnabled}
          deleteDays={Number(deleteDays)}
        />
      )}

      {/* Archival Settings */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/60 flex items-center gap-2">
          <Archive className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-medium text-foreground">
            Política de arquivamento
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Quando ativado, os dados de séries temporais por amostra mais antigos
            que o limite configurado são agregados em resumos diários. Isso reduz
            drasticamente o armazenamento, preservando a precisão dos agregados.
          </p>

          <div className="flex items-center justify-between">
            <Label htmlFor="archive-toggle" className="text-foreground">
              Ativar arquivamento
            </Label>
            <Switch
              id="archive-toggle"
              checked={archiveEnabled}
              onCheckedChange={setArchiveEnabled}
            />
          </div>

          {archiveEnabled && (
            <div className="flex items-center gap-3">
              <Label
                htmlFor="archive-days"
                className="text-muted-foreground whitespace-nowrap"
              >
                Arquivar dados mais antigos que
              </Label>
              <Input
                id="archive-days"
                type="number"
                min={1}
                max={3650}
                value={archiveDays}
                onChange={(e) => setArchiveDays(e.target.value)}
                className="w-24"
              />
              <span className="text-muted-foreground text-sm">dias</span>
            </div>
          )}
        </div>
      </div>

      {/* Retention / Deletion Settings */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/60 flex items-center gap-2">
          <Trash2 className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-medium text-foreground">
            Política de retenção
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Quando ativado, os dados mais antigos que o limite configurado são
            excluídos permanentemente. Sem arquivamento, as linhas são excluídas
            diretamente da tabela ativa. Com arquivamento, apenas os agregados
            arquivados são excluídos. Esta ação é irreversível.
          </p>

          <div className="flex items-center justify-between">
            <Label htmlFor="delete-toggle" className="text-foreground">
              Ativar exclusão automática
            </Label>
            <Switch
              id="delete-toggle"
              checked={deleteEnabled}
              onCheckedChange={setDeleteEnabled}
            />
          </div>

          {deleteEnabled && (
            <div className="flex items-center gap-3">
              <Label
                htmlFor="delete-days"
                className="text-muted-foreground whitespace-nowrap"
              >
                Excluir dados mais antigos que
              </Label>
              <Input
                id="delete-days"
                type="number"
                min={1}
                max={7300}
                value={deleteDays}
                onChange={(e) => setDeleteDays(e.target.value)}
                className="w-24"
              />
              <span className="text-muted-foreground text-sm">dias</span>
            </div>
          )}
        </div>
      </div>

      {/* Policy Warning */}
      {policyWarning && (
        <div className="flex items-center gap-2 text-[hsl(var(--warning-muted))] bg-[hsl(var(--warning-muted)/0.1)] border border-[hsl(var(--warning-muted)/0.2)] rounded-lg px-4 py-3 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {policyWarning}
        </div>
      )}

      {/* Validation Error */}
      {validationError && (
        <div className="flex items-center gap-2 text-[hsl(var(--warning-muted))] bg-[hsl(var(--warning-muted)/0.1)] border border-[hsl(var(--warning-muted)/0.2)] rounded-lg px-4 py-3 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {validationError}
        </div>
      )}

      {/* Manual Trigger */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/60 flex items-center gap-2">
          <Play className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-medium text-foreground">
            Execução manual
          </h3>
        </div>
        <div className="p-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Execute a rotina de arquivamento e retenção imediatamente, em vez de
            aguardar o agendamento diário.
          </p>
          <Button
            variant="outline"
            onClick={handleRunNow}
            disabled={triggerMutation.isPending || updateMutation.isPending}
          >
            {triggerMutation.isPending || updateMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Executar agora
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function StorageStat({
  label,
  value,
  sub,
  detail,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  detail?: string;
  highlight?: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex items-baseline gap-1.5 flex-wrap">
        <p
          className={`text-lg font-medium ${highlight ? 'text-blue-400' : 'text-foreground'}`}
        >
          {value}
        </p>
        {detail && (
          <p className="text-[10px] text-muted-foreground/70">({detail})</p>
        )}
      </div>
      {sub && <p className="text-xs text-muted-foreground/70">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Growth Projection
// ---------------------------------------------------------------------------

const PROJECTION_MONTHS = 18;
const DAYS_PER_MONTH = 30;

// Volume compression: 1 day of archive ≈ 1/500 of 1 day of raw samples.
// Raw = ~1440 samples/day (1-min resolution) → archive = 1 row/day per series.
const VOLUME_COMPRESSION = 0.002;

const GROWTH_CONFIG = {
  bounded: {
    label: 'O(1) — Limitado',
    color: 'text-[hsl(var(--success-muted))]',
    bg: 'bg-[hsl(var(--success-muted)/0.1)] border-[hsl(var(--success-muted)/0.2)]',
    chartColor: '#34d399',
    description:
      'O armazenamento é limitado. Os dados antigos são excluídos após a janela de retenção e o tamanho total se estabiliza.',
  },
  linear_efficient: {
    label: 'O(n) — Linear (eficiente)',
    color: 'text-[hsl(var(--warning-muted))]',
    bg: 'bg-[hsl(var(--warning-muted)/0.1)] border-[hsl(var(--warning-muted)/0.2)]',
    chartColor: '#fbbf24',
    description:
      'Os dados ativos são limitados pela janela de arquivamento. Os agregados diários acumulam indefinidamente a ~1/500 da taxa bruta.',
  },
  linear: {
    label: 'O(n) — Linear',
    color: 'text-[hsl(var(--destructive-muted))]',
    bg: 'bg-[hsl(var(--destructive-muted)/0.1)] border-[hsl(var(--destructive-muted)/0.2)]',
    chartColor: '#f87171',
    description:
      'Todas as amostras brutas são mantidas para sempre. O armazenamento cresce linearmente com o tempo e os dispositivos conectados.',
  },
} as const;

type GrowthClass = keyof typeof GROWTH_CONFIG;

/**
 * Day-by-day simulation of storage growth.
 *
 * Policies are independent:
 *  - Archival only → live capped at archiveDays, excess compressed into archive.
 *  - Retention only → live capped at deleteDays (rows deleted, no archive).
 *  - Both (archive < delete) → live capped at archiveDays, archive capped
 *    at (deleteDays − archiveDays).
 *  - Both (delete ≤ archive) → archival ineffective, behaves as retention-only.
 */
function computeProjection(
  archiveEnabled: boolean,
  archiveDays: number,
  deleteEnabled: boolean,
  deleteDays: number,
  liveTotalBytes: number,
  liveRows: number,
  archiveTotalBytes: number,
  liveDataSpanDays: number
): { month: number; storage: number }[] {
  if (liveRows === 0) {
    return Array.from({ length: PROJECTION_MONTHS + 1 }, (_, m) => ({
      month: m,
      storage: liveTotalBytes + archiveTotalBytes,
    }));
  }

  const archivalEffective =
    archiveEnabled &&
    archiveDays > 0 &&
    (!deleteEnabled || deleteDays > archiveDays);

  const spanDays = Math.max(liveDataSpanDays, 1);
  const dailyRawBytes = liveTotalBytes / spanDays;
  const dailyArchiveBytes = dailyRawBytes * VOLUME_COMPRESSION;

  let liveBytes = liveTotalBytes;
  let archiveBytes = archiveTotalBytes;
  const totalDays = PROJECTION_MONTHS * DAYS_PER_MONTH;
  const points: { month: number; storage: number }[] = [];

  for (let day = 0; day <= totalDays; day++) {
    if (day % DAYS_PER_MONTH === 0) {
      points.push({
        month: day / DAYS_PER_MONTH,
        storage: Math.round(liveBytes + archiveBytes),
      });
    }

    liveBytes += dailyRawBytes;

    if (archivalEffective) {
      const liveCap = archiveDays * dailyRawBytes;
      if (liveBytes > liveCap) {
        const excess = liveBytes - liveCap;
        liveBytes = liveCap;
        archiveBytes += excess * VOLUME_COMPRESSION;
      }

      if (deleteEnabled && deleteDays > archiveDays) {
        const archiveWindowDays = deleteDays - archiveDays;
        const archiveCap = archiveWindowDays * dailyArchiveBytes;
        if (archiveBytes > archiveCap) {
          archiveBytes = archiveCap;
        }
      }
    } else if (deleteEnabled && deleteDays > 0) {
      const liveCap = deleteDays * dailyRawBytes;
      if (liveBytes > liveCap) {
        liveBytes = liveCap;
      }
    }
  }

  return points;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024));
  const idx = Math.min(i, units.length - 1);
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function GrowthProjection({
  storage,
  archiveEnabled,
  archiveDays,
  deleteEnabled,
  deleteDays,
}: {
  storage: StorageEstimate;
  archiveEnabled: boolean;
  archiveDays: number;
  deleteEnabled: boolean;
  deleteDays: number;
}) {
  const archiveInvalid =
    archiveEnabled && (!Number.isFinite(archiveDays) || archiveDays <= 0);
  const deleteInvalid =
    deleteEnabled && (!Number.isFinite(deleteDays) || deleteDays <= 0);

  if (archiveInvalid || deleteInvalid) {
    return (
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden min-h-[200px] flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>Configuração inválida</p>
          <p className="text-xs mt-1">
            Informe uma duração válida em dias ({archiveInvalid && 'Arquivamento'}
            {archiveInvalid && deleteInvalid && ' e '}
            {deleteInvalid && 'Retenção'})
          </p>
        </div>
      </div>
    );
  }

  const archivalEffective =
    archiveEnabled &&
    archiveDays > 0 &&
    (!deleteEnabled || deleteDays > archiveDays);

  const growthClass: GrowthClass = useMemo(() => {
    if (deleteEnabled) return 'bounded';
    if (archiveEnabled) return 'linear_efficient';
    return 'linear';
  }, [archiveEnabled, deleteEnabled]);

  const cfg = GROWTH_CONFIG[growthClass];

  const liveTotalBytes = storage.live_data_bytes + storage.live_index_bytes;
  const spanDays = Math.max(storage.live_data_span_days, 1);

  const dailyRawEstimate = useMemo(() => {
    if (storage.live_row_count === 0) return 0;
    return liveTotalBytes / spanDays;
  }, [storage.live_row_count, liveTotalBytes, spanDays]);

  const chartData = useMemo(
    () =>
      computeProjection(
        archiveEnabled,
        archiveDays,
        deleteEnabled,
        deleteDays,
        liveTotalBytes,
        storage.live_row_count,
        storage.archive_data_bytes + storage.archive_index_bytes,
        storage.live_data_span_days
      ),
    [
      archiveEnabled,
      archiveDays,
      deleteEnabled,
      deleteDays,
      liveTotalBytes,
      storage.live_row_count,
      storage.archive_data_bytes,
      storage.archive_index_bytes,
      storage.live_data_span_days,
    ]
  );

  return (
    <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-medium text-foreground">
            Projeção de crescimento
          </h3>
        </div>
        <span
          className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-full border ${cfg.bg} ${cfg.color}`}
        >
          {cfg.label}
        </span>
      </div>

      <div className="p-6 space-y-4">
        <p className="text-sm text-muted-foreground">{cfg.description}</p>

        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 5, right: 10, left: 10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={cfg.chartColor}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={cfg.chartColor}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272a"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                stroke="#52525b"
                tick={{ fill: '#71717a', fontSize: 11 }}
                tickFormatter={(m: number) => `${m}m`}
              />
              <YAxis
                stroke="#52525b"
                tick={{ fill: '#71717a', fontSize: 11 }}
                tickFormatter={(v: number) => formatBytes(v)}
                width={60}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  border: '1px solid #3f3f46',
                  borderRadius: '8px',
                  fontSize: 12,
                }}
                labelFormatter={(m) =>
                  `Mês ${Number(m)} (dia ${Number(m) * 30})`
                }
                formatter={(v) => [
                  formatBytes(Number(v ?? 0)),
                  'Tamanho estimado',
                ]}
              />
              <Area
                type="monotone"
                dataKey="storage"
                stroke={cfg.chartColor}
                strokeWidth={2}
                fill="url(#growthGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground/70">
          {storage.live_row_count > 0 ? (
            <p>
              Estimativa de ingestão diária:{' '}
              <strong className="text-muted-foreground">
                ~{formatBytes(dailyRawEstimate)}/dia
              </strong>{' '}
              = tabela ativa ({formatBytes(liveTotalBytes)}) ÷ {spanDays} dias de
              dados.
              {archivalEffective &&
                ' Compressão de arquivamento ≈ 1/500 do volume bruto.'}
            </p>
          ) : (
            <p>
              Ainda não há dados ativos — a projeção mostra uma linha plana no
              tamanho atual do banco de dados.
            </p>
          )}
          <p>
            As estimativas são aproximadas e dependem dos dispositivos
            conectados, da frequência dos dados e de alterações no schema.
          </p>
        </div>
      </div>
    </div>
  );
}
