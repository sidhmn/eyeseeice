-- Optional map pins. Three decimal places is about 100 meters, so exact spots are never stored.

alter table public.reports
  add column latitude numeric(5, 3) check (latitude between -90 and 90),
  add column longitude numeric(6, 3) check (longitude between -180 and 180),
  add constraint reports_pin_is_complete check ((latitude is null) = (longitude is null));

grant select (latitude, longitude) on public.reports to anon, authenticated;

-- Adding parameters makes a new function, so the old one has to go.
drop function public.submit_report(text, text, text, boolean);

-- Returns no rows when a limit is reached: 5 an hour per sender, 100 an hour in total.
create function public.submit_report(
  sender_hash text,
  report_location text,
  report_description text,
  has_photo boolean,
  pin_latitude double precision default null,
  pin_longitude double precision default null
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
    insert into public.reports as r (id, location, description, photo_path, latitude, longitude)
    values (
      new_id,
      report_location,
      report_description,
      case when has_photo then new_id || '.jpg' end,
      pin_latitude,
      pin_longitude
    )
    returning r.id, r.photo_path;
end;
$$;

revoke all on function
  public.submit_report(text, text, text, boolean, double precision, double precision)
  from public, anon, authenticated;
grant execute on function
  public.submit_report(text, text, text, boolean, double precision, double precision)
  to service_role;
