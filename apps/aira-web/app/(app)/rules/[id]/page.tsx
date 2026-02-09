'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';

import { useRouter, useParams } from 'next/navigation';

import { motion } from 'framer-motion';

import {
  ChevronLeft,
  Check,
  Trash2,
  FileText,
  HardDrive,
  Users,
  Clock,
  Search,
} from 'lucide-react';

import { ScreenLayout } from '@/components/layout';

import { Textarea } from '@/components/ui/textarea';

import {
  SectionHeader,
  ConnectorSelector,
  GroupPickerCard,
  ScheduleSelector,
  GroupSelector,
  type Connector,
  type IntervalType,
} from '@/components/editor';

import { ROUTES } from '@/lib/constants';

import {
  useRules,
  useUpdateRule,
  useDeleteRule,
  useWahaGroups,
  useConnectors,
} from '@repo/core';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';

import { Skeleton } from '@/components/ui/skeleton';

import { cn } from '@/lib/utils';

import { toast } from 'sonner';

/* ---------------------------------------
   Constants
--------------------------------------- */

const INTERVAL_TO_DAYS: Record<IntervalType, number> = {
  none: 0,
  once: 0,
  daily: 1,
  weekly: 7,
  monthly: 30,
  quarterly: 90,
  yearly: 365,
};

const DAYS_TO_INTERVAL: Record<number, IntervalType> = {
  0: 'none',
  1: 'daily',
  7: 'weekly',
  30: 'monthly',
  90: 'quarterly',
  365: 'yearly',
};

/* ---------------------------------------
   Time helpers
--------------------------------------- */

function buildTriggerTimeUTC(time: string) {
  const [h, m] = time.split(':').map(Number);

  const date = new Date();

  date.setHours(h ?? 9);
  date.setMinutes(m ?? 0);
  date.setSeconds(0);
  date.setMilliseconds(0);

  return date.toISOString();
}

function parseTriggerTimeLocal(utc?: string) {
  if (!utc) return '09:00';

  const d = new Date(utc);

  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');

  return `${h}:${m}`;
}

/* ---------------------------------------
   Keyword detection
--------------------------------------- */

const SERVICE_KEYWORDS: Record<string, string[]> = {
  google_drive: ['drive', 'file', 'document'],

  google_calendar: ['calendar', 'event', 'meeting'],

  email_scope: ['email', 'mail', 'send'],

  whatsapp: ['whatsapp', 'group', 'chat'],
};

function getSuggestedConnectors(text: string) {
  const lower = text.toLowerCase();

  const result: string[] = [];

  Object.entries(SERVICE_KEYWORDS).forEach(([id, words]) => {
    if (words.some(w => lower.includes(w))) {
      result.push(id);
    }
  });

  if (!result.includes('whatsapp')) result.push('whatsapp');

  return result;
}

/* ============================================
   Form Component
============================================ */

interface EditRuleFormProps {
  rule: any;

  connectors: Connector[];

  groups: any[];
}

