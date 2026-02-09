'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';

import { toast } from 'sonner';

import { ScreenLayout } from '@/components/layout';

import {
  HubHeader,
  CategoryTabs,
  CardStack,
  SuggestionStack,
} from '@/components/hub';

import type { CardData, MessageCardData } from '@/components/hub';

import {
  useApexTasks,
  useSubmitApexTask,
  useUser,
  useSuggestions,
} from '@repo/core';

import { Skeleton } from '@/components/ui/skeleton';

/*Safe time formatter*/

function formatRelativeTime(dateString?: string): string {
  if (!dateString) return 'unknown';

  const date = new Date(dateString);

  if (isNaN(date.getTime())) return 'unknown';

  const diff = Date.now() - date.getTime();

  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return 'just now';

  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  return `${days}d ago`;
}

/* Optimistic update type */

interface OptimisticUpdate {
  id: string;

  originalData: MessageCardData;
}

/* Component */

export default function HubPage() {
  const router = useRouter();

  const searchParams = useSearchParams();

  /* State */

  const [searchQuery, setSearchQuery] = useState('');

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') || 'tasks',
  );

  /* Persist dismissed tasks */

  const [dismissedCardIds, setDismissedCardIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();

    const stored = localStorage.getItem('aira-dismissed');

    return new Set(stored ? JSON.parse(stored) : []);
  });

  /* Optimistic state */

  const [optimisticUpdates, setOptimisticUpdates] = useState<
    OptimisticUpdate[]
  >([]);

  /* Cleanup stale optimistic state */

  useEffect(() => {
    if (optimisticUpdates.length === 0) return;

    const timeout = setTimeout(() => {
      setOptimisticUpdates([]);
    }, 8000);

    return () => clearTimeout(timeout);
  }, [optimisticUpdates]);

  /* Fetch user */

  const { data: user } = useUser();

  /* Fetch tasks */

  const { data: apexTasks, isLoading: isLoadingTasks } = useApexTasks();

  /* Fetch suggestions */

  const { data: suggestions } = useSuggestions();

  /* Mutation */

  const { mutate: submitTask } = useSubmitApexTask();

  /* Transform tasks safely */

  const cards: CardData[] = useMemo(() => {
    if (!Array.isArray(apexTasks)) return [];

    return apexTasks
      .filter(t => t?.task_id)
      .map(
        (task): MessageCardData => ({
          id: task.task_id,
          type: 'message',
          title: task.task_description || 'Untitled task',
          subtitle: task.task_message || '',
          category:
            typeof task.task_category === 'string'
              ? task.task_category.toLowerCase()
              : 'general',
          timestamp: formatRelativeTime(task.last_updated_at),
          recipient: task.whatsapp_chat_id || 'Unknown',
          platform: 'whatsapp',
        }),
      );
  }, [apexTasks]);

  /* Send message handler */

  const handleSendMessage = useCallback(
    (taskId: string, message: string, attachments: any[]) => {
      const task = cards.find(c => c.id === taskId) as
        | MessageCardData
        | undefined;

      if (!task) return;

      /* optimistic */

      setOptimisticUpdates(prev => [
        ...prev,
        {
          id: taskId,
          originalData: task,
        },
      ]);

      /* persist dismiss */

      setDismissedCardIds(prev => {
        const next = new Set(prev).add(taskId);

        localStorage.setItem('aira-dismissed', JSON.stringify([...next]));

        return next;
      });

      toast.loading('Sending message...');

      submitTask(
        {
          taskId,
          message,
          image: attachments?.find(a => a?.type === 'image')?.file,
          audio: attachments?.find(a => a?.type === 'audio')?.file,
        },
        {
          onSuccess: () => {
            toast.success('Sent. AiRA will handle it.');

            setOptimisticUpdates(prev => prev.filter(u => u.id !== taskId));
          },

          onError: () => {
            toast.error('Message failed. Please retry.');
          },
        },
      );
    },
    [cards, submitTask],
  );

  /* Filter cards */

  const filteredCards = useMemo(() => {
    return cards.filter(card => {
      if (dismissedCardIds.has(card.id)) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();

        return (
          card.title.toLowerCase().includes(q) ||
          card.subtitle?.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [cards, dismissedCardIds, searchQuery]);

  /* Username safe */

  const userName = user?.f_n || user?.e?.split('@')[0] || 'there';

  /* UI */

  return (
    <ScreenLayout maxWidth="xl" className="py-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        <HubHeader
          userName={userName}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          isSearchFocused={isSearchFocused}
          onSearchFocus={() => setIsSearchFocused(true)}
          onSearchBlur={() => setIsSearchFocused(false)}
        />

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border bg-card px-4 py-3 flex items-center gap-3"
        >
          <div className="relative">
            <div className="h-3 w-3 rounded-full bg-green-500" />
            <div className="absolute inset-0 h-3 w-3 rounded-full bg-green-500 animate-ping opacity-50" />
          </div>

          <div>
            <div className="text-sm font-medium">AiRA is active</div>
            <div className="text-xs text-muted-foreground">
              Monitoring and assisting you quietly
            </div>
          </div>
        </motion.div>

        <CategoryTabs
          activeCategory={activeTab}
          onCategoryChange={setActiveTab}
        />

        {filteredCards.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-xl border bg-card p-10 text-center"
          >
            <div className="text-3xl mb-3">✨</div>

            <h3 className="font-semibold mb-2">You're all caught up</h3>

            <p className="text-sm text-muted-foreground">
              AiRA will notify you when something needs your attention
            </p>
          </motion.div>
        )}

        {filteredCards.length > 0 && (
          <CardStack
            cards={filteredCards}
            onSendMessage={handleSendMessage}
            onDismiss={id => setDismissedCardIds(prev => new Set(prev).add(id))}
          />
        )}
      </motion.div>
    </ScreenLayout>
  );
}
