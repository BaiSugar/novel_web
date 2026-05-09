import type { Metadata } from "next";
import { Instrument_Sans, Merriweather } from "next/font/google";

import { MessageProvider } from "@/components/messageProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import "./globals.css";

const instrumentSansHeading = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
});

const merriweather = Merriweather({
  subsets: ["latin"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "AI 网文创作工作台",
  description: "面向中文网文创作者的 AI 灵感生成、工作流与作品管理平台。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={cn("font-serif", merriweather.variable, instrumentSansHeading.variable)}>
      <body>
        <TooltipProvider>
          {children}
          <MessageProvider />
        </TooltipProvider>
      </body>
    </html>
  );
}
