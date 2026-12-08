import type {
  AdminAnalyticsData,
  AppNotification,
  FoundItem,
  LostItem,
  PaginationInfo,
  RecoveryRequest,
  RecoveryStatus,
  SmartMatchResult,
  User,
} from '../types';

// Keep auth token strictly in JS memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function setApiToken(token: string | null): void {
  inMemoryToken = token;
}

export function getApiToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');

  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export interface ItemQueryParams {
  search?: string;
  category?: string;
  location?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: 'newest' | 'oldest';
  page?: number;
  limit?: number;
  mine?: boolean;
}

function toQueryString(params: ItemQueryParams): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== '' && val !== 'All') {
      sp.set(key, String(val));
    }
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const api = {
  getPublicOverview: () =>
    apiFetch<{
      stats: {
        totalLost: number;
        totalFound: number;
        recoveredCount: number;
        registeredStudents: number;
        recoveryRate: number;
      };
      recentFound: FoundItem[];
    }>('/public/overview'),

  // Auth
  register: (payload: Record<string, string>) =>
    apiFetch<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoStudentLogin: () =>
    apiFetch<{ token: string; user: User }>('/auth/demo-student', {
      method: 'POST',
    }),

  getAdminStatus: () =>
    apiFetch<{ hasAdminClaimed: boolean; envPasscodeConfigured: boolean }>('/auth/admin/status'),

  claimAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    apiFetch<{ token: string; user: User }>('/auth/admin/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: User }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  forgotPassword: (email: string) =>
    apiFetch<{ message: string; previewResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (payload: { token: string; newPassword: string; confirmPassword: string }) =>
    apiFetch<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => apiFetch<{ message: string }>('/auth/logout', { method: 'POST' }),

  getMe: () => apiFetch<{ user: User }>('/auth/me'),

  updateProfile: (payload: {
    fullName: string;
    department: string;
    yearOfStudy: string;
    phone: string;
  }) =>
    apiFetch<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiFetch<{ message: string }>('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Upload
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiFetch<{ imageUrl: string }>('/upload', {
      method: 'POST',
      body: formData,
    });
  },

  // Student Dashboard
  getStudentDashboard: () =>
    apiFetch<{
      stats: {
        totalLostItems: number;
        totalFoundItems: number;
        myReports: number;
        recoveredItems: number;
        pendingRequests: number;
        unreadNotifications: number;
      };
      recentActivity: {
        id: string;
        type: 'lost' | 'found' | 'recovery';
        title: string;
        location: string;
        status: string;
        date: string;
      }[];
    }>('/dashboard/student'),

  // Lost Items
  getLostItems: (params: ItemQueryParams = {}) =>
    apiFetch<{ items: LostItem[]; pagination: PaginationInfo }>(
      `/lost${toQueryString(params)}`
    ),

  getLostItem: (id: string) => apiFetch<{ item: LostItem }>(`/lost/${id}`),

  createLostItem: (payload: Record<string, string>) =>
    apiFetch<{ item: LostItem; matchesCount: number }>('/lost', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteLostItem: (id: string) =>
    apiFetch<{ message: string }>(`/lost/${id}`, { method: 'DELETE' }),

  // Found Items
  getFoundItems: (params: ItemQueryParams = {}) =>
    apiFetch<{ items: FoundItem[]; pagination: PaginationInfo }>(
      `/found${toQueryString(params)}`
    ),

  getFoundItem: (id: string) => apiFetch<{ item: FoundItem }>(`/found/${id}`),

  createFoundItem: (payload: Record<string, string>) =>
    apiFetch<{ item: FoundItem; potentialMatchesNotified: number }>('/found', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteFoundItem: (id: string) =>
    apiFetch<{ message: string }>(`/found/${id}`, { method: 'DELETE' }),

  // Smart Matching
  getMatchesForItem: (itemId: string, type?: 'lost' | 'found') =>
    apiFetch<{
      sourceType: 'lost' | 'found';
      sourceItem: LostItem | FoundItem;
      matches: SmartMatchResult[];
    }>(`/matches/${itemId}${type ? `?type=${type}` : ''}`),

  getMySmartMatches: () =>
    apiFetch<{
      myMatches: { lostItem: LostItem; matches: SmartMatchResult[] }[];
      campusSuggestedPairs: { lostItem: LostItem; matches: SmartMatchResult[] }[];
    }>('/matches/my-matches'),

  // Recovery Requests
  createRecoveryRequest: (payload: {
    foundItemId: string;
    lostItemId?: string;
    proofOfOwnership: string;
    additionalDetails: string;
  }) =>
    apiFetch<{ request: RecoveryRequest }>('/recovery', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyRecoveryRequests: () =>
    apiFetch<{ requests: RecoveryRequest[] }>('/recovery/my-requests'),

  getAllRecoveryRequests: (status = 'All') =>
    apiFetch<{ requests: RecoveryRequest[] }>(
      `/recovery${status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : ''}`
    ),

  updateRecoveryStatus: (id: string, status: RecoveryStatus, adminNotes = '') =>
    apiFetch<{ request: RecoveryRequest }>(`/recovery/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, adminNotes }),
    }),

  // Notifications
  getNotifications: () =>
    apiFetch<{ notifications: AppNotification[]; unreadCount: number }>('/notifications'),

  markNotificationRead: (id: string) =>
    apiFetch<{ notification: AppNotification }>(`/notifications/${id}/read`, {
      method: 'PUT',
    }),

  markAllNotificationsRead: () =>
    apiFetch<{ updatedCount: number }>('/notifications/read-all', { method: 'PUT' }),

  // Admin
  getAdminDashboard: () =>
    apiFetch<{
      stats: {
        totalStudents: number;
        totalLostItems: number;
        totalFoundItems: number;
        totalRecoveryRequests: number;
        recoveredItems: number;
        pendingReports: number;
        pendingRequests: number;
      };
      recentRequests: {
        _id: string;
        itemName: string;
        claimantName: string;
        status: RecoveryStatus;
        createdAt: string;
      }[];
    }>('/admin/dashboard'),

  getAdminUsers: (search = '') =>
    apiFetch<{
      users: (User & { reportsCount: number; requestsCount: number })[];
    }>(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  toggleUserStatus: (id: string, isActive: boolean) =>
    apiFetch<{ user: { _id: string; fullName: string; isActive: boolean } }>(
      `/admin/users/${id}/status`,
      {
        method: 'PUT',
        body: JSON.stringify({ isActive }),
      }
    ),

  getAdminReports: (params: { type?: string; status?: string; search?: string } = {}) => {
    const sp = new URLSearchParams();
    if (params.type) sp.set('type', params.type);
    if (params.status) sp.set('status', params.status);
    if (params.search) sp.set('search', params.search);
    const qs = sp.toString();
    return apiFetch<{
      reports: {
        _id: string;
        reportType: 'lost' | 'found';
        itemName: string;
        category: string;
        location: string;
        date: string;
        status: string;
        reporterName: string;
        imageUrl: string;
        description: string;
        createdAt: string;
      }[];
    }>(`/admin/reports${qs ? `?${qs}` : ''}`);
  },

  moderateReport: (type: 'lost' | 'found', id: string, status: string) =>
    apiFetch<{ item: LostItem | FoundItem }>(`/admin/items/${type}/${id}/moderate`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  getAdminAnalytics: () => apiFetch<AdminAnalyticsData>('/admin/analytics'),
};
