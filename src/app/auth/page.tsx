import { Suspense } from "react";
import { AuthPageClient } from "@/features/auth/auth-page";

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <AuthPageClient />
    </Suspense>
  );
}
