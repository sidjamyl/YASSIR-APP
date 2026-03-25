"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      if (session?.user?.droits_id === 1) {
        router.replace(`/passeport/${session.user.id}`);
      } else {
        router.push("/dashboard");
      }
    } else if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, session, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Chargement de l'application...</p>
    </div>
  );
}
