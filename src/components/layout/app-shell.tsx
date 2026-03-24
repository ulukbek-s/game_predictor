import { AppHeader } from "@/components/layout/app-header";

export function AppShell({
  children,
  email,
  userId,
}: {
  children: React.ReactNode;
  email?: string | null;
  userId?: string | null;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-background via-background to-secondary/20">
      <AppHeader email={email} userId={userId} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
