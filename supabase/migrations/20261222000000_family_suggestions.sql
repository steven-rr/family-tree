-- Family suggestions: relatives send suggestions with a family code,
-- approvers (signed in with Google) review them.
-- Nobody can read or write these tables from the browser except approvers;
-- relatives' suggestions arrive only through the submit-suggestion function.

create table public.approvers (
  email text primary key,
  added_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  family_code_hash text,           -- SHA-256 of the normalized family code
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  type text not null check (type in ('correction', 'new_person', 'photo', 'note')),
  person_id text not null,
  payload jsonb not null default '{}'::jsonb,   -- changes / newPerson / relation
  submitter_name text not null,
  submitter_relation text not null,
  source text,
  note text,
  photo_path text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'needs_info')),
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text,
  commit_sha text
);
create index suggestions_status_idx on public.suggestions (status, created_at desc);

alter table public.approvers enable row level security;
alter table public.settings enable row level security;
alter table public.suggestions enable row level security;

create function public.is_approver()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.approvers
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke execute on function public.is_approver() from public, anon;
grant execute on function public.is_approver() to authenticated;

create policy "approvers see approvers" on public.approvers
  for select to authenticated using (public.is_approver());

create policy "approvers read settings" on public.settings
  for select to authenticated using (public.is_approver());
create policy "approvers change the family code" on public.settings
  for update to authenticated using (public.is_approver()) with check (public.is_approver());

create policy "approvers read suggestions" on public.suggestions
  for select to authenticated using (public.is_approver());
-- No insert/update/delete policies: writes go through the server functions.

-- Private bucket for photos waiting for review.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('suggestion-photos', 'suggestion-photos', false, 2097152, array['image/jpeg', 'image/png']);

create policy "approvers view suggested photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'suggestion-photos' and public.is_approver());

-- Only approvers may create an account (turn this on under
-- Authentication > Hooks > Before User Created). Relatives never sign in.
create function public.hook_only_approvers(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.approvers
    where lower(email) = lower(coalesce(event -> 'user' ->> 'email', ''))
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', 'Only approvers can sign in.'
  ));
end;
$$;
revoke execute on function public.hook_only_approvers(jsonb) from public, anon, authenticated;
grant execute on function public.hook_only_approvers(jsonb) to supabase_auth_admin;
grant select on public.approvers to supabase_auth_admin;
