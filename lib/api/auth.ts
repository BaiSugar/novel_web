import { API_ENDPOINTS, AUTH_UI_TEXT, MOCK_AUTH_ACCOUNT } from "@/lib/config/constants";
import { appConfig } from "@/lib/config/env";
import type { AuthSession, AuthUser, LoginRequest, LogoutRequest, RegisterRequest } from "@/types/api";

import { requestApi } from "./client";
import { clearAuthTokens, clearAuthCookie, clearCredentials, getRefreshToken, saveCredentials, setAuthCookie, storeAuthTokens } from "./authTokenStore";

const AUTH_KEY = "kose_mock_auth";

export interface MockUser {
  nickname: string;
  email: string;
  avatar: string;
}

const MOCK_USER: MockUser = {
  nickname: "创作者",
  email: MOCK_AUTH_ACCOUNT.email,
  avatar: "",
};

const MOCK_AUTH_USER: AuthUser = {
  id: 1,
  username: MOCK_AUTH_ACCOUNT.username,
  email: MOCK_USER.email,
  role: "AUTHOR",
  status: "ACTIVE",
  lastLoginAt: null,
  createdAt: "2026-05-09T00:00:00.000Z",
  updatedAt: "2026-05-09T00:00:00.000Z",
};

const MOCK_SESSION: AuthSession = {
  user: MOCK_AUTH_USER,
  tokens: {
    accessToken: "mock-access-token",
    refreshToken: "mock-refresh-token",
    expiresIn: 900,
  },
};

function validateMockLogin(request: LoginRequest) {
  const account = request.account.trim();
  const password = request.password;
  const accountMatched = account === MOCK_AUTH_ACCOUNT.username || account === MOCK_AUTH_ACCOUNT.email;

  if (!accountMatched || password !== MOCK_AUTH_ACCOUNT.password) {
    throw new Error(AUTH_UI_TEXT.mockInvalidCredentials);
  }
}

function persistSession(session: AuthSession, rememberMe?: boolean) {
  storeAuthTokens(session.tokens, rememberMe);
  return session;
}

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;

  if (appConfig.useMock) {
    return localStorage.getItem(AUTH_KEY) === "1";
  }

  return Boolean(getRefreshToken());
}

export async function register(request: RegisterRequest) {
  if (appConfig.useMock) {
    localStorage.setItem(AUTH_KEY, "1");
    setAuthCookie();
    return persistSession({
      ...MOCK_SESSION,
      user: {
        ...MOCK_SESSION.user,
        username: request.username,
        email: request.email,
      },
    });
  }

  const response = await requestApi<AuthSession>(API_ENDPOINTS.auth.register, {
    method: "POST",
    body: request,
    auth: false,
  });

  setAuthCookie();
  return persistSession(response.data);
}

export function login(account: string, password: string): Promise<AuthSession>;
export function login(request: LoginRequest): Promise<AuthSession>;
export async function login(accountOrRequest: string | LoginRequest, password?: string) {
  const request =
    typeof accountOrRequest === "string"
      ? { account: accountOrRequest, password: password ?? "" }
      : accountOrRequest;

  const rememberMe = request.rememberMe ?? false;
  delete request.rememberMe;

  if (appConfig.useMock) {
    validateMockLogin(request);
    localStorage.setItem(AUTH_KEY, "1");

    if (rememberMe) {
      saveCredentials({ account: request.account, password: request.password });
    } else {
      clearCredentials();
    }

    setAuthCookie();
    return persistSession(MOCK_SESSION, rememberMe);
  }

  const response = await requestApi<AuthSession>(API_ENDPOINTS.auth.login, {
    method: "POST",
    body: request,
    auth: false,
  });

  if (rememberMe) {
    saveCredentials({ account: request.account, password: request.password });
  } else {
    clearCredentials();
  }

  setAuthCookie();
  persistSession(response.data, rememberMe);

  // 存储 token 后验证 token 有效性（与后端 /v1/auth/me 确认）
  await fetchCurrentUser();

  return response.data;
}

export async function refreshAuthSession(refreshToken = getRefreshToken()) {
  if (!refreshToken) {
    clearAuthTokens();
    return null;
  }

  if (appConfig.useMock) {
    return persistSession(MOCK_SESSION);
  }

  const response = await requestApi<AuthSession>(API_ENDPOINTS.auth.refresh, {
    method: "POST",
    body: { refreshToken },
    auth: false,
  });

  return persistSession(response.data);
}

export async function logout(refreshToken = getRefreshToken()): Promise<void> {
  if (appConfig.useMock) {
    localStorage.removeItem(AUTH_KEY);
    clearAuthTokens();
    clearAuthCookie();
    return;
  }

  try {
    if (refreshToken) {
      const body: LogoutRequest = { refreshToken };
      await requestApi<boolean>(API_ENDPOINTS.auth.logout, {
        method: "POST",
        body,
      });
    }
  } finally {
    clearAuthTokens();
    clearAuthCookie();
  }
}

export async function fetchCurrentUser() {
  const response = await requestApi<AuthUser>(API_ENDPOINTS.auth.me, {
    method: "GET",
  });

  return response.data;
}