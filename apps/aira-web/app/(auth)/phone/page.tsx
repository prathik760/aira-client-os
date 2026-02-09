'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut } from 'lucide-react';

import { AuthLayout } from '@/components/layout';
import { PhoneInput, AssistantAvatar } from '@/components/auth';
import { Button } from '@/components/ui/button';

import {
  useUpdateUser,
  useAuthActions,
  queryClient,
  authStore,
} from '@repo/core';

import { webTokenStorage } from '@/lib/api';
import { ROUTES } from '@/lib/constants';

export default function PhonePage() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [isContinuing, setIsContinuing] = useState(false);

  const { mutate: updateUser, isPending: isUpdating } = useUpdateUser();
  const { logout } = useAuthActions();

  /* Validate phone */
  const cleanedPhone = phone.replace(/\D/g, '');

  const isValidPhone = cleanedPhone.length >= 8 && cleanedPhone.length <= 15;

  /* Format phone nicely */
  const formatPhoneNumber = (input: string): string => {
    const cleaned = input.replace(/\D/g, '');

    if (!cleaned) return '';

    if (cleaned.length <= 3) return cleaned;

    return cleaned.replace(/(\d{3})(?=\d)/g, '$1 ');
  };

  /* Continue handler with proper auth state setup */
  const handleContinue = async () => {
    if (!isValidPhone || isUpdating || isContinuing) return;

    setIsContinuing(true);

    const formattedPhone = formatPhoneNumber(phone);
    const normalizedPhone = formattedPhone.replace(/\s+/g, '');

    // Save demo phone locally
    localStorage.setItem('aira-demo-phone', normalizedPhone);

    /* mark authenticated before navigation */
    authStore.setState({
      isAuthenticated: true,
      isLoading: false,
    });

    /*Attempt backend update */
    updateUser(
      { p_n: normalizedPhone },
      {
        onSuccess: () => {
          console.log('[Phone] Backend success');

          router.replace(ROUTES.HUB);
        },

        onError: () => {
          console.warn('[Phone] Backend unavailable, continuing in demo mode');

          router.replace(ROUTES.HUB);
        },
      },
    );

    /* Safety fallback */
    setTimeout(() => {
      router.replace(ROUTES.HUB);
    }, 800);
  };

  /*Logout handler*/
  const handleLogout = async () => {
    await logout(webTokenStorage);

    queryClient.clear();

    localStorage.removeItem('aira-demo-phone');

    authStore.setState({
      isAuthenticated: false,
      isLoading: false,
    });

    router.push(ROUTES.SIGNIN);
  };

  return (
    <AuthLayout showBrand={false}>
      <div className="relative">
        {/* Logout button */}
        <button
          onClick={handleLogout}
          className="absolute -top-16 right-0 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">You're in!</h1>

              <p className="mt-2 text-muted-foreground">
                AiRA needs your phone number to get started
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Start with your country code (e.g., +1, +91)
              </p>
            </div>

            <div className="hidden md:block">
              <AssistantAvatar size="md" />
            </div>
          </div>

          {/* Phone input */}
          <PhoneInput value={phone} onChange={setPhone} />

          {/* Mobile avatar */}
          <div className="flex justify-center md:hidden">
            <AssistantAvatar size="lg" />
          </div>

          {/* Continue button */}
          <Button
            onClick={handleContinue}
            disabled={!isValidPhone || isUpdating || isContinuing}
            className="w-full"
          >
            {isUpdating || isContinuing ? 'Continuing...' : 'Continue'}
          </Button>

          {/* Info text */}
          <p className="text-center text-xs text-muted-foreground">
            Your phone number helps personalize your AiRA experience
          </p>
        </motion.div>
      </div>
    </AuthLayout>
  );
}
