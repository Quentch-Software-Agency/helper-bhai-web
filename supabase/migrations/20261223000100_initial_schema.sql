create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'HelperBhai user',
  username text unique,
  phone text,
  role text not null default 'seeker' check (role in ('seeker', 'helper', 'both')),
  avatar_url text,
  locale text not null default 'bn' check (locale in ('bn', 'en')),
  district text,
  rating numeric(3, 2) not null default 5,
  jobs_done integer not null default 0 check (jobs_done >= 0),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  name_en text not null,
  name_bn text not null,
  icon text not null default 'cat_other',
  color text not null default '#F36B16',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_bn text not null default '',
  description text not null,
  description_bn text not null default '',
  category_id text not null references public.categories (id),
  budget integer not null check (budget > 0),
  payment_type text not null default 'wallet' check (payment_type in ('wallet', 'cash')),
  district text not null,
  area text,
  show_area boolean not null default true,
  status text not null default 'open' check (status in ('open', 'assigned', 'in_progress', 'completed', 'cancelled')),
  poster_id uuid not null references public.profiles (id),
  poster_name text not null,
  helper_id uuid references public.profiles (id),
  accepted_bid_id uuid,
  agreed_amount integer check (agreed_amount is null or agreed_amount > 0),
  work_done boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  helper_id uuid not null references public.profiles (id) on delete cascade,
  helper_name text not null,
  amount integer not null check (amount > 0),
  delivery_hours integer not null check (delivery_hours between 1 and 720),
  message text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'withdrawn')),
  helper_rating numeric(3, 2) not null default 5,
  helper_jobs integer not null default 0,
  created_at timestamptz not null default now(),
  unique (task_id, helper_id)
);

alter table public.tasks
  drop constraint if exists tasks_accepted_bid_id_fkey;
alter table public.tasks
  add constraint tasks_accepted_bid_id_fkey foreign key (accepted_bid_id) references public.bids (id);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  type text not null check (type in ('top_up', 'withdrawal', 'escrow_hold', 'escrow_release', 'payment')),
  amount integer not null check (amount <> 0),
  status text not null default 'completed' check (status in ('completed', 'pending', 'held')),
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('bkash', 'nagad', 'bank')),
  account_name text not null,
  masked_account text not null,
  is_default boolean not null default false,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'system',
  is_read boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists tasks_feed_idx on public.tasks (is_active, status, created_at desc);
create index if not exists tasks_poster_idx on public.tasks (poster_id, created_at desc);
create index if not exists bids_task_idx on public.bids (task_id, created_at desc);
create index if not exists wallet_transactions_user_idx on public.wallet_transactions (user_id, created_at desc);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create unique index if not exists payment_methods_one_default_idx on public.payment_methods (user_id) where is_default;

create or replace function public.is_admin()
returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  if exists (
    select 1 from public.app_settings
    where key = 'new_user_signup' and value = 'false'::jsonb
  ) then
    raise exception 'New account registration is currently disabled';
  end if;
  insert into public.profiles (id, full_name, username, phone, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'HelperBhai user'),
    nullif(new.raw_user_meta_data ->> 'username', ''),
    new.phone,
    case when requested_role in ('seeker', 'helper', 'both') then requested_role else 'seeker' end
  ) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

create or replace function public.prevent_customer_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_admin() then
    new.is_suspended := old.is_suspended;
    new.rating := old.rating;
    new.jobs_done := old.jobs_done;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_admin_fields on public.profiles;
create trigger protect_profile_admin_fields
  before update on public.profiles
  for each row execute function public.prevent_customer_role_escalation();

create or replace function public.prevent_payment_verification_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_admin() then
    new.is_verified := old.is_verified;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_payment_method_verification on public.payment_methods;
create trigger protect_payment_method_verification
  before update on public.payment_methods
  for each row execute function public.prevent_payment_verification_changes();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.bids enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.payment_methods enable row level security;
alter table public.notifications enable row level security;
alter table public.app_settings enable row level security;

create policy "profiles_read_self_or_admin" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles_update_self_or_admin" on public.profiles
  for update to authenticated using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

create policy "categories_read_active_or_admin" on public.categories
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "categories_admin_manage" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "tasks_read_active_or_admin" on public.tasks
  for select to anon, authenticated using (
    is_active or poster_id = (select auth.uid()) or helper_id = (select auth.uid()) or (select public.is_admin())
  );
create policy "tasks_create_as_self" on public.tasks
  for insert to authenticated with check (
    poster_id = (select auth.uid())
    and status = 'open'
    and helper_id is null
    and accepted_bid_id is null
    and agreed_amount is null
    and not work_done
    and is_active
    and exists (select 1 from public.categories c where c.id = category_id and c.is_active)
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and not p.is_suspended)
    and not exists (select 1 from public.app_settings s where s.key = 'maintenance_mode' and s.value = 'true'::jsonb)
    and (payment_type <> 'cash' or not exists (
      select 1 from public.app_settings s where s.key = 'cash_payments_enabled' and s.value = 'false'::jsonb
    ))
  );
