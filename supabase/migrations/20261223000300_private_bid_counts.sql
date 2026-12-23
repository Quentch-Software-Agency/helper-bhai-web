alter table public.tasks
  add column if not exists bids_count integer not null default 0 check (bids_count >= 0);

update public.tasks t
set bids_count = (
  select count(*)::integer
  from public.bids b
  where b.task_id = t.id and b.status <> 'withdrawn'
);

create or replace function public.sync_task_bid_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'INSERT' then
    update public.tasks
    set bids_count = (
      select count(*)::integer
      from public.bids b
      where b.task_id = old.task_id and b.status <> 'withdrawn'
    )
    where id = old.task_id;
  end if;

  if tg_op <> 'DELETE' then
    update public.tasks
    set bids_count = (
      select count(*)::integer
      from public.bids b
      where b.task_id = new.task_id and b.status <> 'withdrawn'
    )
    where id = new.task_id;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_task_bid_count_after_change on public.bids;
create trigger sync_task_bid_count_after_change
  after insert or update or delete on public.bids
  for each row execute function public.sync_task_bid_count();

drop policy if exists "bids_helper_update_own_pending" on public.bids;
create policy "bids_helper_update_own_pending" on public.bids
  for update to authenticated
  using (helper_id = (select auth.uid()) and status = 'pending')
  with check (helper_id = (select auth.uid()) and status in ('pending', 'withdrawn'));
