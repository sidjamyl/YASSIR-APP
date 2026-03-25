
import { Suspense } from "react";
import ResetPasswordForm from "./ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Réinitialiser le mot de passe</h1>
      <Suspense fallback={<div>Chargement du formulaire...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