create policy "tasks_admin_update" on public.tasks
  for update to authenticated using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "tasks_admin_delete" on public.tasks
  for delete to authenticated using ((select public.is_admin()));

create policy "bids_read_participant_or_admin" on public.bids
  for select to authenticated using (
    helper_id = (select auth.uid())
    or exists (select 1 from public.tasks t where t.id = task_id and t.poster_id = (select auth.uid()))
    or (select public.is_admin())
  );
create policy "bids_create_as_helper" on public.bids
  for insert to authenticated with check (
    helper_id = (select auth.uid())
    and status = 'pending'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role in ('helper', 'both') and not p.is_suspended)
    and helper_name = (select p.full_name from public.profiles p where p.id = (select auth.uid()))
    and helper_rating = (select p.rating from public.profiles p where p.id = (select auth.uid()))
    and helper_jobs = (select p.jobs_done from public.profiles p where p.id = (select auth.uid()))
    and exists (select 1 from public.tasks t where t.id = task_id and t.status = 'open' and t.poster_id <> (select auth.uid()))
  );
create policy "bids_admin_update" on public.bids
  for update to authenticated using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "wallet_read_self_or_admin" on public.wallet_transactions
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "payment_methods_owner_or_admin" on public.payment_methods
  for all to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check ((user_id = (select auth.uid()) and not is_verified) or (select public.is_admin()));
create policy "notifications_read_self_or_admin" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "notifications_update_self" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "app_settings_read" on public.app_settings
  for select to anon, authenticated using (true);
create policy "app_settings_admin_manage" on public.app_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function public.notify_task_owner_of_bid()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  selected_task public.tasks%rowtype;
begin
  select * into selected_task from public.tasks where id = new.task_id;
  insert into public.notifications (user_id, title, body, type, data)
  values (
    selected_task.poster_id,
    'New bid on your task',
    new.helper_name || ' sent a ৳' || new.amount::text || ' offer for ' || selected_task.title || '.',
    'bid',
    jsonb_build_object('task_id', selected_task.id, 'bid_id', new.id)
  );
  return new;
end;
$$;

drop trigger if exists notify_task_owner_after_bid on public.bids;
create trigger notify_task_owner_after_bid
  after insert on public.bids
  for each row execute function public.notify_task_owner_of_bid();

create or replace function public.cancel_task(p_task_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  selected_task public.tasks%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and is_suspended) then
    raise exception 'This account is suspended';
  end if;
  select * into selected_task from public.tasks where id = p_task_id for update;
  if not found or selected_task.poster_id <> auth.uid() then raise exception 'Only the task owner can cancel this task'; end if;
  if selected_task.status <> 'open' then raise exception 'Only open tasks can be cancelled'; end if;
  update public.tasks set status = 'cancelled' where id = selected_task.id;
end;
$$;

create or replace function public.accept_task_bid(p_bid_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  selected_bid public.bids%rowtype;
  selected_task public.tasks%rowtype;
  available_balance bigint;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and is_suspended) then
    raise exception 'This account is suspended';
  end if;
  select * into selected_bid from public.bids where id = p_bid_id for update;
  if not found then raise exception 'Bid not found'; end if;
  select * into selected_task from public.tasks where id = selected_bid.task_id for update;
  if selected_task.poster_id <> auth.uid() then raise exception 'Only the task owner can accept a bid'; end if;
  if exists (select 1 from public.profiles where id = selected_bid.helper_id and is_suspended) then
    raise exception 'This helper account is suspended';
  end if;
  if selected_task.status <> 'open' or selected_bid.status <> 'pending' then raise exception 'This task is no longer open'; end if;

  if selected_task.payment_type = 'wallet' then
    select coalesce(sum(amount), 0) into available_balance
    from public.wallet_transactions
    where user_id = auth.uid() and status in ('completed', 'held');
    if available_balance < selected_bid.amount then raise exception 'Insufficient wallet balance'; end if;
    insert into public.wallet_transactions (user_id, task_id, type, amount, status, description)
    values (auth.uid(), selected_task.id, 'escrow_hold', -selected_bid.amount, 'held', 'Held in escrow · ' || selected_task.title);
  end if;

  update public.bids set status = case when id = p_bid_id then 'accepted' else 'rejected' end
  where task_id = selected_task.id and status = 'pending';
  update public.tasks set status = 'assigned', helper_id = selected_bid.helper_id,
    accepted_bid_id = selected_bid.id, agreed_amount = selected_bid.amount where id = selected_task.id;
  insert into public.notifications (user_id, title, body, type, data)
  values (
    selected_bid.helper_id,
    'Your bid was accepted',
    'You were hired for ' || selected_task.title || '.',
    'task',
    jsonb_build_object('task_id', selected_task.id, 'bid_id', selected_bid.id)
  );
  return selected_task.id;
