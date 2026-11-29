-- SafeCall sync: the server only stores and passes on locked (encrypted) data.
-- Run once in Supabase: SQL editor → paste → Run. Also turn on Authentication → Providers →
-- Anonymous sign-ins (each phone gets an id, no login screen).
--
-- What the server can see: which anonymous ids share a circle, and check-in times.
-- What it cannot see: the family key, daily words, names, roles, phone numbers, questions,
-- answers or alert text. Those are AES-256-GCM encrypted on the phone before sending.

create table circles (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid(),
  data_locked text,            -- family name, backup questions, saved contacts
  key_version int not null default 1,
  rekey_locked text,           -- after "Change family code": the new key, locked with the old one
  updated_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references circles on delete cascade,
  user_id uuid not null default auth.uid(),
  profile_locked text,         -- name, role, place, phone
  last_checkin_at timestamptz,
  created_at timestamptz not null default now(),
  unique (circle_id, user_id)
);

create table invites (
  circle_id uuid primary key references circles on delete cascade,
  code_hash text not null unique,  -- unique: two families can never share a live invite
  family_code_locked text not null,
  expires_at timestamptz not null
);

create table join_attempts (user_id uuid not null, at timestamptz not null default now());

create table alerts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references circles on delete cascade,
  message_locked text not null,
  created_at timestamptz not null default now()
);

alter table circles enable row level security;
alter table members enable row level security;
alter table invites enable row level security;
alter table join_attempts enable row level security;
alter table alerts enable row level security;

create function is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from members where circle_id = c and user_id = auth.uid()) $$;

create policy circle_read   on circles for select using (is_member(id) or created_by = auth.uid());
create policy circle_insert on circles for insert with check (created_by = auth.uid());
create policy circle_update on circles for update using (is_member(id)) with check (is_member(id));

-- "user_id = auth.uid()" too, so a phone can read back the row it has just inserted.
create policy member_read   on members for select using (user_id = auth.uid() or is_member(circle_id));
-- Only the circle's creator adds themselves directly; everyone else joins through join_circle.
create policy member_create on members for insert with check (
  user_id = auth.uid() and exists (select 1 from circles where id = circle_id and created_by = auth.uid())
);
create policy member_self   on members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Any member can remove any member (or leave). The app then changes the family code.
create policy member_remove on members for delete using (is_member(circle_id));

-- A member may only change their own profile and check-in time, never circle_id or user_id
-- (otherwise they could move their row into another family's circle).
revoke update on members from anon, authenticated;
grant update (profile_locked, last_checkin_at) on members to authenticated;

create policy invite_write  on invites for insert with check (is_member(circle_id));
create policy invite_delete on invites for delete using (is_member(circle_id));
create policy alert_read    on alerts for select using (is_member(circle_id));
create policy alert_write   on alerts for insert with check (is_member(circle_id));
-- No select policy on invites or join_attempts: only join_circle below reads them.

-- Join with an invite code. Codes are 12 random characters (about 59 bits), expire after
-- 10 minutes and work once; on top of that, each phone gets 10 tries an hour.
create function join_circle(p_code_hash text)
returns table (circle_id uuid, member_id uuid, family_code_locked text)
language plpgsql security definer set search_path = public as $$
declare
  inv invites;
  mid uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if (select count(*) from join_attempts j where j.user_id = auth.uid()
      and j.at > now() - interval '1 hour') >= 10 then
    raise exception 'rate_limited';
  end if;
  insert into join_attempts (user_id) values (auth.uid());
  select * into inv from invites i where i.code_hash = p_code_hash and i.expires_at > now();
  if not found then raise exception 'invalid_or_expired'; end if;
  insert into members (circle_id, user_id) values (inv.circle_id, auth.uid())
    on conflict (circle_id, user_id) do update set user_id = excluded.user_id
    returning id into mid;
  delete from invites i where i.circle_id = inv.circle_id;
  return query select inv.circle_id, mid, inv.family_code_locked;
end $$;

revoke execute on function join_circle(text) from anon;
grant execute on function join_circle(text) to authenticated;

-- Live updates: check-ins, members joining or leaving, new alerts, family code changes.
alter table members replica identity full;
alter publication supabase_realtime add table members, alerts, circles;
