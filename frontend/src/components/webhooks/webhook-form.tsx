import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useWebhookEventTypes } from '@/hooks/api/use-webhooks';
import {
  webhookEndpointFormSchema,
  type WebhookEndpointFormData,
} from '@/lib/validation/webhooks.schemas';
import type { WebhookEndpoint, WebhookEventType } from '@/lib/api/types';

interface WebhookFormProps {
  initial?: WebhookEndpoint;
  isSubmitting?: boolean;
  submitLabel: string;
  onSubmit: (data: WebhookEndpointFormData) => void;
  onCancel?: () => void;
}

export function WebhookForm({
  initial,
  isSubmitting,
  submitLabel,
  onSubmit,
  onCancel,
}: WebhookFormProps) {
  const eventTypes = useWebhookEventTypes();
  const [eventFilter, setEventFilter] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const form = useForm<WebhookEndpointFormData>({
    resolver: zodResolver(webhookEndpointFormSchema),
    defaultValues: {
      url: initial?.url ?? '',
      description: initial?.description ?? '',
      filter_types: initial?.filter_types ?? [],
      user_id: initial?.user_id ?? '',
    },
  });

  useEffect(() => {
    if (initial) {
      form.reset({
        url: initial.url,
        description: initial.description ?? '',
        filter_types: initial.filter_types ?? [],
        user_id: initial.user_id ?? '',
      });
    }
  }, [initial, form]);

  const handleFormSubmit = form.handleSubmit((data) => {
    onSubmit({
      url: data.url.trim(),
      description: data.description?.trim() || undefined,
      filter_types: data.filter_types?.length ? data.filter_types : undefined,
      user_id: data.user_id?.trim() || undefined,
    });
  });

  const allTypes = eventTypes.data ?? [];

  const childrenByGroup = new Map<string, WebhookEventType[]>(
    allTypes
      .filter((t) => t.child_events && t.child_events.length > 0)
      .map((t) => [
        t.name,
        (t.child_events ?? [])
          .map((cn) => allTypes.find((x) => x.name === cn))
          .filter(Boolean) as WebhookEventType[],
      ])
  );

  const granularSet = new Set(
    [...childrenByGroup.values()].flatMap((cs) => cs.map((c) => c.name))
  );

  // child name → parent group name (for mutual-exclusion logic)
  const childToGroup = new Map<string, string>(
    [...childrenByGroup.entries()].flatMap(([groupName, children]) =>
      children.map((c) => [c.name, groupName])
    )
  );

  const topLevel = allTypes.filter(
    (t) => !granularSet.has(t.name) || childrenByGroup.has(t.name)
  );

  const q = eventFilter.toLowerCase();
  const filteredTop = q
    ? allTypes.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      )
    : topLevel;

  const toggleExpanded = (name: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="webhook-url" className="text-foreground/90">
          URL do endpoint
        </Label>
        <Input
          id="webhook-url"
          type="url"
          placeholder="https://example.com/webhooks/openwearables"
          {...form.register('url')}
          className="bg-muted border-border"
        />
        {form.formState.errors.url && (
          <p className="text-xs text-[hsl(var(--destructive-muted))]">
            {form.formState.errors.url.message}
          </p>
        )}
        <p className="text-[10px] text-muted-foreground/70">
          Deve usar HTTPS.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="webhook-description" className="text-foreground/90">
          Descrição{' '}
          <span className="text-muted-foreground/70 font-normal">
            (opcional)
          </span>
        </Label>
        <Input
          id="webhook-description"
          type="text"
          placeholder="Pipeline de ingestão de produção"
          maxLength={500}
          {...form.register('description')}
          className="bg-muted border-border"
        />
        {form.formState.errors.description && (
          <p className="text-xs text-[hsl(var(--destructive-muted))]">
            {form.formState.errors.description.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="webhook-user-id" className="text-foreground/90">
          Filtro por paciente{' '}
          <span className="text-muted-foreground/70 font-normal">
            (opcional)
          </span>
        </Label>
        <Input
          id="webhook-user-id"
          type="text"
          placeholder="UUID - deixe vazio para receber eventos de todos os pacientes"
          {...form.register('user_id')}
          className="bg-muted border-border font-mono text-xs"
        />
        {form.formState.errors.user_id && (
          <p className="text-xs text-[hsl(var(--destructive-muted))]">
            {form.formState.errors.user_id.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-foreground/90">
          Tipos de evento{' '}
          <span className="text-muted-foreground/70 font-normal">
            (não selecione nenhum para receber todos)
          </span>
        </Label>
        {eventTypes.isLoading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
            <Loader2 className="h-3 w-3 animate-spin" />
            Carregando tipos de evento...
          </div>
        ) : eventTypes.error ? (
          <p className="text-xs text-[hsl(var(--destructive-muted))]">
            Falha ao carregar os tipos de evento.
          </p>
        ) : (
          <Controller
            control={form.control}
            name="filter_types"
            render={({ field }) => {
              const selected = new Set(field.value ?? []);

              const toggle = (name: string) => {
                const next = new Set(selected);
                if (next.has(name)) {
                  next.delete(name);
                } else {
                  next.add(name);
                  // selecting a child → deselect its parent catch-all
                  const parentGroup = childToGroup.get(name);
                  if (parentGroup) next.delete(parentGroup);
                  // selecting a parent catch-all → deselect all its children
                  const ownChildren = childrenByGroup.get(name);
                  if (ownChildren)
                    ownChildren.forEach((c) => next.delete(c.name));
                }
                field.onChange(Array.from(next));
              };

              const toggleAllChildren = (
                groupName: string,
                children: WebhookEventType[]
              ) => {
                const allOn = children.every((c) => selected.has(c.name));
                const next = new Set(selected);
                if (allOn) {
                  children.forEach((c) => next.delete(c.name));
                } else {
                  children.forEach((c) => next.add(c.name));
                  // selecting specific events → deselect the catch-all parent
                  next.delete(groupName);
                  setExpandedGroups((prev) => new Set([...prev, groupName]));
                }
                field.onChange(Array.from(next));
              };

              const EventBadge = ({
                name,
                description,
                isOn,
                onToggle,
              }: {
                name: string;
                description: string;
                isOn: boolean;
                onToggle: () => void;
              }) => (
                <button
                  type="button"
                  onClick={onToggle}
                  title={description}
                  className="focus:outline-none"
                >
                  <Badge
                    variant={isOn ? 'default' : 'outline'}
                    className={
                      isOn
                        ? 'cursor-pointer bg-white text-black hover:bg-zinc-200'
                        : 'cursor-pointer border-border text-muted-foreground hover:border-zinc-500 hover:text-foreground'
                    }
                  >
                    {name}
                  </Badge>
                </button>
              );

              return (
                <div className="space-y-2">
                  <Input
                    type="text"
                    placeholder="Filtrar tipos de evento..."
                    value={eventFilter}
                    onChange={(e) => setEventFilter(e.target.value)}
                    className="bg-muted border-border h-8 text-xs"
                  />
                  <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto rounded-md border border-border/60 bg-card/40 p-2">
                    {filteredTop.length ? (
                      filteredTop.map((t) => {
                        const children = childrenByGroup.get(t.name);
                        const hasChildren = children && children.length > 0;
                        const isExpanded = expandedGroups.has(t.name);

                        if (!hasChildren) {
                          return (
                            <div
                              key={t.name}
                              className="flex items-center gap-1.5 py-0.5"
                            >
                              <EventBadge
                                name={t.name}
                                description={t.description}
                                isOn={selected.has(t.name)}
                                onToggle={() => toggle(t.name)}
                              />
                            </div>
                          );
                        }

                        const selectedCount = children.filter((c) =>
                          selected.has(c.name)
                        ).length;
                        const allChildrenOn = selectedCount === children.length;
                        const someChildrenOn =
                          selectedCount > 0 && !allChildrenOn;

                        return (
                          <div key={t.name}>
                            <div className="flex items-center gap-1.5 py-0.5">
                              {/* Expand/collapse chevron */}
                              <button
                                type="button"
                                onClick={() => toggleExpanded(t.name)}
                                className="text-muted-foreground hover:text-foreground/90 focus:outline-none flex-shrink-0"
                                title={
                                  isExpanded
                                    ? 'Recolher'
                                    : 'Expandir eventos específicos'
                                }
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3 w-3" />
                                ) : (
                                  <ChevronRight className="h-3 w-3" />
                                )}
                              </button>

                              {/* Group catch-all badge */}
                              <EventBadge
                                name={t.name}
                                description={`${t.description}\n\nGenérico: dispara para cada métrica específica deste grupo. Selecione métricas individuais abaixo para controle mais fino.`}
                                isOn={selected.has(t.name)}
                                onToggle={() => toggle(t.name)}
                              />

                              {/* Select all / deselect all children */}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleAllChildren(t.name, children)
                                }
                                className="text-[10px] text-muted-foreground hover:text-foreground/90 focus:outline-none flex-shrink-0"
                                title={
                                  allChildrenOn
                                    ? 'Desmarcar todos os eventos específicos'
                                    : 'Selecionar todos os eventos específicos'
                                }
                              >
                                {allChildrenOn ? (
                                  <span className="text-foreground/90">
                                    − todos específicos
                                  </span>
                                ) : someChildrenOn ? (
                                  <span>
                                    {selectedCount}/{children.length} específicos
                                  </span>
                                ) : (
                                  '+ todos específicos'
                                )}
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="mt-1 ml-4 flex flex-wrap gap-1.5 border-l border-border/60 pl-2.5 pb-1.5">
                                {children.map((c) => (
                                  <EventBadge
                                    key={c.name}
                                    name={c.name}
                                    description={c.description}
                                    isOn={selected.has(c.name)}
                                    onToggle={() => toggle(c.name)}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-muted-foreground/70 px-1 py-2">
                        Nenhum tipo de evento correspondente.
                      </p>
                    )}
                  </div>
                  {selected.size > 0 && (
                    <p className="text-[10px] text-muted-foreground/70">
                      {selected.size} tipo{selected.size !== 1 ? 's' : ''} de
                      evento selecionado{selected.size !== 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              );
            }}
          />
        )}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}
