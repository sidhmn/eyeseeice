-- Submitting reports, with photos and spam limits. Only the server may call submit_report.

alter table public.reports add column photo_path text unique;
grant select (photo_path) on public.reports to anon, authenticated;

-- New reports must go through submit_report, so nothing can skip the limits.
revoke insert, update on public.reports from service_role;

-- One row per recent submission. Holds a keyed hash of the sender's IP address, never the address,
-- and is not linked to the report.
create table private.submissions (
  sender_hash text not null,
  created_at timestamptz not null default now()
);

create function public.clear_old_submissions() returns void
language sql security definer set search_path = ''
as $$
  delete from private.submissions where created_at <= now() - interval '1 hour';
$$;

-- Returns no rows when a limit is reached: 5 an hour per sender, 100 an hour in total.
create function public.submit_report(
  sender_hash text,
  report_location text,
  report_description text,
  has_photo boolean
) returns table (id uuid, photo_path text)
language plpgsql security definer set search_path = ''
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  -- One at a time, so simultaneous requests cannot slip past the limits.
  perform pg_advisory_xact_lock(hashtext('public.submit_report'));
  perform public.clear_old_submissions();

  if (select count(*) from private.submissions) >= 100
    or (select count(*) from private.submissions s
        where s.sender_hash = submit_report.sender_hash) >= 5
  then
    return;
  end if;

  insert into private.submissions (sender_hash) values (submit_report.sender_hash);

  return query
    insert into public.reports as r (id, location, description, photo_path)
    values (
      new_id,
      report_location,
      report_description,
      case when has_photo then new_id || '.jpg' end
    )
    returning r.id, r.photo_path;
end;
$$;

revoke all on function public.clear_old_submissions() from public, anon, authenticated;
revoke all on function public.submit_report(text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.clear_old_submissions() to service_role;
grant execute on function public.submit_report(text, text, text, boolean) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 5242880, array['image/jpeg']);

-- The rules on public.reports apply inside this subquery, so a photo is visible to exactly the
-- people who can see its report.
create policy "Photos are as visible as their report"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'report-photos'
  and exists (select 1 from public.reports r where r.photo_path = objects.name)
);
