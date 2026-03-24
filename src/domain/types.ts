export type Sport =
  | "football"
  | "basketball"
  | "cs2"
  | "dota2"
  | "lol"
  | "boxing";

export type PlayStyle = "aggressive" | "balanced" | "safe";

export type EventType =
  | "goal"
  | "shot"
  | "danger"
  | "penalty"
  | "foul"
  | "save"
  | "kill"
  | "team_fight"
  | "objective";

export type MatchStatus = "scheduled" | "live" | "finished";

export type RiskLevel = "low" | "medium" | "high";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  interests: string[];
  play_style: PlayStyle;
  notification_prefs: Record<string, boolean>;
  is_admin: boolean;
  total_score: number;
  streak_current: number;
  streak_best: number;
  predictions_count: number;
  settled_predictions: number;
  correct_predictions: number;
  avg_error_ms: number | null;
  created_at: string;
}

export interface Tournament {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sport: string | null;
  starts_at: string;
  ends_at: string;
  score_multiplier: number;
}

export interface MatchRoom {
  id: string;
  tournament_id: string | null;
  home_team: string;
  away_team: string;
  sport: string;
  status: MatchStatus;
  stream_url: string | null;
  match_clock_ms: number;
  home_score: number;
  away_score: number;
  started_at: string | null;
  metadata: Record<string, unknown>;
}

export interface MatchEvent {
  id: string;
  match_id: string;
  event_type: EventType | string;
  match_time_ms: number;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  match_id: string;
  event_type: EventType | string;
  predicted_match_time_ms: number;
  created_at: string;
  settled_at: string | null;
  actual_match_time_ms: number | null;
  error_ms: number | null;
  points_awarded: number | null;
  is_spam_penalized: boolean | null;
}

export interface EventDetection {
  id: string;
  match_id: string;
  label: string;
  confidence: number;
  match_time_ms: number;
  pipeline_status: string;
  explanation: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  total_points: number;
  rank: number;
  prev_rank?: number;
  accuracy: number;
  streak: number;
}

export interface AIInsight {
  risk: RiskLevel;
  confidence: number;
  headline: string;
  explanation: string;
  should_predict_now: boolean;
  window_seconds: number;
}

export interface ScoringResult {
  points: number;
  error_ms: number;
  tier: "exact" | "great" | "good" | "partial" | "miss";
  breakdown: string;
}
