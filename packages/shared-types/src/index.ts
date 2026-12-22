export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
  meta?: Record<string, unknown>;
  timestamp: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface HealthCheckResult {
  status: 'ok' | 'degraded' | 'error';
  service: string;
  environment: string;
  timestamp: string;
  uptime: number;
  database: {
    status: 'connected' | 'disconnected';
    latencyMs?: number;
  };
}

export type AdminRoleType = 'SUPER_ADMIN' | 'ADMIN';
export type AccountStatusType = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: AdminRoleType;
  status: AccountStatusType;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminLoginResponse {
  admin: AdminProfile;
  mustChangePassword: boolean;
}

export interface AdminTemporaryPasswordResponse {
  admin: AdminProfile;
  temporaryPassword: string;
  expiresAt: string;
}
