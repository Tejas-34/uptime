// API client for the Uptime Monitor backend
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (res.status === 401) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Unauthorized');
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(res.status, error.code || 'ERROR', error.message || res.statusText);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

// ── Auth ────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  name: string;
  pictureUrl: string | null;
  status: string;
  createdAt: string;
  accountId: string;
  isRoot: boolean;
  role: string;
  permissions: string[];
  iamUsername?: string | null;
  rootEmail?: string | null;
  assignedProjectIds?: string[];
  workspaceName?: string | null;
}

export const auth = {
  me: () => fetchApi<User>('/api/auth/me'),
  loginUrl: () => `${API_BASE}/oauth2/authorization/google`,
  iamLogin: (accountIdentifier: string, username: string, password: string) =>
    fetchApi<User>('/api/auth/iam/login', {
      method: 'POST',
      body: JSON.stringify({ accountIdentifier, username, password }),
    }),
  logout: () => fetchApi<void>('/api/auth/logout', { method: 'POST' }),
  logoutUrl: () => `${API_BASE}/api/auth/logout`,
  sendTestEmail: () => fetchApi<{ status: string; message: string }>('/api/auth/test-email', { method: 'POST' }),
};

// ── Projects ────────────────────────────────────────────
export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  monitorCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
}

export interface UpdateProjectRequest {
  name: string;
  description?: string;
}

export const projects = {
  list: () => fetchApi<Project[]>('/api/projects'),
  get: (id: string) => fetchApi<Project>(`/api/projects/${id}`),
  create: (data: CreateProjectRequest) =>
    fetchApi<Project>('/api/projects', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: UpdateProjectRequest) =>
    fetchApi<Project>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    fetchApi<void>(`/api/projects/${id}`, { method: 'DELETE' }),
};

