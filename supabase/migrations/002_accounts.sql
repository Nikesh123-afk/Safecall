-- SafeCall accounts (optional): email + password, so a family can be restored on a new phone.
-- Run once in Supabase after 001_init.sql: SQL editor → paste → Run.
-- For instant sign-up in a demo, turn off Authentication → Sign In / Providers → Email →
-- "Confirm email". With it on, people confirm by email first and then log in.
--
-- Without an account every phone stays anonymous, exactly as before. Creating an account moves
-- this phone's anonymous membership onto the account (start_transfer → sign up → finish_transfer).
--
-- What the server can see: the account's email, and which circle it belongs to.
-- What it cannot see: the family key. The backup holds it locked with a random account key, and
-- that account key is itself locked with a secret derived from the password on the phone.

create table account_backups (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  key_locked text not null,    -- the account key, locked with the password
  circle_id uuid references circles on delete set null,
  member_id uuid,
  seed_locked text,            -- the family key, locked with the account key
  key_version int,
  updated_at timestamptz not null default now()
);

alter table account_backups enable row level security;
create policy backup_own on account_backups for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- One-time tokens that move an anonymous phone's memberships onto an account.
-- No policies: only the two functions below read or write this table.
create table transfers (
  token_hash text primary key,
  from_user uuid not null,
  expires_at timestamptz not null
);
alter table transfers enable row level security;

-- Called by the anonymous phone just before it signs up or logs in.
-- The token itself stays on the phone; the server only keeps its SHA-256.
create function start_transfer(p_token_hash text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from transfers t where t.from_user = auth.uid() or t.expires_at < now();
  insert into transfers (token_hash, from_user) values (p_token_hash, auth.uid())
    on conflict (token_hash) do nothing;
  update transfers t set expires_at = now() + interval '1 day' where t.token_hash = p_token_hash;
end $$;

-- Called by the account right after sign-up or log-in: takes over the anonymous phone's
-- memberships and returns every circle the account is now in, with its member id.
create function finish_transfer(p_token text)
returns table (circle_id uuid, member_id uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  src uuid;
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  delete from transfers t
    where t.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
      and t.expires_at > now()
    returning t.from_user into src;
  if src is not null and src <> me then
    -- Already in the same circle on the account: keep the account's row, drop the phone's.
    delete from members m
      where m.user_id = src
        and m.circle_id in (select m2.circle_id from members m2 where m2.user_id = me);
    update members m set user_id = me where m.user_id = src;
    update circles c set created_by = me where c.created_by = src;
    delete from join_attempts j where j.user_id = src;
  end if;
  return query select m.circle_id, m.id from members m where m.user_id = me;
end $$;

revoke execute on function start_transfer(text) from anon;
revoke execute on function finish_transfer(text) from anon;
grant execute on function start_transfer(text) to authenticated;
grant execute on function finish_transfer(text) to authenticated;
