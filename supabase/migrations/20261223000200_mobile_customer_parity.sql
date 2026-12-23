alter table public.profiles
  add column if not exists email text,
  add column if not exists address text;

alter table public.tasks
  add column if not exists photos jsonb not null default '[]'::jsonb,
  add column if not exists poster_reviewed boolean not null default false,
  add column if not exists helper_reviewed boolean not null default false;

alter table public.payment_methods
  add column if not exists account text,
  add column if not exists bank_name text,
  add column if not exists branch text;

create table if not exists public.task_reviews (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (task_id, reviewer_id)
);
alter table public.task_reviews enable row level security;
create policy "task_reviews_read_participants" on public.task_reviews for select to authenticated
  using (reviewer_id = (select auth.uid()) or reviewee_id = (select auth.uid()) or (select public.is_admin()));
create policy "task_reviews_insert_completed_participant" on public.task_reviews for insert to authenticated
  with check (reviewer_id = (select auth.uid()) and exists (
    select 1 from public.tasks t where t.id = task_id and t.status = 'completed'
      and ((t.poster_id = reviewer_id and t.helper_id = reviewee_id)
        or (t.helper_id = reviewer_id and t.poster_id = reviewee_id))
  ));

create or replace function public.start_task_work(p_task_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.tasks set status = 'in_progress'
  where id = p_task_id and helper_id = auth.uid() and status = 'assigned';
  if not found then raise exception 'Task cannot be started by this account'; end if;
end;
$$;

create or replace function public.review_task(p_task_id uuid, p_rating integer, p_comment text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare t public.tasks%rowtype; target uuid;
begin
  select * into t from public.tasks where id = p_task_id for update;
  if not found or t.status <> 'completed' then raise exception 'Task is not ready for a review'; end if;
  if t.poster_id = auth.uid() then target := t.helper_id;
  elsif t.helper_id = auth.uid() then target := t.poster_id;
  else raise exception 'Only task participants can review'; end if;
  insert into public.task_reviews(task_id, reviewer_id, reviewee_id, rating, comment)
  values (p_task_id, auth.uid(), target, p_rating, coalesce(p_comment, ''));
  update public.tasks set poster_reviewed = poster_reviewed or (poster_id = auth.uid()),
    helper_reviewed = helper_reviewed or (helper_id = auth.uid()) where id = p_task_id;
end;
$$;
revoke all on function public.start_task_work(uuid) from public;
revoke all on function public.review_task(uuid, integer, text) from public;
grant execute on function public.start_task_work(uuid) to authenticated;
grant execute on function public.review_task(uuid, integer, text) to authenticated;
