import { z } from "zod";

export const eventTypeSchema = z.enum([
  "goal",
  "shot",
  "danger",
  "penalty",
  "foul",
  "save",
  "kill",
  "team_fight",
  "objective",
]);

export const playStyleSchema = z.enum(["aggressive", "balanced", "safe"]);

export const sportInterestSchema = z.enum([
  "football",
  "basketball",
  "cs2",
  "dota2",
  "lol",
  "boxing",
]);

export const onboardingSchema = z.object({
  interests: z.array(sportInterestSchema).min(1),
  play_style: playStyleSchema,
  notifications: z.object({
    match: z.boolean(),
    ai: z.boolean(),
    tournament: z.boolean(),
  }),
});

export const predictionSubmitSchema = z.object({
  match_id: z.string().uuid(),
  event_type: eventTypeSchema,
  predicted_match_time_ms: z.number().int().min(0),
});

export const adminPushEventSchema = z.object({
  match_id: z.string().uuid(),
  event_type: eventTypeSchema,
  match_time_ms: z.number().int().min(0),
  home_score: z.number().int().optional(),
  away_score: z.number().int().optional(),
  payload: z.record(z.unknown()).optional(),
});

export const adminCreateTournamentSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  sport: z.string().optional(),
  starts_at: z.string(),
  ends_at: z.string(),
  score_multiplier: z.number().min(0.5).max(5).default(1),
});

export const adminCreateMatchSchema = z.object({
  tournament_id: z.string().uuid().nullable().optional(),
  home_team: z.string().min(1),
  away_team: z.string().min(1),
  sport: z.string().min(1),
  stream_url: z.string().url().optional().or(z.literal("")),
  status: z.enum(["scheduled", "live", "finished"]).default("live"),
});

export const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
