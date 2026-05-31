"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { isLoggedIn } from "@/lib/api/auth";

const HomePage = dynamic(
  () => import("@/components/home/homePage").then((module) => module.HomePage),
  { ssr: false },
);

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/login");
    }
  }, [router]);

  return <HomePage />;
}
