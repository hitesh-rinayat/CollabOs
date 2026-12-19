export type UserRole = 'brand' | 'creator';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  city: string;
  state: string;
  is_active: boolean;
  is_sample: boolean;
  notification_prefs: {
    in_app_enabled: boolean;
    deadline_reminders: boolean;
    payment_reminders: boolean;
  };
  profile: Record<string, any>;
  created_at?: string;
}

export interface MatchFactorBreakdown {
  key: string;
  label: string;
  base_weight: number;
  normalized_weight: number;
  contribution: number;
  status: 'met' | 'partial' | 'missed' | 'excluded';
  detail: string;
}

export interface MatchResult {
  score: number;
  reasons: string[];
  missing_requirements: string[];
  concerns: string[];
  breakdown: MatchFactorBreakdown[];
}

export interface CreatorProfile {
  id: number;
  user_id: number;
  display_name: string;
  niche: string;
  secondary_niches: string[];
  city: string;
  state: string;
  instagram_url: string;
  youtube_url: string;
  followers: number;
  avg_views: number;
  engagement_rate: number;
  stats_source: string;
  languages: string[];
  collab_preferences: string;
  audience_info: Record<string, string>;
  portfolio_links: string[];
  starting_budget: number | null;
  bio: string;
  avatar_url: string;
  is_verified: boolean;
  is_sample: boolean;
  match?: MatchResult;
  note?: string;
}

export interface DeliverableSpec {
  type: 'ig_reel' | 'ig_story' | 'ig_post' | 'yt_short' | 'yt_video' | 'other';
  quantity: number;
  description: string;
}

export interface Campaign {
  id: number;
  brand_id: number;
  brand_name: string;
  brand_category: string;
  brand_location: string;
  brand_description?: string;
  brand_website?: string;
  title: string;
  description: string;
  industry: string;
  objective: string;
  product_service: string;
  target_audience: string;
  preferred_niche: string;
  city: string;
  state: string;
  platform: 'instagram' | 'youtube' | 'both';
  min_followers: number;
  max_followers: number | null;
  language: string;
  min_engagement_rate: number;
  deliverables: DeliverableSpec[];
  compensation_type: 'fixed' | 'range' | 'product' | 'paid_plus_product' | 'negotiable';
  budget_min: number;
  budget_max: number;
  product_details: string;
  application_deadline: string | null;
  start_date: string | null;
  submission_deadline: string | null;
  publication_deadline: string | null;
  status: 'draft' | 'published' | 'closed';
  cover_image_key: string;
  is_sample: boolean;
  created_at: string;
  applications_count?: number;
  collaborations_count?: number;
  application_status?: string | null;
  application_id?: number | null;
  match?: MatchResult;
}

export interface Application {
  id: number;
  campaign_id: number;
  creator_id: number;
  status: 'applied' | 'shortlisted' | 'negotiating' | 'accepted' | 'rejected' | 'withdrawn';
  proposed_price: number;
  content_concept: string;
  proposed_deliverables: string;
  expected_timeline: string;
  portfolio_links: string[];
  rejection_reason: string;
  is_sample: boolean;
  created_at: string;
  campaign?: Campaign | null;
  creator?: CreatorProfile | null;
  collaboration_id?: number | null;
  match?: MatchResult;
}

export interface PaymentSummary {
  agreed_amount: number;
  advance_amount: number;
  paid_amount: number;
  outstanding_balance: number;
  status: 'not_started' | 'advance_paid' | 'partially_paid' | 'fully_paid' | 'overdue';
  records_count: number;
  disclaimer: string;
}

export interface Collaboration {
  id: number;
  campaign_id: number;
  brand_id: number;
  creator_id: number;
  application_id: number;
  status:
    | 'accepted'
    | 'in_production'
    | 'submitted'
    | 'revision_requested'
    | 'approved'
    | 'published'
    | 'completed'
    | 'rejected';
  agreed_amount: number;
  compensation_type: string;
  product_details: string;
  advance_amount: number;
  deliverables_summary: string;
  publication_url: string;
  published_at: string | null;
  completion_note: string;
  started_at: string | null;
  completed_at: string | null;
  is_sample: boolean;
  campaign?: Campaign | null;
  brand?: Record<string, any> | null;
  creator?: CreatorProfile | null;
  payment_summary: PaymentSummary;
}

export interface MetaCategories {
  niches: string[];
  industries: string[];
  languages: string[];
  cities: Array<{ city: string; state: string }>;
  deliverable_types: Array<{ value: string; label: string }>;
  compensation_types: Array<{ value: string; label: string }>;
}

export interface AiStatus {
  mode: 'live' | 'demo';
  provider: string;
  banner: string;
}
