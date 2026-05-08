// Mock 认证模块：使用 localStorage 模拟登录状态

const AUTH_KEY = "kose_mock_auth";

export interface MockUser {
  nickname: string;
  email: string;
  avatar: string;
}

const MOCK_USER: MockUser = {
  nickname: "创作者",
  email: "test@123.com",
  avatar: "",
};

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_KEY) === "1";
}

export function login(_email: string, _password: string): MockUser {
  localStorage.setItem(AUTH_KEY, "1");
  return MOCK_USER;
}

export function logout(): void {
  localStorage.removeItem(AUTH_KEY);
}