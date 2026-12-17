export interface SessionClaims {
  sub: string;
  exp?: number;
  sid?: string;
  azp?: string;
  [claim: string]: unknown;
}

export interface AtlasUser {
  id: string;
  clerk_id: string;
  email: string;
  created_at: string;
  last_logged_in: string | null;
}

export interface AtlasEvent {
  id: string;
  created_by: string;
  subject: string;
  color: string;
  created_at: string;
  active_time: string;
  event_title: string;
}

export interface AtlasReminder {
  id: string;
  event_id: string;
  created_by: string;
  reminder_due: string;
  created_at: string;
  subject: string;
  event_title: string;
}

export interface AtlasEventWithReminders extends AtlasEvent {
  reminders: AtlasReminder[];
}

export interface OwnData {
  user: AtlasUser;
  events: AtlasEventWithReminders[];
  reminders: AtlasReminder[];
}

export interface AuthContext {
  clerkUserId: string;
  user: AtlasUser;
}
