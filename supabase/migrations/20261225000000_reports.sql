-- Sighting reports and who may see them.
--
--   Visitors    read approved reports that have not expired. They cannot write.
--   Moderators  read every report and may only change its status.
--   Server      (service_role) inserts reports after validating them.

create type public.report_status as enum ('pending', 'approved', 'rejected');

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- Length limits match LIMITS in src/lib/reports.ts.
  location text not null check (location ~ '\S' and char_length(location) <= 120),
  description text not null check (description ~ '\S' and char_length(description) <= 500),
  status public.report_status not null default 'pending',
  created_at timestamptz not null default now(),
  -- Counted from submission, so a late approval cannot publish an old sighting as new.
  expires_at timestamptz not null default now() + interval '6 hours',
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  check (expires_at > created_at)
);

create index reports_status_created_at_idx on public.reports (status, created_at desc);

-- Having an account is not enough to moderate. The project owner adds rows here by hand.
create table public.moderators (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- The API does not expose this schema.
create schema private;

-- Runs as its owner so that policies can check membership without exposing the moderator list.
create function private.is_moderator() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.moderators where user_id = (select auth.uid()));
$$;

revoke all on function private.is_moderator() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_moderator() to authenticated;

-- Records the reviewer on the server, so a client cannot fake it.
create function private.record_review() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.reviewed_at := now();
  new.reviewed_by := auth.uid();
  return new;
end;
$$;

revoke all on function private.record_review() from public;

create trigger record_review
before update of status on public.reports
for each row when (old.status is distinct from new.status)
execute function private.record_review();

-- Supabase may grant API roles full access to new tables, so start from nothing.
revoke all on public.reports, public.moderators from public, anon, authenticated, service_role;

-- reviewed_at and reviewed_by are left out: every signed-in user shares the "authenticated" role,
-- so granting them would let non-moderators see who approved a report.
grant select (id, location, description, status, created_at, expires_at)
  on public.reports to anon, authenticated;
grant update (status) on public.reports to authenticated;
grant select on public.moderators to authenticated;
grant select, insert, update, delete on public.reports to service_role;

alter table public.reports enable row level security;
alter table public.moderators enable row level security;

create policy "Anyone can read approved, current reports"
on public.reports for select to anon, authenticated
using (status = 'approved' and expires_at > now());

create policy "Moderators can read every report"
on public.reports for select to authenticated
using ((select private.is_moderator()));

create policy "Moderators can approve or reject reports"
on public.reports for update to authenticated
using ((select private.is_moderator()))
with check ((select private.is_moderator()) and status <> 'pending');

create policy "Moderators can see their own membership"
on public.moderators for select to authenticated
using (user_id = (select auth.uid()));
