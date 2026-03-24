"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { useLocale } from "@/components/providers/locale-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";
import { authSchema, onboardingSchema } from "@/domain/schemas";
import type { z } from "zod";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";

type AuthValues = z.infer<typeof authSchema>;

export function AuthPageClient() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";
  const supabase = isSupabaseConfigured() ? getBrowserSupabase() : null;

  const [loading, setLoading] = React.useState(false);
  const [needsOnboarding, setNeedsOnboarding] = React.useState(false);
  const [userId, setUserId] = React.useState<string | null>(null);

  const loginForm = useForm<AuthValues>({ resolver: zodResolver(authSchema) });
  const registerForm = useForm<AuthValues>({ resolver: zodResolver(authSchema) });

  const onboardingForm = useForm<z.infer<typeof onboardingSchema>>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      interests: ["football", "cs2"],
      play_style: "balanced",
      notifications: { match: true, ai: true, tournament: true },
    },
  });

  async function afterAuth(uid: string) {
    if (!supabase) return;
    const { data: profile } = await supabase.from("profiles").select("interests").eq("id", uid).single();
    if (profile && (!profile.interests || profile.interests.length === 0)) {
      setUserId(uid);
      setNeedsOnboarding(true);
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function onLogin(values: AuthValues) {
    if (!supabase) {
      toast({ title: t("auth.configureSupabase"), description: "Add keys to .env.local first." });
      return;
    }
    setLoading(true);
    const { error, data } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    setLoading(false);
    if (error) {
      toast({ title: t("auth.signIn"), description: error.message, variant: "destructive" });
      return;
    }
    await afterAuth(data.user.id);
  }

  async function onRegister(values: AuthValues) {
    if (!supabase) {
      toast({ title: t("auth.configureSupabase"), description: "Add keys to .env.local first." });
      return;
    }
    setLoading(true);
    const { error, data } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
    });
    setLoading(false);
    if (error) {
      toast({ title: t("auth.createAccount"), description: error.message, variant: "destructive" });
      return;
    }
    if (data.user) await afterAuth(data.user.id);
  }

  async function onOnboarding(values: z.infer<typeof onboardingSchema>) {
    if (!supabase || !userId) return;
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        interests: values.interests,
        play_style: values.play_style,
        notification_prefs: values.notifications,
      })
      .eq("id", userId);
    setLoading(false);
    if (error) {
      toast({ title: "Could not save profile", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: t("auth.continue"), description: "Preferences saved." });
    router.push(next);
    router.refresh();
  }

  const interests = [
    { id: "football", label: "Football" },
    { id: "basketball", label: "Basketball" },
    { id: "cs2", label: "CS2" },
    { id: "dota2", label: "Dota 2" },
    { id: "lol", label: "LoL" },
    { id: "boxing", label: "Boxing" },
  ] as const;

  if (!isSupabaseConfigured()) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4">
        <ThemeToggle />
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t("auth.configureSupabase")}</CardTitle>
            <CardDescription>{t("auth.configureSupabaseDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/">Back home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4 py-12">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg">
          <Card className="glass">
            <CardHeader>
              <CardTitle>{t("auth.onboarding")}</CardTitle>
              <CardDescription>{t("auth.onboardingDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-6" onSubmit={onboardingForm.handleSubmit(onOnboarding)}>
                <div className="space-y-2">
                  <Label>{t("auth.interests")}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {interests.map((i) => (
                      <label key={i.id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={onboardingForm.watch("interests").includes(i.id)}
                          onCheckedChange={(c) => {
                            const cur = onboardingForm.getValues("interests");
                            if (c) onboardingForm.setValue("interests", [...cur, i.id]);
                            else onboardingForm.setValue(
                              "interests",
                              cur.filter((x) => x !== i.id)
                            );
                          }}
                        />
                        {i.label}
                      </label>
                    ))}
                  </div>
                  {onboardingForm.formState.errors.interests && (
                    <p className="text-xs text-destructive">Pick at least one.</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{t("auth.playStyle")}</Label>
                  <div className="flex gap-2">
                    {(["aggressive", "balanced", "safe"] as const).map((s) => (
                      <Button
                        key={s}
                        type="button"
                        variant={onboardingForm.watch("play_style") === s ? "default" : "outline"}
                        onClick={() => onboardingForm.setValue("play_style", s)}
                      >
                        {locale === "ru" && s === "aggressive"
                          ? "агрессивный"
                          : locale === "ru" && s === "balanced"
                            ? "сбалансированный"
                            : locale === "ru" && s === "safe"
                              ? "осторожный"
                              : s}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t("auth.notifications")}</Label>
                  <div className="space-y-2 text-sm">
                    {(["match", "ai", "tournament"] as const).map((k) => (
                      <label key={k} className="flex items-center gap-2">
                        <Checkbox
                          checked={onboardingForm.watch(`notifications.${k}`)}
                          onCheckedChange={(c) =>
                            onboardingForm.setValue(`notifications.${k}`, Boolean(c))
                          }
                        />
                        {k === "match"
                          ? t("auth.matchMoments")
                          : k === "ai"
                            ? t("auth.aiSuggestions")
                            : t("auth.tournamentUpdates")}
                      </label>
                    ))}
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("auth.continue")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4 flex items-center gap-1">
        <LanguageToggle />
        <ThemeToggle />
      </div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-xl">
        <Card className="glass border-border/60 shadow-2xl">
          <CardHeader className="space-y-2">
            <CardTitle className="text-2xl">{t("auth.welcomeBack")}</CardTitle>
            <CardDescription>{t("auth.signInDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login">
              <TabsList className="grid w-full grid-cols-2 rounded-lg bg-muted/70 p-1">
                <TabsTrigger value="login" className="rounded-md data-[state=active]:bg-background">
                  {t("auth.signIn")}
                </TabsTrigger>
                <TabsTrigger value="register" className="rounded-md data-[state=active]:bg-background">
                  {t("auth.createAccount")}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="login" className="mt-4">
                <form className="space-y-4" onSubmit={loginForm.handleSubmit(onLogin)}>
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("auth.email")}</Label>
                    <Input id="email" type="email" {...loginForm.register("email")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">{t("auth.password")}</Label>
                    <Input id="password" type="password" {...loginForm.register("password")} />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("auth.signIn")}
                  </Button>
                </form>
              </TabsContent>
              <TabsContent value="register" className="mt-4">
                <form className="space-y-4" onSubmit={registerForm.handleSubmit(onRegister)}>
                  <div className="space-y-2">
                    <Label htmlFor="remail">{t("auth.email")}</Label>
                    <Input id="remail" type="email" {...registerForm.register("email")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rpassword">{t("auth.password")}</Label>
                    <Input id="rpassword" type="password" {...registerForm.register("password")} />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("auth.createAccount")}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              <Link href="/" className="underline">
                {t("auth.backToLanding")}
              </Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
