export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_URL.length > 10 &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
