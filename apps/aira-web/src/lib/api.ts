import { initApiClient, TOKEN_KEY, authStore } from '@repo/core';
import type { TokenStorage, User } from '@repo/core';

/* Assignment Demo Mode API Mock */

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000';

const timeout = 60000;

/* Token storage using localStorage */
export const webTokenStorage: TokenStorage = {
  async get(): Promise<string | null> {
    if (typeof window === 'undefined') return null;

    return localStorage.getItem(TOKEN_KEY) || 'mock-token';
  },

  async set(token: string): Promise<void> {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token);
    }
  },

  async clear(): Promise<void> {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
    }
  },
};

export const GOOGLE_AUTH_URL = process.env.NEXT_PUBLIC_GOOGLE_AUTH_URL || '';

/* Get stored phone safely */
function getStoredPhone(): string {
  if (typeof window === 'undefined') {
    return '+919999999999';
  }

  return localStorage.getItem('aira-demo-phone') || '+919999999999';
}

/* Create mock user with COMPLETE onboarding */
function getMockUser(): User {
  const phone = getStoredPhone();

  return {
    id: 'demo-user',

    email: 'demo@aira.local',

    name: 'Demo User',

    /* CRITICAL onboarding fields */
    p_n: phone,
    phone_number: phone,
    phone: phone,

    is_active: true,
    is_verified: true,

    /* VERY IMPORTANT — prevents redirect to onboarding */
    name_set: true,
    onboarding_complete: true,

    /* timestamps */
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as User;
}

/* Initialize client */
const apiClient = initApiClient({
  baseURL,

  isNative: false,

  tokenStorage: webTokenStorage,

  timeout,

  onUnauthorized: async () => {
    console.log('[Mock API] ignoring unauthorized');

    authStore.setState({
      isAuthenticated: true,
      isLoading: false,
    });
  },
});

/* Save originals */
const originalGet = apiClient.get.bind(apiClient);
const originalPatch = apiClient.patch.bind(apiClient);
const originalPost = apiClient.post.bind(apiClient);
const originalPut = apiClient.put.bind(apiClient);
const originalDelete = apiClient.delete.bind(apiClient);

/* MOCK GET dummy data */
apiClient.get = async function (url: string, options?: any): Promise<any> {
  console.log('[Mock API] GET', url);

  if (url === '/v1/users/me') {
    return getMockUser();
  }

  if (url === '/v1/dashboard/apex-tasks') {
    const phone = getStoredPhone();

    return [
      {
        task_id: 'task-1',
        task_description: 'Welcome to AiRA',
        task_message: 'Dashboard is running in demo mode',
        task_category: 'SYSTEM',
        last_updated_at: new Date().toISOString(),
        whatsapp_chat_id: phone,
      },
      {
        task_id: 'task-2',
        task_description: 'Assignment ready',
        task_message: 'You can now improve UX and submit',
        task_category: 'SUGGESTION',
        last_updated_at: new Date().toISOString(),
        whatsapp_chat_id: phone,
      },
    ];
  }

  if (url === '/v1/suggestions') {
    return [
      {
        suggestion_id: 'suggestion-1',
        suggestion_text: 'Improve onboarding clarity',
        created_at: new Date().toISOString(),
      },
      {
        suggestion_id: 'suggestion-2',
        suggestion_text: 'Improve dashboard loading states',
        created_at: new Date().toISOString(),
      },
    ];
  }

  try {
    return await originalGet(url, options);
  } catch {
    return null;
  }
};

/* MOCK PATCH */
apiClient.patch = async function (url: string, data?: any): Promise<any> {
  console.log('[Mock API] PATCH', url, data);

  if (url === '/v1/users') {
    if (data?.p_n) {
      localStorage.setItem('aira-demo-phone', data.p_n);

      return getMockUser();
    }
  }

  return { success: true };
};

/* MOCK POST */
apiClient.post = async function (url: string, data?: any): Promise<any> {
  console.log('[Mock API] POST', url);

  return {
    success: true,
    id: 'mock-id',
  };
};

/* MOCK PUT */
apiClient.put = async function (url: string, data?: any): Promise<any> {
  console.log('[Mock API] PUT', url);

  return { success: true };
};

/* MOCK DELETE */
apiClient.delete = async function (url: string): Promise<any> {
  console.log('[Mock API] DELETE', url);

  return { success: true };
};

/* Hydrate auth state */
export async function hydrateAuthState(): Promise<boolean> {
  authStore.setState({
    isAuthenticated: true,
    isLoading: false,
  });

  return true;
}

/* Verify auth state */
export async function verifyAuthState(): Promise<User | null> {
  authStore.setState({
    isAuthenticated: true,
    isLoading: false,
  });

  return getMockUser();
}

/* Export */
export function getApiClient() {
  return apiClient;
}

export { apiClient };
