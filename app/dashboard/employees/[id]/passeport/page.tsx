"use client";
import { useRouter, useParams } from "next/navigation";
import { useEffect } from "react";

export default function RedirectPasseport() {
  const router = useRouter();
  const params = useParams();
  useEffect(() => {
    router.replace(`/passeport/${params.id}`);
  }, [params.id, router]);
  return null;
}