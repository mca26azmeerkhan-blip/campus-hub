-- Run once in the Supabase SQL editor.
create table allowed_users (email text primary key check (email = lower(email)));
insert into allowed_users values
  ('dean@gnims.com'), ('rao@gnims.com'), ('iyer@gnims.com'), ('shah@gnims.com'), ('deshpande@gnims.com'),
  ('ananya.shah@gnims.com'), ('kabir.mehta@gnims.com'), ('mca26.sangeeta.maurya@gnims.com'),
  ('rohan.patel@gnims.com'), ('sara.khan@gnims.com');

create table devices (
  user_id uuid references auth.users on delete cascade,
  device_id text,
  name text,
  push_token text,
  trusted boolean not null default false,
  primary key (user_id, device_id)
);
create table verified_sessions (
  session_id uuid primary key,
  user_id uuid references auth.users on delete cascade,
  device_id text not null
);
create table login_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  session_id uuid not null,
  device_id text not null,
  device_name text,
  code_hash text not null,
  status text not null default 'pending',
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes'
);
-- No policies on purpose: only the Edge Function (service role) can touch these.
alter table allowed_users enable row level security;
alter table devices enable row level security;
alter table verified_sessions enable row level security;
alter table login_requests enable row level security;

-- Use in every future table policy:  using (public.is_verified())
create function public.is_verified() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.verified_sessions
    where session_id = (auth.jwt() ->> 'session_id')::uuid)
$$;

-- Enable under Authentication > Hooks > Before User Created.
create function public.only_college(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.allowed_users where email = lower(event->'user'->>'email')) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'This email is not in the college records.'));
end $$;
grant execute on function public.only_college to supabase_auth_admin;
revoke execute on function public.only_college from anon, authenticated, public;
