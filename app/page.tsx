"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { isLoggedIn } from "@/lib/api/auth";

const HomePage = dynamic(
  () => import("@/components/home/homePage").then((module) => module.HomePage),
  { ssr: false },
);

export default function Home() {
  const router = useRouter();
  const [canRenderHome, setCanRenderHome] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/login");
      return;
    }

    setCanRenderHome(true);
  }, [router]);

  if (!canRenderHome) {
    return null;
  }

  return <HomePage />;
}
