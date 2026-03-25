import { Suspense } from "react";
import AuthErrorComponent from "./AuthErrorComponent";

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div>Chargement en cours...</div>}>
      <AuthErrorComponent />
    </Suspense>
  );
}
