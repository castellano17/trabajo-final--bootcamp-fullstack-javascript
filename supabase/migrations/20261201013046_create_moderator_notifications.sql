create table public.moderator_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  report_id uuid not null references public.reports (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (recipient_id, report_id)
);

create index moderator_notifications_report_id_idx
  on public.moderator_notifications (report_id);

create index moderator_notifications_unread_idx
  on public.moderator_notifications (recipient_id)
  where read_at is null;

alter table public.moderator_notifications enable row level security;

revoke all on public.moderator_notifications from anon, authenticated;
grant select on public.moderator_notifications to authenticated;
grant update (read_at) on public.moderator_notifications to authenticated;

create policy "Recipients read their notifications"
  on public.moderator_notifications for select
  to authenticated
  using (recipient_id = (select auth.uid()));

create policy "Recipients mark their notifications as read"
  on public.moderator_notifications for update
  to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));
