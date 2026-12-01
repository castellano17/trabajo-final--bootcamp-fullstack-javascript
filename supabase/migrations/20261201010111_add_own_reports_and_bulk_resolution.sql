create policy "Reporters read their own reports"
  on public.reports for select
  to authenticated
  using (reported_by = (select auth.uid()));

create function public.resolve_review_reports(
  target_review_id uuid,
  new_status public.report_status
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_count integer;
begin
  if coalesce((select private.current_user_role()) not in ('moderator', 'admin'), true) then
    raise exception 'Only moderators and admins can resolve reports'
      using errcode = 'insufficient_privilege';
  end if;

  if new_status = 'pending' then
    raise exception 'A report can only be resolved as accepted or rejected'
      using errcode = 'invalid_parameter_value';
  end if;

  update public.reports
  set status = new_status, resolved_by = (select auth.uid()), resolved_at = now()
  where review_id = target_review_id and status = 'pending';

  get diagnostics resolved_count = row_count;

  if resolved_count = 0 then
    raise exception 'The review has no pending reports'
      using errcode = 'no_data_found';
  end if;

  return resolved_count;
end;
$$;

revoke execute on function public.resolve_review_reports(uuid, public.report_status) from public, anon;

grant execute on function public.resolve_review_reports(uuid, public.report_status) to authenticated;
