-- TEQFIN Careers: step 11 = outreach activity log ("Called on 5 Dec, follow up 12 Dec").
-- Run this whole file ONCE in Supabase > SQL Editor, after 09_outreach.sql.
-- It is safe to run again.
--
-- Every call, email, meeting or note with a company is saved as one line in its history.
-- Logging a contact also updates the company automatically:
--   * "Last contacted" date and "Contacted by" channel
--   * "Next follow-up" date, when one is given
--   * status: To contact -> Contacted; Interested / Not interested when that was the outcome
-- Only staff and admins can see or add history. Anyone can delete their own lines; admins any line.

create table if not exists public.outreach_activity (
  id bigint generated always as identity primary key,
  company_id bigint not null references public.outreach_companies(id) on delete cascade,
  kind text not null check (kind in ('email','phone','in_person','linkedin','note')),
  outcome text check (outcome in ('no_reply','replied','interested','meeting','not_interested')),
  happened_on date not null default current_date,
  note text check (length(note) <= 2000),
  next_follow_up date,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists outreach_activity_company_idx on public.outreach_activity (company_id, happened_on desc);
create index if not exists outreach_activity_day_idx on public.outreach_activity (happened_on);
alter table public.outreach_activity enable row level security;

drop policy if exists "team reads outreach activity" on public.outreach_activity;
create policy "team reads outreach activity"
  on public.outreach_activity for select
  using (public.my_role() in ('staff','admin'));

drop policy if exists "team logs outreach activity" on public.outreach_activity;
create policy "team logs outreach activity"
  on public.outreach_activity for insert
  with check (public.my_role() in ('staff','admin') and created_by = auth.uid());

drop policy if exists "own or admin deletes outreach activity" on public.outreach_activity;
create policy "own or admin deletes outreach activity"
  on public.outreach_activity for delete
  using (public.my_role() = 'admin' or (public.my_role() = 'staff' and created_by = auth.uid()));

revoke all on table public.outreach_activity from anon, authenticated;
grant select, insert, delete on table public.outreach_activity to authenticated;

-- Keep the company row up to date from its newest history line.
create or replace function public.outreach_activity_apply()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.outreach_companies c set
    last_contacted = case when new.kind <> 'note'
                          then greatest(coalesce(c.last_contacted, new.happened_on), new.happened_on)
                          else c.last_contacted end,
    channel = case when new.kind <> 'note' and new.happened_on >= coalesce(c.last_contacted, new.happened_on)
                   then new.kind else c.channel end,
    next_follow_up = coalesce(new.next_follow_up, c.next_follow_up),
    status = case
      when c.status = 'partner' then c.status
      when new.outcome in ('interested','meeting') then 'interested'
      when new.outcome = 'not_interested' then 'not_interested'
      when new.next_follow_up is not null and c.status in ('to_contact','contacted') then 'follow_up'
      when new.kind <> 'note' and c.status = 'to_contact' then 'contacted'
      else c.status end
  where c.id = new.company_id;
  return new;
end;
$$;
revoke all on function public.outreach_activity_apply() from public, anon, authenticated;
drop trigger if exists outreach_activity_apply on public.outreach_activity;
create trigger outreach_activity_apply
  after insert on public.outreach_activity
  for each row execute function public.outreach_activity_apply();