function EditRuleForm({
  rule,

  connectors,

  groups,
}: EditRuleFormProps) {
  const router = useRouter();

  const { mutate: updateRule, isPending: saving } = useUpdateRule();

  const { mutate: deleteRule, isPending: deleting } = useDeleteRule();

  /* ---------------- State ---------------- */

  const [rawText, setRawText] = useState(rule.raw_text);

  const [selectedGroups, setSelectedGroups] = useState<string[]>(
    rule.w_id ?? [],
  );

  const [scheduleEnabled, setScheduleEnabled] = useState(!!rule.trigger_time);

  const [scheduleTime, setScheduleTime] = useState(
    parseTriggerTimeLocal(rule.trigger_time),
  );

  const [scheduleInterval, setScheduleInterval] = useState<IntervalType>(
    DAYS_TO_INTERVAL[rule.interval ?? 1] ?? 'daily',
  );

  const [deleteDialog, setDeleteDialog] = useState(false);

  const [groupDialog, setGroupDialog] = useState(false);

  const [search, setSearch] = useState('');

  /* ---------------- Derived ---------------- */

  const suggestedConnectors = useMemo(
    () => getSuggestedConnectors(rawText),
    [rawText],
  );

  const filteredGroups = useMemo(() => {
    if (!search) return groups;

    const q = search.toLowerCase();

    return groups.filter(g => g.name.toLowerCase().includes(q));
  }, [groups, search]);

  /* ---------------- Dirty state ---------------- */

  const isDirty =
    rawText !== rule.raw_text ||
    JSON.stringify(selectedGroups) !== JSON.stringify(rule.w_id ?? []) ||
    scheduleEnabled !== !!rule.trigger_time ||
    scheduleTime !== parseTriggerTimeLocal(rule.trigger_time) ||
    scheduleInterval !== (DAYS_TO_INTERVAL[rule.interval ?? 1] ?? 'daily');

  const canSave = rawText.trim().length > 0 && !saving && isDirty;

  /* ---------------- Save ---------------- */

  const handleSave = useCallback(() => {
    if (!canSave) return;

    updateRule(
      {
        rule_id: rule.rule_id,

        raw_text: rawText,

        w_id: selectedGroups,

        status: rule.status,

        trigger_time: scheduleEnabled
          ? buildTriggerTimeUTC(scheduleTime)
          : undefined,

        interval: scheduleEnabled
          ? INTERVAL_TO_DAYS[scheduleInterval]
          : undefined,
      },

      {
        onSuccess: () => {
          toast.success('Rule saved');

          router.push(ROUTES.WORKSPACE);
        },

        onError: () => {
          toast.error('Failed to save rule');
        },
      },
    );
  }, [
    canSave,

    rawText,

    selectedGroups,

    scheduleEnabled,

    scheduleTime,

    scheduleInterval,

    rule,

    updateRule,

    router,
  ]);

  /* ---------------- Delete ---------------- */

  const handleDelete = useCallback(() => {
    deleteRule(
      { rule_id: rule.rule_id },

      {
        onSuccess: () => {
          toast.success('Rule deleted');

          router.push(ROUTES.WORKSPACE);
        },
      },
    );
  }, [rule.rule_id]);

  /* ========================================
     UI
  ======================================== */

  return (
    <ScreenLayout maxWidth="lg">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pb-32"
      >
        {/* Header */}

        <div className="flex items-center justify-between border-b px-4 py-3">
          <button onClick={() => router.back()}>
            <ChevronLeft />
          </button>

          <h1>Edit Rule</h1>

          <button onClick={() => setDeleteDialog(true)}>
            <Trash2 />
          </button>
        </div>

        {/* Instruction */}

        <SectionHeader title="Instruction" icon={<FileText />} />

        <Textarea value={rawText} onChange={e => setRawText(e.target.value)} />

        {/* Connectors */}

        <SectionHeader title="Services" icon={<HardDrive />} />

        <ConnectorSelector
          connectors={connectors}
          selectedIds={suggestedConnectors}
          suggestedIds={suggestedConnectors}
          onToggle={() => {}}
        />

        {/* Groups */}

        <SectionHeader title="Groups" icon={<Users />} />

        <GroupPickerCard
          selectedCount={selectedGroups.length}
          onClick={() => setGroupDialog(true)}
        />

        {/* Schedule */}

        <SectionHeader title="Schedule" icon={<Clock />} />

        <ScheduleSelector
          isEnabled={scheduleEnabled}
          onToggle={setScheduleEnabled}
          time={scheduleTime}
          onTimeChange={setScheduleTime}
          interval={scheduleInterval}
          onIntervalChange={setScheduleInterval}
        />

        {/* Save Button */}

        <div className="fixed bottom-0 left-0 right-0 border-t bg-background p-4">
          <Button disabled={!canSave} onClick={handleSave} className="w-full">
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </motion.div>

      {/* Delete dialog */}

      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Rule</DialogTitle>

            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(false)}>
              Cancel
            </Button>

            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Group dialog */}

      <Dialog open={groupDialog} onOpenChange={setGroupDialog}>
        <DialogContent>
          <Input
            placeholder="Search"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <GroupSelector
            groups={filteredGroups}
            selected={selectedGroups}
            onChange={setSelectedGroups}
          />
        </DialogContent>
      </Dialog>
    </ScreenLayout>
  );
}

/* ============================================
   Page wrapper
============================================ */

export default function EditRulePage() {
  const params = useParams();

  const ruleId = params.id as string;

  const { data: rules, isLoading } = useRules();

  const { data: connectorsData } = useConnectors();

  const { data: groupsData } = useWahaGroups({
    moderation_status: true,
  });

  const rule = rules?.find(r => r.rule_id === ruleId);

  const connectors = useMemo(
    () => [
      {
        id: 'whatsapp',

        name: 'WhatsApp',

        icon: 'whatsapp' as const,

        isConnected: connectorsData?.available_services.includes('whatsapp'),
      },
    ],

    [connectorsData],
  );

  const groups = useMemo(
    () =>
      groupsData?.groups.map(g => ({
        id: g.w_id,

        name: g.chat_name,

        rulesCount: g.num_active_rules,
      })) ?? [],

    [groupsData],
  );

  if (isLoading || !rule) return <Skeleton className="h-64 w-full" />;

  return <EditRuleForm rule={rule} connectors={connectors} groups={groups} />;
}
