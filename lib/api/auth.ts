// 认证 API：根据环境变量 NEXT_PUBLIC_USE_MOCK 切换 mock / 真实 API
//
// 关键设计：
//   1. mock 逻辑直接内联在 USE_MOCK 条件分支中，不使用 import("@/lib/mock")
//      确保生产构建时 mock 代码不会被打包
//   2. 默认走 mock：只有显式设置 NEXT_PUBLIC_USE_MOCK=false 时才走真实 API
//      避免因 .env 未被加载导致异常
//   3. process.env.NEXT_PUBLIC_USE_MOCK 在构建时被内联为常量
//      当值为 "false" 时，整个 USE_MOCK 分支为 dead code，Turbopack tree-shaking 移除
//   4. 组件统一从 @/lib/api 导入，切换只需改 .env 一行
//
// 本地开发：  不设置或 NEXT_PUBLIC_USE_MOCK=true  → 使用 localStorage mock
// 生产构建：  NEXT_PUBLIC_USE_MOCK=false → mock 代码被 tree-shaking 完全剔除

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const AUTH_KEY = "kose_mock_auth";

export interface MockUser {
  nickname: string;
  email: string;
  avatar: string;
}

const MOCK_USER: MockUser = {
  nickname: "创作者",
  email: "creator@example.com",
  avatar: "",
};

export function isLoggedIn(): boolean {
  if (!USE_MOCK) return false;
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_KEY) === "1";
}

export function login(_email: string, _password: string): MockUser {
  if (!USE_MOCK) throw new Error("真实 API 尚未实现");
  localStorage.setItem(AUTH_KEY, "1");
  return MOCK_USER;
}

export function logout(): void {
  if (!USE_MOCK) return;
  localStorage.removeItem(AUTH_KEY);
}