end;
$$;

create or replace function public.mark_task_work_done(p_task_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  selected_task public.tasks%rowtype;
begin
  if exists (select 1 from public.profiles where id = auth.uid() and is_suspended) then
    raise exception 'This account is suspended';
  end if;
  select * into selected_task from public.tasks where id = p_task_id for update;
  if not found or selected_task.helper_id <> auth.uid() or selected_task.status <> 'assigned' then
    raise exception 'Task cannot be marked done by this account';
  end if;
  update public.tasks set status = 'in_progress', work_done = true where id = selected_task.id;
  insert into public.notifications (user_id, title, body, type, data)
  values (
    selected_task.poster_id,
    'Work marked complete',
    (select full_name from public.profiles where id = selected_task.helper_id) || ' marked ' || selected_task.title || ' as done.',
    'task',
    jsonb_build_object('task_id', selected_task.id)
  );
end;
$$;

create or replace function public.release_task_escrow(p_task_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  selected_task public.tasks%rowtype;
begin
  if exists (select 1 from public.profiles where id = auth.uid() and is_suspended) then
    raise exception 'This account is suspended';
  end if;
  select * into selected_task from public.tasks where id = p_task_id for update;
  if not found or selected_task.poster_id <> auth.uid() then raise exception 'Only the task owner can release payment'; end if;
  if selected_task.status <> 'in_progress' or not selected_task.work_done then raise exception 'The helper has not marked the work done'; end if;
  if selected_task.payment_type = 'wallet' then
    insert into public.wallet_transactions (user_id, task_id, type, amount, status, description)
    values (selected_task.helper_id, selected_task.id, 'escrow_release', selected_task.agreed_amount, 'completed', 'Payout · ' || selected_task.title);
  end if;
  update public.tasks set status = 'completed' where id = selected_task.id;
  insert into public.notifications (user_id, title, body, type, data)
  values (
    selected_task.helper_id,
    'Task completed',
    'Payment for ' || selected_task.title || ' has been released.',
    'payment',
    jsonb_build_object('task_id', selected_task.id)
  );
end;
$$;

create or replace function public.set_default_payment_method(p_payment_method_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.payment_methods where id = p_payment_method_id and user_id = auth.uid()) then
    raise exception 'Payment method not found';
  end if;
  update public.payment_methods set is_default = false where user_id = auth.uid();
  update public.payment_methods set is_default = true where id = p_payment_method_id and user_id = auth.uid();
end;
$$;

revoke all on function public.accept_task_bid(uuid) from public;
revoke all on function public.cancel_task(uuid) from public;
revoke all on function public.mark_task_work_done(uuid) from public;
revoke all on function public.release_task_escrow(uuid) from public;
revoke all on function public.set_default_payment_method(uuid) from public;
grant execute on function public.accept_task_bid(uuid) to authenticated;
grant execute on function public.cancel_task(uuid) to authenticated;
grant execute on function public.mark_task_work_done(uuid) to authenticated;
grant execute on function public.release_task_escrow(uuid) to authenticated;
grant execute on function public.set_default_payment_method(uuid) to authenticated;

insert into public.categories (id, name_en, name_bn, icon, color, sort_order) values
  ('ac_repair', 'AC repair', 'এসি মেরামত', 'cat_ac', '#F59E0B', 1),
  ('cleaning', 'Cleaning', 'পরিষ্কার', 'cat_cleaning', '#10B981', 2),
  ('plumbing', 'Plumbing', 'প্লাম্বিং', 'cat_plumbing', '#3B82F6', 3),
  ('electrician', 'Electrical', 'ইলেকট্রিক', 'cat_electrician', '#F97316', 4),
  ('moving', 'Moving', 'বাসা বদল', 'cat_moving', '#8B5CF6', 5),
  ('digital', 'Digital help', 'ডিজিটাল সহায়তা', 'cat_digital', '#0EA5E9', 6),
  ('cooking', 'Cooking', 'রান্না', 'cat_cooking', '#EC4899', 7),
  ('painting', 'Painting', 'রং করা', 'cat_painting', '#D946EF', 8),
  ('handyman', 'Handyman', 'মিস্ত্রি', 'cat_handyman', '#B45309', 9),
  ('tutor', 'Tutoring', 'পড়ানো', 'cat_tutor', '#6366F1', 10)
on conflict (id) do update set name_en = excluded.name_en, name_bn = excluded.name_bn,
  icon = excluded.icon, color = excluded.color, sort_order = excluded.sort_order;

insert into public.app_settings (key, value) values
  ('cash_payments_enabled', 'true'::jsonb),
  ('maintenance_mode', 'false'::jsonb),
  ('new_user_signup', 'true'::jsonb)
on conflict (key) do nothing;