// ── IAM Sub-Users ───────────────────────────────────────
export interface IamUser {
  id: string;
  rootUserId: string;
  username: string;
  name: string | null;
  role: string;
  permissions: string;
  permissionList: string[];
  status: string;
  assignedProjectIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateIamUserRequest {
  username: string;
  name?: string;
  password: string;
  role?: string;
  permissions?: string;
  assignedProjectIds?: string[];
}

export interface UpdateIamUserRequest {
  name?: string;
  role?: string;
  permissions?: string;
  status?: string;
  password?: string;
  assignedProjectIds?: string[];
}

export const iam = {
  list: () => fetchApi<IamUser[]>('/api/iam/users'),
  get: (id: string) => fetchApi<IamUser>(`/api/iam/users/${id}`),
  create: (data: CreateIamUserRequest) =>
    fetchApi<IamUser>('/api/iam/users', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: UpdateIamUserRequest) =>
    fetchApi<IamUser>(`/api/iam/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    fetchApi<void>(`/api/iam/users/${id}`, { method: 'DELETE' }),
};

// ── Monitors ────────────────────────────────────────────
export interface Monitor {
  id: string;
  projectId?: string;
  projectName?: string;
  name: string;
  url: string;
  httpMethod: string;
  expectedStatusCode: number;
  intervalSeconds: number;
  timeoutMs: number;
  enabled: boolean;
  currentStatus: string;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMonitorRequest {
  name: string;
  url: string;
  projectId?: string;
  httpMethod?: string;
  expectedStatusCode?: number;
  intervalSeconds?: number;
  timeoutMs?: number;
}

export interface UpdateMonitorRequest {
  name?: string;
  url?: string;
  projectId?: string;
  httpMethod?: string;
  expectedStatusCode?: number;
  intervalSeconds?: number;
  timeoutMs?: number;
}

export const monitors = {
  list: (projectId?: string) =>
    fetchApi<Monitor[]>(projectId ? `/api/monitors?projectId=${encodeURIComponent(projectId)}` : '/api/monitors'),
  get: (id: string) => fetchApi<Monitor>(`/api/monitors/${id}`),
  create: (data: CreateMonitorRequest) =>
    fetchApi<Monitor>('/api/monitors', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: UpdateMonitorRequest) =>
    fetchApi<Monitor>(`/api/monitors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    fetchApi<void>(`/api/monitors/${id}`, { method: 'DELETE' }),
  pause: (id: string) =>
    fetchApi<Monitor>(`/api/monitors/${id}/pause`, { method: 'POST' }),
  resume: (id: string) =>
    fetchApi<Monitor>(`/api/monitors/${id}/resume`, { method: 'POST' }),
};

// ── Check Results ───────────────────────────────────────
export interface CheckResult {
  id: number;
  status: string;
  httpStatus: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
  checkedAt: string;
}

export const checks = {
  list: (monitorId: string, page = 0, size = 50) =>
    fetchApi<CheckResult[]>(`/api/monitors/${monitorId}/checks?page=${page}&size=${size}`),
};

// ── Statistics ──────────────────────────────────────────
export interface UptimeStatistics {
  period: string;
  uptimePercentage: number;
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  avgResponseTimeMs: number;
  minResponseTimeMs: number;
  maxResponseTimeMs: number;
  totalDowntimeSeconds: number;
}

export const statistics = {
  get: (monitorId: string) =>
    fetchApi<UptimeStatistics[]>(`/api/monitors/${monitorId}/statistics`),
};

// ── Notifications ───────────────────────────────────────
export interface NotificationSettings {
  id: string;
  monitorId: string;
  emailEnabled: boolean;
  notifyOnDown: boolean;
  notifyOnRecovery: boolean;
}

export interface UpdateNotificationSettingsRequest {
  emailEnabled: boolean;
  notifyOnDown: boolean;
  notifyOnRecovery: boolean;
}

export const notifications = {
  get: (monitorId: string) =>
    fetchApi<NotificationSettings>(`/api/monitors/${monitorId}/notifications`),
  update: (monitorId: string, data: UpdateNotificationSettingsRequest) =>
    fetchApi<NotificationSettings>(`/api/monitors/${monitorId}/notifications`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// ── Generic Pagination ──────────────────────────────────
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

// ── Alerts (Notification Events) ────────────────────────
export interface AlertEvent {
  id: string;
  monitorId: string;
  monitorName: string;
  projectId: string;
  projectName: string;
  type: string; // 'DOWN' | 'RECOVERY' | 'TEST' | 'SLOW'
  channel: string;
  recipient: string;
  status: string; // 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED'
  errorMessage?: string | null;
  createdAt: string;
}

export const alerts = {
  list: (params?: {
    search?: string;
    type?: string;
    status?: string;
    page?: number;
    size?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.type && params.type !== 'ALL') query.append('type', params.type);
    if (params?.status && params.status !== 'ALL') query.append('status', params.status);
    if (params?.page !== undefined) query.append('page', params.page.toString());
    if (params?.size !== undefined) query.append('size', params.size.toString());
    const qs = query.toString();
    return fetchApi<PageResponse<AlertEvent>>(qs ? `/api/alerts?${qs}` : '/api/alerts');
  },
  test: () =>
    fetchApi<{ status: string; message: string }>('/api/alerts/test', {
      method: 'POST',
    }),
};

// ── Workspace Details ───────────────────────────────────
export interface WorkspaceDetails {
  accountId: string;
  workspaceName: string;
  rootEmail: string;
  signInUrl: string;
}

export const workspace = {
  get: () => fetchApi<WorkspaceDetails>('/api/workspace'),
  updateName: (workspaceName: string) =>
    fetchApi<WorkspaceDetails>('/api/workspace', {
      method: 'PUT',
      body: JSON.stringify({ workspaceName }),
    }),
};

// ── Auth Audit Logs ─────────────────────────────────────
export interface AuthAuditLog {
  id: string;
  actorType: string;
  actorName?: string;
  eventType: string; // 'LOGIN' | 'LOGOUT'
  location?: string;
  ipAddress?: string;
  sessionDuration?: string;
  createdAt: string;
}

export const auditLogs = {
  list: (params?: { eventType?: string; page?: number; size?: number }) => {
    const query = new URLSearchParams();
    if (params?.eventType && params.eventType !== 'ALL')
      query.append('eventType', params.eventType);
    if (params?.page !== undefined) query.append('page', params.page.toString());
    if (params?.size !== undefined) query.append('size', params.size.toString());
    const qs = query.toString();
    return fetchApi<PageResponse<AuthAuditLog>>(
      qs ? `/api/auth/audit-logs?${qs}` : '/api/auth/audit-logs'
    );
  },
};

// ── Global User Notification Preferences ───────────────
export interface UserNotificationPreferences {
  emailEnabled: boolean;
  notifyOnDown: boolean;
  notifyOnRecovery: boolean;
  notifyOnSlow: boolean;
  slowThresholdMs: number;
  repeatReminder: string;
  mutedProjectIds: string[];
}

export const userSettings = {
  getNotifications: () =>
    fetchApi<UserNotificationPreferences>('/api/settings/notifications'),
  updateNotifications: (data: UserNotificationPreferences) =>
    fetchApi<UserNotificationPreferences>('/api/settings/notifications', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// ── Aggregated Overview Telemetry ───────────────────────
export interface OverviewData {
  overallHealthScore: number;
  overallHealthStatus: string;
  operationalSummary: {
    total: number;
    up: number;
    down: number;
    paused: number;
  };
  alertBanner?: {
    hasActiveIncident: boolean;
    message: string;
    details: string;
  };
  projectSummaries: Array<{
    id: string;
    name: string;
    badgeInitial: string;
    badgeColor: string;
    monitorCount: number;
    uptimePercentage: number;
    statusPill: string;
    statusLevel: string;
  }>;
  recentIncidents: Array<{
    monitorId: string;
    monitorName: string;
    projectName: string;
    status: string;
    description: string;
    timestamp: string;
  }>;
  slowestMonitors: Array<{
    monitorId: string;
    monitorName: string;
    projectName: string;
    avgResponseTimeMs: number;
    relativePercent: number;
  }>;
}

export const overview = {
  get: () => fetchApi<OverviewData>('/api/overview'),
};

