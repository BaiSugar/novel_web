"use client";

import { BookOpen, Eye, EyeOff, Sparkles, Wand, Workflow } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { login } from "@/lib/api/auth";
import { loadCredentials } from "@/lib/api/authTokenStore";
import {
  AUTH_REGISTER_LIMITS,
  AUTH_UI_TEXT,
} from "@/lib/config/constants";
import { appMessage } from "@/lib/utils";

const FEATURES = [
  { icon: Wand, label: "AI 智能生成", desc: "一句话梗概即可生成完整网文方案" },
  { icon: Workflow, label: "工作流市场", desc: "探索并复用成熟的中文创作工作流" },
  { icon: BookOpen, label: "多题材支持", desc: "玄幻、都市、悬疑、言情都能快速起稿" },
];

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasAutoFilled = useRef(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (hasAutoFilled.current) {
      return;
    }

    hasAutoFilled.current = true;
    const timer = window.setTimeout(() => {
      const saved = loadCredentials();
      if (saved) {
        setEmail(saved.account);
        setPassword(saved.password);
        setRememberMe(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const handleLogin = async () => {
    if (submittingRef.current) {
      return;
    }

    const accountInput = email.trim();
    const passwordInput = password.trim();
    const validationMessage = !accountInput
      ? !passwordInput
        ? AUTH_UI_TEXT.loginRequiredAccountAndPassword
        : AUTH_UI_TEXT.loginRequiredAccount
      : !passwordInput
        ? AUTH_UI_TEXT.loginRequiredPassword
        : passwordInput.length < AUTH_REGISTER_LIMITS.passwordMinLength
          ? AUTH_UI_TEXT.loginPasswordTooShort
          : "";

    if (validationMessage) {
      setErrorMessage(validationMessage);
      appMessage.error(validationMessage);
      return;
    }

    setErrorMessage("");
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await login({ account: accountInput, password: passwordInput, rememberMe });
      router.push("/");
    } catch (error) {
      const message = error instanceof Error ? error.message : AUTH_UI_TEXT.loginFailed;
      setErrorMessage(message);
      appMessage.error(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary/90 via-primary to-primary/60 lg:flex lg:w-[55%]">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -left-40 -top-40 size-96 rounded-full bg-white" />
          <div className="absolute top-1/2 -right-20 size-64 rounded-full bg-white" />
          <div className="absolute -bottom-32 left-1/3 size-80 rounded-full bg-white" />
        </div>

        <div className="relative z-10 flex w-full flex-col justify-center px-16 xl:px-24">
          <div className="mb-10">
            <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <Sparkles className="size-7 text-white" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white xl:text-5xl">灵感写作</h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-white/80">
              面向中文网文创作者的 AI 创作工作台，从灵感、设定到章节结构，帮你更快落稿。
            </p>
          </div>

          <div className="space-y-5">
            {FEATURES.map((feature) => (
              <div key={feature.label} className="flex items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <feature.icon className="size-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white">{feature.label}</p>
                  <p className="text-sm text-white/70">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-16 text-sm text-white/50">已有超过 10,000 名创作者在这里整理灵感与作品结构</p>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary">
              <Sparkles className="size-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold">灵感写作</h1>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">
              {AUTH_UI_TEXT.loginTitle}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {AUTH_UI_TEXT.loginDescription}
            </p>
          </div>

          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleLogin();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="email">
                {AUTH_UI_TEXT.loginAccountLabel}
              </Label>
              <Input
                id="email"
                type="text"
                autoComplete="username"
                placeholder={AUTH_UI_TEXT.loginAccountPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">
                {AUTH_UI_TEXT.loginPasswordLabel}
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder={AUTH_UI_TEXT.loginPasswordPlaceholder}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors duration-200 hover:text-foreground active:scale-[0.97]"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
                <Checkbox
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked === true)}
                />
                {AUTH_UI_TEXT.loginRememberMe}
              </label>
              <Link href="#" className="text-primary hover:underline">
                {AUTH_UI_TEXT.loginForgotPassword}
              </Link>
            </div>

            {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

            <Button className="w-full" size="lg" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? AUTH_UI_TEXT.loginSubmitting
                : AUTH_UI_TEXT.loginSubmit}
            </Button>
          </form>

          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-3 text-muted-foreground">
                  {AUTH_UI_TEXT.loginDivider}
                </span>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {AUTH_UI_TEXT.loginSwitchPrompt}{" "}
              <Link
                href="/register"
                className="font-medium text-primary transition-colors duration-200 hover:underline"
              >
                {AUTH_UI_TEXT.loginSwitchAction}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}