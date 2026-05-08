"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { HomePage } from "@/components/home/homePage";
import { isLoggedIn } from "@/lib/api/auth";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/login");
    }
  }, [router]);

  if (!isLoggedIn()) {
    return null;
  }

  return <HomePage />;
}
