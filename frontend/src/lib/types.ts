// Mirrors backend/app/schemas.py. Change both together.

export type ReviewStatus = "pending" | "approved" | "rejected";
export type MemberStatus = ReviewStatus | "suspended";
export type Role = "member" | "admin";
export type EventKind = "satsang" | "group_prayer" | "meeting";
export type EventFormat = "online" | "in_person" | "hybrid";

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  introduction: string | null;
  role: Role;
  status: MemberStatus;
  wants_announcement_emails: boolean;
  created_at: string;
}

export interface SiteConfig {
  google_enabled: boolean;
  donations_enabled: boolean;
  nonprofit_legal_name: string;
  nonprofit_ein: string;
}

export interface SevaNeed {
  id: string;
  title: string;
  details: string;
  people_needed: number;
  people_signed_up: number;
  signed_up: boolean;
  volunteers: string[];
}

export interface SangatEvent {
  id: string;
  kind: EventKind;
  format: EventFormat;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  capacity: number | null;
  cancelled: boolean;
  status: ReviewStatus;
  host_name: string | null;
  attending_count: number;
  my_party_size: number | null;
  can_manage: boolean;
  details_visible: boolean;
  venue: string | null;
  address: string | null;
  parking_notes: string | null;
  meeting_url: string | null;
  seva_needs: SevaNeed[];
}

export interface Prayer {
  id: string;
  title: string;
  body: string;
  author_name: string | null;
  is_anonymous: boolean;
  is_mine: boolean;
  status: ReviewStatus;
  prayed_count: number;
  i_prayed: boolean;
  created_at: string;
}

export interface Reflection {
  id: string;
  title: string;
  body: string;
  author_name: string;
  visibility: "members" | "public";
  is_mine: boolean;
  status: ReviewStatus;
  created_at: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  category: string;
  provider: "youtube" | "spotify";
  external_id: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  created_at: string;
  emailed_at: string | null;
  email_recipient_count: number;
}

export interface Reading {
  id: string;
  title: string;
  body: string;
  source: string;
  source_url: string | null;
}

export interface ReviewItem {
  type: "event" | "prayer" | "reflection";
  id: string;
  title: string;
  body: string;
  author_name: string | null;
  detail: string;
  created_at: string;
}

export interface DonationSummary {
  total_paid_cents: number;
  paid_count: number;
  donations: {
    id: string;
    donor_name: string;
    donor_email: string;
    amount_cents: number;
    status: "pending" | "paid" | "expired" | "refunded";
    created_at: string;
  }[];
}
