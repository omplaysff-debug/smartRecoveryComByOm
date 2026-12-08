-- CampusTrace Smart Campus Recovery System — Supabase PostgreSQL Schema
-- Run this script in your Supabase Dashboard -> SQL Editor for project mhvzaqjsojwgueleyovj

create table if not exists public.users (
  id text primary key,
  full_name text not null,
  student_id text not null unique,
  email text not null unique,
  department text not null,
  year_of_study text not null,
  phone text not null,
  password_hash text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  is_active boolean not null default true,
  reset_token_hash text default '',
  reset_token_expires text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lost_items (
  id text primary key,
  item_name text not null,
  category text not null,
  description text not null,
  last_seen_location text not null,
  date_lost text not null,
  approximate_time text not null default '12:00',
  image_url text default '',
  contact_info text not null,
  status text not null default 'Active' check (status in ('Pending Review', 'Active', 'Matched', 'Recovered', 'Rejected')),
  reported_by text not null references public.users(id) on delete cascade,
  reporter_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.found_items (
  id text primary key,
  item_name text not null,
  category text not null,
  description text not null,
  found_location text not null,
  date_found text not null,
  found_time text not null default '12:00',
  image_url text default '',
  additional_info text default '',
  status text not null default 'Active' check (status in ('Pending Review', 'Active', 'Matched', 'Recovered', 'Rejected')),
  reported_by text not null references public.users(id) on delete cascade,
  reporter_name text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recovery_requests (
  id text primary key,
  found_item_id text not null references public.found_items(id) on delete cascade,
  lost_item_id text references public.lost_items(id) on delete set null,
  claimant_id text not null references public.users(id) on delete cascade,
  proof_of_ownership text not null,
  additional_details text default '',
  status text not null default 'Pending' check (status in ('Pending', 'Under Review', 'Approved', 'Rejected', 'Recovered')),
  admin_notes text default '',
  reviewed_by text references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  type text not null check (type in ('match_found', 'recovery_submitted', 'recovery_updated', 'item_status_changed')),
  title text not null,
  message text not null,
  related_item_id text default '',
  related_item_type text default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lost_items_reported_by on public.lost_items(reported_by);
create index if not exists idx_found_items_reported_by on public.found_items(reported_by);
create index if not exists idx_recovery_requests_claimant on public.recovery_requests(claimant_id);
create index if not exists idx_notifications_user_id on public.notifications(user_id);

-- Enable Row Level Security
alter table public.users enable row level security;
alter table public.lost_items enable row level security;
alter table public.found_items enable row level security;
alter table public.recovery_requests enable row level security;
alter table public.notifications enable row level security;

-- Policies enabling CampusTrace Express API access with the project publishable key.
-- For stricter production lock-down, add SUPABASE_SERVICE_ROLE_KEY in environment secrets
-- and restrict these policies to service_role only.
drop policy if exists "campustrace_users_access" on public.users;
create policy "campustrace_users_access" on public.users for all using (true) with check (true);

drop policy if exists "campustrace_lost_items_access" on public.lost_items;
create policy "campustrace_lost_items_access" on public.lost_items for all using (true) with check (true);

drop policy if exists "campustrace_found_items_access" on public.found_items;
create policy "campustrace_found_items_access" on public.found_items for all using (true) with check (true);

drop policy if exists "campustrace_recovery_requests_access" on public.recovery_requests;
create policy "campustrace_recovery_requests_access" on public.recovery_requests for all using (true) with check (true);

drop policy if exists "campustrace_notifications_access" on public.notifications;
create policy "campustrace_notifications_access" on public.notifications for all using (true) with check (true);
