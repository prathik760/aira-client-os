'use client';

import React, { useMemo } from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';

import { Plus } from 'lucide-react';

import Link from 'next/link';

import { ScreenLayout } from '@/components/layout';

import {
  TopTabBar,
  ConnectorListItem,
  EmptyState,
  RuleItem,
} from '@/components/workspace';

import { ROUTES } from '@/lib/constants';

import {
  useConnectors,
  useConnectConnector,
  useRules,
  useUpdateRule,
  useWahaDisconnect,
  useDisconnectConnector,
} from '@repo/core';

import { Skeleton } from '@/components/ui/skeleton';

import { Button } from '@/components/ui/button';

/* Types */
const TABS = [
  { id: 'rules', label: 'Rules' },
  { id: 'connectors', label: 'Connectors' },
];

type ConnectorType = 'whatsapp' | 'email' | 'calendar' | 'drive';

type ServiceName = 'email_scope' | 'google_calendar' | 'google_drive';

interface UIConnector {
  id: string;
  serviceName?: ServiceName;
  name: string;
  type: ConnectorType;
  isConnected: boolean;
  rulesCount: number;
  groupsCount?: number;
  lastSync?: string;
}

/* Component */
export default function WorkspacePage() {
  const router = useRouter();

  const searchParams = useSearchParams();

  const activeTab = searchParams.get('tab') || 'rules';

  const [connectingId, setConnectingId] = React.useState<string | null>(null);

  const [showWhatsAppDialog, setShowWhatsAppDialog] = React.useState(false);

  const [showDisconnectDialog, setShowDisconnectDialog] = React.useState<
    string | null
  >(null);

  const { mutate: wahaDisconnect, isPending: isDisconnecting } =
    useWahaDisconnect();

  const { mutate: disconnectConnector, isPending: isDisconnectingConnector } =
    useDisconnectConnector();

  const { data: connectorsData, isLoading: isLoadingConnectors } =
    useConnectors();

  const {
    data: rulesData,
    isLoading: isLoadingRules,
    refetch: refetchRules,
  } = useRules();

  const { mutate: updateRule } = useUpdateRule();

  const { mutate: connectConnector } = useConnectConnector();

  /* Tab Change */

  const handleTabChange = (tab: string) => {
    router.replace(`${ROUTES.WORKSPACE}?tab=${tab}`);
  };

  /* Toggle rule */

  const handleRuleToggle = (
    ruleId: string,
    currentStatus: 'active' | 'inactive',
    wId: string[],
    rawText: string,
  ) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';

    updateRule(
      {
        rule_id: ruleId,
        w_id: wId,
        raw_text: rawText,
        status: newStatus,
      },
      {
        onSuccess: () => refetchRules(),
      },
    );
  };

  /* Build connector list */

  const connectors: UIConnector[] = useMemo(() => {
    const availableServices = connectorsData?.available_services ?? [];

    const whatsappRulesCount = rulesData?.length ?? 0;

    return [
      {
        id: 'whatsapp',
        name: 'WhatsApp',
        type: 'whatsapp',
        isConnected: availableServices.includes('whatsapp'),
        rulesCount: whatsappRulesCount,
        groupsCount: 0,
        lastSync: whatsappRulesCount > 0 ? 'Synced' : undefined,
      },

      {
        id: 'email',
        serviceName: 'email_scope',
        name: 'Email',
        type: 'email',
        isConnected: availableServices.includes('email_scope'),
        rulesCount: 0,
      },

      {
        id: 'calendar',
        serviceName: 'google_calendar',
        name: 'Google Calendar',
        type: 'calendar',
        isConnected: availableServices.includes('google_calendar'),
        rulesCount: 0,
      },

      {
        id: 'drive',
        serviceName: 'google_drive',
        name: 'Google Drive',
        type: 'drive',
        isConnected: availableServices.includes('google_drive'),
        rulesCount: 0,
      },
    ];
  }, [connectorsData, rulesData]);

  /* Handle connector click */

  const handleConnectorClick = (connector: UIConnector) => {
    if (connector.isConnected) {
      if (connector.type === 'whatsapp') {
        setShowWhatsAppDialog(prev => !prev);
        return;
      }

      setShowDisconnectDialog(prev =>
        prev === connector.id ? null : connector.id,
      );
    } else {
      if (connector.type === 'whatsapp') {
        router.push(ROUTES.WHATSAPP_SETUP);
      } else if (connector.serviceName) {
        setConnectingId(connector.id);

        connectConnector(
          {
            connectorType: connector.serviceName,
            platform: 'web',
          },
          {
            onSuccess: data => {
              if (data.redirect_url) {
                window.location.href = data.redirect_url;
              }
            },

            onError: () => {
              setConnectingId(null);
            },
          },
        );
      }
    }
  };

  /* Connector UI helpers */

  const getConnectorSubtitle = (connector: UIConnector) => {
    if (!connector.isConnected) return 'Not connected';

    if (connector.type === 'whatsapp') {
      return 'Connected and monitoring';
    }

    return 'Connected';
  };

  const getConnectorMeta = (connector: UIConnector) => {
    if (!connector.isConnected) return undefined;

    const parts: string[] = [];

    if (connector.rulesCount > 0) {
      parts.push(`${connector.rulesCount} rules`);
    }

    if (connector.lastSync) {
      parts.push(connector.lastSync);
    }

    return parts.length > 0 ? parts.join(' • ') : undefined;
  };

  /* Loading state */

  const isLoading =
    isLoadingConnectors || (activeTab === 'rules' && isLoadingRules);

  /* UI */

  return (
    <ScreenLayout maxWidth="md" className="py-8">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-8"
      >
        {/* Header */}

        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Workspace</h1>

          <p className="text-sm text-muted-foreground">
            Connect services and create automation rules
          </p>
        </div>

        {/* Tabs */}

        <TopTabBar
          tabs={TABS}
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />

        {/* Loading */}

        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        )}

        {/* Content */}

        {!isLoading && (
          <AnimatePresence mode="wait">
            {/* RULES */}

            {activeTab === 'rules' ? (
              <motion.div
                key="rules"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {/* New rule button */}

                {rulesData && rulesData.length > 0 && (
                  <div className="flex justify-end">
                    <Link href={ROUTES.RULES_NEW}>
                      <Button size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        New Rule
                      </Button>
                    </Link>
                  </div>
                )}

                {/* Rules list */}

                {rulesData && rulesData.length > 0 ? (
                  <div className="space-y-3">
                    {rulesData.map(rule => (
                      <RuleItem
                        key={rule.rule_id}
                        id={rule.rule_id}
                        title={rule.raw_text}
                        description={rule.raw_text}
                        connectorType="whatsapp"
                        isEnabled={rule.status === 'active'}
                        onToggle={() =>
                          handleRuleToggle(
                            rule.rule_id,
                            rule.status ?? 'active',
                            rule.w_id,
                            rule.raw_text,
                          )
                        }
                        onClick={() =>
                          router.push(ROUTES.RULES_EDIT(rule.rule_id))
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState type="rules" />
                )}
              </motion.div>
            ) : (
              /* CONNECTORS */

              <motion.div
                key="connectors"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {connectors.map((connector, index) => (
                  <ConnectorListItem
                    key={connector.id}
                    index={index}
                    id={connector.id}
                    name={connector.name}
                    type={connector.type}
                    isConnected={connector.isConnected}
                    subtitle={getConnectorSubtitle(connector)}
                    meta={getConnectorMeta(connector)}
                    onClick={() => handleConnectorClick(connector)}
                    isLoading={connectingId === connector.id}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </motion.div>
    </ScreenLayout>
  );
}
