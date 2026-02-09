'use client';

import React, { useState, useMemo } from 'react';

import { useRouter, useParams } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';

import {
  ArrowLeft,
  Search,
  MessageCircle,
  Mail,
  Calendar,
  HardDrive,
  Plus,
  CheckCircle,
} from 'lucide-react';

import Link from 'next/link';

import { ScreenLayout } from '@/components/layout';

import { Input } from '@/components/ui/input';

import { Button } from '@/components/ui/button';

import { RuleItem } from '@/components/workspace';

import { cn } from '@/lib/utils';

import { ROUTES } from '@/lib/constants';

//Connector config
const connectorConfig = {
  whatsapp: {
    name: 'WhatsApp',
    icon: MessageCircle,
    color: 'text-green-500',
    bg: 'bg-green-500/10',
  },

  email: {
    name: 'Email',
    icon: Mail,
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },

  calendar: {
    name: 'Calendar',
    icon: Calendar,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
  },

  drive: {
    name: 'Google Drive',
    icon: HardDrive,
    color: 'text-yellow-500',
    bg: 'bg-yellow-500/10',
  },
} as const;

// Mock rules
const MOCK_RULES = {
  whatsapp: [
    {
      id: '1',
      title: 'Auto-reply urgent messages',
      description: 'Send automatic responses when someone says urgent',
      connectorType: 'whatsapp',
      isEnabled: true,
    },
    {
      id: '2',
      title: 'Forward VIP messages',
      description: 'Forward messages from VIP contacts',
      connectorType: 'whatsapp',
      isEnabled: true,
    },
  ],

  email: [],

  calendar: [],

  drive: [],
};

//Component
export default function ConnectorRulesPage() {
  const router = useRouter();

  const params = useParams();

  const connectorId = (params.id as string) || 'whatsapp';

  const config =
    connectorConfig[connectorId as keyof typeof connectorConfig] ??
    connectorConfig.whatsapp;

  const Icon = config.icon;

  //State
  const [search, setSearch] = useState('');

  const [rules, setRules] = useState(
    MOCK_RULES[connectorId as keyof typeof MOCK_RULES] ?? [],
  );

  //Filtered
  const filteredRules = useMemo(() => {
    if (!search.trim()) return rules;

    const q = search.toLowerCase();

    return rules.filter(
      r =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q),
    );
  }, [search, rules]);

  //Toggle
  function toggleRule(id: string, enabled: boolean) {
    setRules(prev =>
      prev.map(rule =>
        rule.id === id
          ? {
              ...rule,
              isEnabled: enabled,
            }
          : rule,
      ),
    );
  }

  return (
    <ScreenLayout maxWidth="xl">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6 pb-20"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="rounded-lg p-2 hover:bg-secondary transition"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-xl',
                  config.bg,
                )}
              >
                <Icon className={cn('h-6 w-6', config.color)} />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold">{config.name}</h1>

                  <div className="flex items-center gap-1 text-green-500">
                    <CheckCircle className="h-4 w-4" />

                    <span className="text-xs font-medium">Connected</span>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  {rules.length} rule
                  {rules.length !== 1 && 's'}
                </p>
              </div>
            </div>
          </div>

          <Link href={ROUTES.RULES_NEW}>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Rule
            </Button>
          </Link>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />

          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search rules..."
            className="pl-10"
          />
        </div>

        <AnimatePresence mode="popLayout">
          {filteredRules.length > 0 ? (
            <motion.div layout className="space-y-3">
              {filteredRules.map((rule, index) => (
                <motion.div
                  key={rule.id}
                  layout
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    y: -20,
                  }}
                  transition={{
                    delay: index * 0.05,
                  }}
                >
                  <RuleItem
                    id={rule.id}
                    title={rule.title}
                    description={rule.description}
                    connectorType={rule.connectorType}
                    isEnabled={rule.isEnabled}
                    onToggle={enabled => toggleRule(rule.id, enabled)}
                    onClick={() => router.push(ROUTES.RULES_EDIT(rule.id))}
                  />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <div className="text-muted-foreground text-sm">
                {search ? 'No matching rules' : `No rules created yet`}
              </div>

              {!search && (
                <Link href={ROUTES.RULES_NEW}>
                  <Button variant="outline" className="mt-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Create First Rule
                  </Button>
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </ScreenLayout>
  );
}
