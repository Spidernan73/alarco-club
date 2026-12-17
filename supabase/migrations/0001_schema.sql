-- ALARCO CLUB: schema, row level security and RPCs (Step 3).
-- Mirrors the approved Step 1 design. Money is stored in integer cents (EUR).
-- Translatable text is jsonb {"el": "...", "en": "..."} with "el" required.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('member', 'supplier', 'admin');
create type public.access_tier as enum ('starter', 'vip'); -- ordered: starter < vip
create type public.application_kind as enum ('new', 'upgrade', 'renewal');
create type public.application_status as enum ('new', 'scheduled', 'installed', 'expired', 'cancelled');
create type public.time_slot as enum ('morning', 'midday', 'afternoon', 'evening');
create type public.payment_method as enum ('free', 'cash_on_site', 'card_on_site');
create type public.membership_status as enum ('active', 'expired', 'cancelled', 'superseded');
create type public.supplier_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.supplier_user_role as enum ('owner', 'editor');
create type public.offer_type as enum ('product', 'store_coupon', 'voucher');
create type public.offer_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'paused', 'archived');
create type public.discount_kind as enum ('percent', 'fixed_amount', 'free_shipping');
create type public.code_mode as enum ('none', 'shared', 'unique_pool');
create type public.code_status as enum ('available', 'assigned', 'void');
create type public.claim_status as enum ('active', 'redeemed', 'expired');
create type public.event_type as enum ('view', 'claim', 'outbound_click', 'favorite');
create type public.moderation_action as enum ('approve', 'reject', 'feature', 'unfeature', 'suspend', 'pause');
create type public.redemption_source as enum ('supplier_manual', 'supplier_import', 'eshop_webhook');

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- i18n(field, locale): requested locale, falling back to Greek.
create or replace function public.i18n(field jsonb, locale text default 'el') returns text
language sql immutable as $$
  select coalesce(nullif(field ->> locale, ''), field ->> 'el')
$$;

create or replace function public.has_el(field jsonb) returns boolean
language sql immutable as $$
  select field is not null and length(coalesce(field ->> 'el', '')) > 0
$$;

-- ---------------------------------------------------------------------------
-- A. Users and settings
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null default 'member',
  full_name text,
  phone text,
  email text,
  city text,
  region text,
  preferred_locale text not null default 'el' check (preferred_locale in ('el', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- B. Entry packages, applications and memberships
-- ---------------------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null check (public.has_el(name)),
  tagline jsonb,
  filter_model jsonb,
  features jsonb not null default '[]'::jsonb, -- array of i18n objects
  welcome_gift jsonb,
  cartridge_months int not null default 6,
  product_price_cents int not null default 0 check (product_price_cents >= 0),
  installation_fee_cents int not null default 0 check (installation_fee_cents >= 0),
  unlocks_tier public.access_tier not null,
  access_days int not null check (access_days > 0),
  is_active boolean not null default true,
  is_highlighted boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.filter_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  package_id uuid not null references public.packages,
  kind public.application_kind not null default 'new',
  status public.application_status not null default 'new',
  full_name text not null,
  phone text not null,
  city text not null,
  region text,
  email text,
  address text, -- filled in when the appointment is booked
  eligibility jsonb, -- reserved for the eligibility rules that come later
  locale text not null default 'el',
  preferred_date date,
  preferred_slot public.time_slot,
  scheduled_at timestamptz,
  installed_at timestamptz,
  -- prices are frozen at submission time
  price_cents int not null,
  installation_fee_cents int not null,
  payment_method public.payment_method,
  paid_at timestamptz,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index filter_applications_user_idx on public.filter_applications (user_id);
create index filter_applications_status_idx on public.filter_applications (status);

create table public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.filter_applications on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by uuid references public.profiles,
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  package_id uuid not null references public.packages,
  application_id uuid references public.filter_applications,
  tier public.access_tier not null,
  status public.membership_status not null default 'active',
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null, -- next cartridge change
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index memberships_user_idx on public.memberships (user_id, status);

-- ---------------------------------------------------------------------------
-- C. Suppliers, categories and offers
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null check (public.has_el(name)),
  icon text not null default 'tag',
  hue int not null default 210,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description jsonb,
  eshop_url text not null,
  category_id uuid references public.categories,
  contact_email text,
  logo_path text,
  initials text,
  hue int not null default 210,
  status public.supplier_status not null default 'pending',
  is_featured boolean not null default false,
  utm_defaults jsonb not null default '{"utm_source":"alarco_club","utm_medium":"perks"}'::jsonb,
  coupon_query_param text, -- e.g. 'coupon' when the e-shop supports auto-apply
  approved_at timestamptz,
  approved_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.supplier_users (
  supplier_id uuid not null references public.suppliers on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role public.supplier_user_role not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (supplier_id, user_id)
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers on delete cascade,
  category_id uuid not null references public.categories,
  type public.offer_type not null,
  status public.offer_status not null default 'draft',
  slug text unique not null,
  title jsonb not null check (public.has_el(title)),
  summary jsonb,
  description jsonb,
  terms jsonb,
  min_tier public.access_tier not null default 'starter', -- 'vip' = VIP only
  -- product
  original_price_cents int,
  member_price_cents int,
  -- store coupon
  discount_kind public.discount_kind,
  discount_value numeric(10, 2),
  min_order_cents int,
  -- voucher
  voucher_value_cents int,
  -- shared
  discount_percent int, -- badge and filters; derived in a trigger when possible
  est_savings_cents int not null default 0 check (est_savings_cents >= 0),
  destination_url text not null,
  code_mode public.code_mode not null default 'shared',
  auto_apply boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  per_member_limit int not null default 1 check (per_member_limit > 0),
  total_limit int,
  views_count int not null default 0,
  claims_count int not null default 0,
  clicks_count int not null default 0,
  is_featured boolean not null default false,
  featured_rank int,
  rejection_reason text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles,
  search tsvector generated always as (
    to_tsvector(
      'simple'::regconfig,
      coalesce(title ->> 'el', '') || ' ' || coalesce(title ->> 'en', '') || ' ' ||
      coalesce(summary ->> 'el', '') || ' ' || coalesce(summary ->> 'en', '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_product_prices check (
    type <> 'product' or (original_price_cents is not null and member_price_cents is not null
      and member_price_cents <= original_price_cents)
  ),
  constraint offers_coupon_discount check (type <> 'store_coupon' or discount_kind is not null),
  constraint offers_voucher_value check (type <> 'voucher' or voucher_value_cents is not null)
);
create index offers_supplier_idx on public.offers (supplier_id);
create index offers_status_idx on public.offers (status);
create index offers_search_idx on public.offers using gin (search);

create table public.offer_images (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers on delete cascade,
  storage_path text not null,
  alt jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- D. Codes and wallet
-- ---------------------------------------------------------------------------
create table public.code_batches (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers on delete cascade,
  imported_by uuid references public.profiles,
  inserted_count int not null default 0,
  duplicate_count int not null default 0,
  created_at timestamptz not null default now()
);

-- Codes are never readable by members. A member only receives one through
-- claim_offer(). For code_mode = 'shared' there is one row with is_shared.
create table public.offer_codes (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers on delete cascade,
  batch_id uuid references public.code_batches on delete set null,
  code text not null,
  is_shared boolean not null default false,
  status public.code_status not null default 'available',
  assigned_at timestamptz,
  created_at timestamptz not null default now(),
  unique (offer_id, code)
);
create index offer_codes_available_idx on public.offer_codes (offer_id) where status = 'available';

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers,
  user_id uuid not null references public.profiles on delete cascade,
  code_id uuid references public.offer_codes,
  code text,
  status public.claim_status not null default 'active',
  est_savings_cents int not null default 0,
  claimed_at timestamptz not null default now(),
  expires_at timestamptz,
  redeemed_at timestamptz,
  redemption_source public.redemption_source,
  clicked_at timestamptz
);
create index claims_user_idx on public.claims (user_id);
create index claims_offer_idx on public.claims (offer_id);

create table public.favorites (
  user_id uuid not null references public.profiles on delete cascade,
  offer_id uuid not null references public.offers on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, offer_id)
);

-- ---------------------------------------------------------------------------
-- E. Analytics and administration
-- ---------------------------------------------------------------------------
create table public.offer_events (
  id bigint generated always as identity primary key,
  offer_id uuid not null references public.offers on delete cascade,
  user_id uuid references public.profiles on delete set null,
  visitor_id text,
  type public.event_type not null,
  created_at timestamptz not null default now()
);
create index offer_events_offer_idx on public.offer_events (offer_id, type, created_at);

create table public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles,
  action public.moderation_action not null,
  supplier_id uuid references public.suppliers on delete cascade,
  offer_id uuid references public.offers on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  type text not null, -- e.g. 'cartridge_reminder'
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read_at);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles', 'packages', 'filter_applications', 'memberships',
    'categories', 'suppliers', 'offers', 'site_settings']
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Auth helpers (security definer so policies can use them without recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.is_supplier_member(p_supplier_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from supplier_users where supplier_id = p_supplier_id and user_id = auth.uid()
  )
$$;

create or replace function public.owns_offer(p_offer_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from offers o join supplier_users su on su.supplier_id = o.supplier_id
    where o.id = p_offer_id and su.user_id = auth.uid()
  )
$$;

-- Highest active tier of the signed-in user. Access does not expire for now:
-- site_settings.enforce_access_expiry = false keeps a lapsed membership usable.
create or replace function public.current_tier() returns public.access_tier
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then null
    when exists (select 1 from profiles where id = auth.uid() and role = 'admin')
      then 'vip'::access_tier
    else (
      select max(m.tier) from memberships m
      where m.user_id = auth.uid()
        and m.status = 'active'
        and (
          m.ends_at > now()
          or coalesce(
            (select (value)::text::boolean from site_settings where key = 'enforce_access_expiry'),
            false
          ) = false
        )
    )
  end
$$;

create or replace function public.current_access()
returns table (tier public.access_tier, package_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.tier, m.package_id, m.starts_at, m.ends_at
  from memberships m
  where m.user_id = auth.uid() and m.status = 'active'
  order by m.tier desc, m.ends_at desc
  limit 1
$$;

-- New auth user -> profile row
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, phone, full_name)
  values (new.id, new.email, new.phone, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins change a profile's role.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin()
     and coalesce(current_setting('alarco.trusted', true), '') <> '1' then
    new.role := old.role;
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

-- Suppliers cannot approve or feature themselves.
create or replace function public.guard_supplier() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    new.status := old.status;
    new.is_featured := old.is_featured;
    new.approved_at := old.approved_at;
    new.approved_by := old.approved_by;
  end if;
  return new;
end $$;
create trigger guard_supplier before update on public.suppliers
  for each row execute function public.guard_supplier();

-- Offer rules: derived discount %, and moderation fields only admins may set.
create or replace function public.guard_offer() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  privileged boolean := auth.uid() is null or is_admin();
begin
  if new.type = 'product' and coalesce(new.original_price_cents, 0) > 0 then
    new.discount_percent :=
      round((new.original_price_cents - new.member_price_cents) * 100.0 / new.original_price_cents);
  elsif new.type = 'store_coupon' and new.discount_kind = 'percent' then
    new.discount_percent := round(new.discount_value);
  end if;

  if not privileged then
    if tg_op = 'INSERT' then
      if new.status not in ('draft', 'pending_review') then new.status := 'draft'; end if;
      new.is_featured := false;
      new.featured_rank := null;
      new.reviewed_at := null;
      new.reviewed_by := null;
      new.rejection_reason := null;
      new.views_count := 0; new.claims_count := 0; new.clicks_count := 0;
    else
      new.supplier_id := old.supplier_id;
      new.is_featured := old.is_featured;
      new.featured_rank := old.featured_rank;
      new.reviewed_at := old.reviewed_at;
      new.reviewed_by := old.reviewed_by;
      new.rejection_reason := old.rejection_reason;
      new.views_count := old.views_count;
      new.claims_count := old.claims_count;
      new.clicks_count := old.clicks_count;
      if new.status is distinct from old.status then
        -- allowed: -> draft, -> pending_review, approved -> paused,
        -- paused -> approved (only if it had been approved before)
        if not (
          new.status in ('draft', 'pending_review')
          or (new.status = 'paused' and old.status = 'approved')
          or (new.status = 'approved' and old.status = 'paused' and old.reviewed_at is not null)
          or new.status = 'archived'
        ) then
          raise exception 'status_not_allowed' using errcode = 'P0001';
        end if;
      end if;
    end if;
  end if;

  if new.status = 'pending_review' and (tg_op = 'INSERT' or old.status <> 'pending_review') then
    new.submitted_at := now();
  end if;
  return new;
end $$;
create trigger guard_offer before insert or update on public.offers
  for each row execute function public.guard_offer();

-- ---------------------------------------------------------------------------
-- Views
-- ---------------------------------------------------------------------------
-- The public catalog. Runs with the owner's rights on purpose: visitors never
-- read public.offers directly, and a locked member price never leaves the DB.
create view public.offers_catalog as
select
  o.id, o.supplier_id, o.category_id, o.type, o.status, o.slug,
  o.title, o.summary, o.description, o.terms, o.min_tier,
  o.original_price_cents,
  case when public.current_tier() >= o.min_tier then o.member_price_cents end as member_price_cents,
  o.discount_kind, o.discount_value, o.min_order_cents, o.voucher_value_cents,
  o.discount_percent, o.est_savings_cents, o.code_mode, o.auto_apply,
  o.starts_at, o.ends_at, o.per_member_limit, o.is_featured, o.featured_rank,
  o.created_at,
  not coalesce(public.current_tier() >= o.min_tier, false) as is_locked,
  (o.code_mode = 'unique_pool' and not exists (
     select 1 from public.offer_codes c where c.offer_id = o.id and c.status = 'available'
   )) as is_out_of_codes
from public.offers o
join public.suppliers s on s.id = o.supplier_id
where o.status = 'approved'
  and s.status = 'approved'
  and (o.starts_at is null or o.starts_at <= now())
  and (o.ends_at is null or o.ends_at > now());

create view public.public_value_counter as
select coalesce(sum(est_savings_cents), 0)::bigint as total_savings_cents, count(*)::int as offers_count
from public.offers_catalog;

create view public.member_savings with (security_invoker = true) as
select user_id,
       coalesce(sum(est_savings_cents), 0)::bigint as est_savings_cents,
       coalesce(sum(est_savings_cents) filter (where status = 'redeemed'), 0)::bigint as redeemed_savings_cents,
       count(*)::int as claims_count
from public.claims
group by user_id;

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------
-- Records a view or outbound click, for visitors too.
create or replace function public.track_event(
  p_offer_id uuid, p_type public.event_type, p_visitor_id text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_type not in ('view', 'outbound_click') then
    raise exception 'event_not_allowed';
  end if;
  -- light rate limit: one identical event per visitor/user per offer per minute
  if exists (
    select 1 from offer_events e
    where e.offer_id = p_offer_id and e.type = p_type
      and e.created_at > now() - interval '1 minute'
      and (
        (auth.uid() is not null and e.user_id = auth.uid())
        or (auth.uid() is null and p_visitor_id is not null and e.visitor_id = p_visitor_id)
      )
  ) then
    return;
  end if;
  insert into offer_events (offer_id, user_id, visitor_id, type)
  values (p_offer_id, auth.uid(), p_visitor_id, p_type);
  if p_type = 'view' then
    update offers set views_count = views_count + 1 where id = p_offer_id;
  else
    update offers set clicks_count = clicks_count + 1 where id = p_offer_id;
  end if;
end $$;

-- Claims an offer for the signed-in member. Checks tier, dates and limits and
-- hands out a code inside one transaction. Unique codes are locked with
-- FOR UPDATE SKIP LOCKED so two members never get the same one.
-- Raises: not_authenticated, unavailable, locked, limit, out_of_codes.
create or replace function public.claim_offer(p_offer_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_offer offers%rowtype;
  v_supplier suppliers%rowtype;
  v_tier access_tier;
  v_code_id uuid;
  v_code text;
  v_claim claims%rowtype;
  v_mine int;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_offer from offers where id = p_offer_id for update;
  if not found then raise exception 'unavailable'; end if;
  select * into v_supplier from suppliers where id = v_offer.supplier_id;

  if v_offer.status <> 'approved' or v_supplier.status <> 'approved'
     or (v_offer.starts_at is not null and v_offer.starts_at > now())
     or (v_offer.ends_at is not null and v_offer.ends_at <= now()) then
    raise exception 'unavailable';
  end if;

  v_tier := current_tier();
  if v_tier is null or v_tier < v_offer.min_tier then raise exception 'locked'; end if;

  select count(*) into v_mine from claims where offer_id = p_offer_id and user_id = v_user;
  if v_mine >= v_offer.per_member_limit then raise exception 'limit'; end if;
  if v_offer.total_limit is not null and v_offer.claims_count >= v_offer.total_limit then
    raise exception 'out_of_codes';
  end if;

  if v_offer.code_mode = 'unique_pool' then
    select id, code into v_code_id, v_code from offer_codes
    where offer_id = p_offer_id and status = 'available' and not is_shared
    order by created_at, id
    limit 1
    for update skip locked;
    if v_code_id is null then raise exception 'out_of_codes'; end if;
    update offer_codes set status = 'assigned', assigned_at = now() where id = v_code_id;
  elsif v_offer.code_mode = 'shared' then
    select id, code into v_code_id, v_code from offer_codes
    where offer_id = p_offer_id and is_shared and status <> 'void'
    limit 1;
  end if;

  insert into claims (offer_id, user_id, code_id, code, est_savings_cents, expires_at)
  values (p_offer_id, v_user, v_code_id, v_code, v_offer.est_savings_cents, v_offer.ends_at)
  returning * into v_claim;

  update offers set claims_count = claims_count + 1 where id = p_offer_id;
  insert into offer_events (offer_id, user_id, type) values (p_offer_id, v_user, 'claim');

  return jsonb_build_object(
    'id', v_claim.id,
    'offer_id', v_claim.offer_id,
    'code', v_claim.code,
    'status', v_claim.status,
    'est_savings_cents', v_claim.est_savings_cents,
    'claimed_at', v_claim.claimed_at,
    'expires_at', v_claim.expires_at
  );
end $$;

-- Data for /go/:claimId. Returns the destination for the member's own claim
-- and records the outbound click.
create or replace function public.claim_redirect(p_claim_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_row record;
begin
  select c.id, c.code, c.offer_id, o.slug, o.destination_url, o.auto_apply,
         s.name as supplier_name, s.coupon_query_param, s.utm_defaults
  into v_row
  from claims c
  join offers o on o.id = c.offer_id
  join suppliers s on s.id = o.supplier_id
  where c.id = p_claim_id and c.user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;

  update claims set clicked_at = coalesce(clicked_at, now()) where id = p_claim_id;
  update offers set clicks_count = clicks_count + 1 where id = v_row.offer_id;
  insert into offer_events (offer_id, user_id, type) values (v_row.offer_id, auth.uid(), 'outbound_click');

  return jsonb_build_object(
    'code', v_row.code,
    'offer_id', v_row.offer_id,
    'offer_slug', v_row.slug,
    'destination_url', v_row.destination_url,
    'auto_apply', v_row.auto_apply,
    'supplier_name', v_row.supplier_name,
    'coupon_query_param', v_row.coupon_query_param,
    'utm_defaults', v_row.utm_defaults
  );
end $$;

-- Bulk code import with dedupe. Supplier members of the offer, or admins.
create or replace function public.import_codes(p_offer_id uuid, p_codes text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_batch uuid;
  v_total int;
  v_inserted int;
begin
  if not (is_admin() or owns_offer(p_offer_id)) then raise exception 'forbidden'; end if;

  -- duplicates inside the pasted list also count as duplicates
  v_total := (select count(*) from unnest(p_codes) c where btrim(c) <> '');

  insert into code_batches (offer_id, imported_by) values (p_offer_id, auth.uid())
  returning id into v_batch;

  with ins as (
    insert into offer_codes (offer_id, batch_id, code)
    select p_offer_id, v_batch, x.code
    from (select distinct btrim(c) as code from unnest(p_codes) c) x
    where x.code <> ''
    on conflict (offer_id, code) do nothing
    returning 1
  )
  select count(*) into v_inserted from ins;

  update code_batches
  set inserted_count = v_inserted, duplicate_count = v_total - v_inserted
  where id = v_batch;

  return jsonb_build_object('inserted', v_inserted, 'duplicates', v_total - v_inserted);
end $$;

-- Sets (or replaces) the shared campaign code of an offer.
create or replace function public.set_shared_code(p_offer_id uuid, p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (is_admin() or owns_offer(p_offer_id)) then raise exception 'forbidden'; end if;
  delete from offer_codes where offer_id = p_offer_id and is_shared
    and not exists (select 1 from claims where code_id = offer_codes.id);
  update offer_codes set status = 'void' where offer_id = p_offer_id and is_shared;
  if btrim(coalesce(p_code, '')) <> '' then
    insert into offer_codes (offer_id, code, is_shared) values (p_offer_id, btrim(p_code), true)
    on conflict (offer_id, code) do update set is_shared = true, status = 'available';
  end if;
end $$;

-- Claims of a supplier's own offers, without any member identity (GDPR).
create or replace function public.supplier_claims(p_offer_id uuid)
returns table (
  id uuid, offer_id uuid, code text, status public.claim_status,
  est_savings_cents int, claimed_at timestamptz, expires_at timestamptz, redeemed_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (is_admin() or owns_offer(p_offer_id)) then raise exception 'forbidden'; end if;
  return query
    select c.id, c.offer_id, c.code, c.status, c.est_savings_cents,
           c.claimed_at, c.expires_at, c.redeemed_at
    from claims c where c.offer_id = p_offer_id
    order by c.claimed_at desc;
end $$;

create or replace function public.mark_redeemed(
  p_claim_id uuid, p_source public.redemption_source default 'supplier_manual'
) returns void
language plpgsql security definer set search_path = public as $$
declare v_offer uuid;
begin
  select offer_id into v_offer from claims where id = p_claim_id;
  if not found then raise exception 'not_found'; end if;
  if not (is_admin() or owns_offer(v_offer)) then raise exception 'forbidden'; end if;
  update claims
  set status = 'redeemed', redeemed_at = now(), redemption_source = p_source
  where id = p_claim_id and status = 'active';
end $$;

-- Application for a filter package. An account is required; prices are frozen.
create or replace function public.submit_application(
  p_package_id uuid,
  p_kind public.application_kind,
  p_full_name text,
  p_phone text,
  p_city text,
  p_region text default null,
  p_email text default null,
  p_preferred_date date default null,
  p_preferred_slot public.time_slot default null,
  p_locale text default 'el'
) returns public.filter_applications
language plpgsql security definer set search_path = public as $$
declare
  v_pkg packages%rowtype;
  v_app filter_applications%rowtype;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if length(btrim(coalesce(p_full_name, ''))) < 2 or length(btrim(coalesce(p_phone, ''))) < 6
     or length(btrim(coalesce(p_city, ''))) < 2 then
    raise exception 'invalid_input';
  end if;
  select * into v_pkg from packages where id = p_package_id and is_active;
  if not found then raise exception 'unavailable'; end if;
  -- rate limit: at most 3 open applications per account
  if (select count(*) from filter_applications
      where user_id = auth.uid() and status in ('new', 'scheduled')) >= 3 then
    raise exception 'limit';
  end if;

  insert into filter_applications (
    user_id, package_id, kind, full_name, phone, city, region, email, locale,
    preferred_date, preferred_slot, price_cents, installation_fee_cents
  ) values (
    auth.uid(), p_package_id, p_kind, btrim(p_full_name), btrim(p_phone), btrim(p_city),
    nullif(btrim(coalesce(p_region, '')), ''), nullif(btrim(coalesce(p_email, '')), ''),
    case when p_locale in ('el', 'en') then p_locale else 'el' end,
    p_preferred_date, p_preferred_slot, v_pkg.product_price_cents, v_pkg.installation_fee_cents
  ) returning * into v_app;

  insert into application_status_history (application_id, to_status, changed_by)
  values (v_app.id, 'new', auth.uid());

  update profiles
  set full_name = coalesce(full_name, v_app.full_name),
      phone = coalesce(phone, v_app.phone),
      city = coalesce(city, v_app.city),
      region = coalesce(region, v_app.region)
  where id = auth.uid();

  return v_app;
end $$;

-- Admin: move an application along the workflow. 'installed' activates the
-- membership: starts now, runs the package's full access_days (an upgrade to
-- VIP therefore gets the full 180 days from installation).
create or replace function public.set_application_status(
  p_application_id uuid,
  p_status public.application_status,
  p_scheduled_at timestamptz default null,
  p_payment_method public.payment_method default null
) returns public.filter_applications
language plpgsql security definer set search_path = public as $$
declare
  v_app filter_applications%rowtype;
  v_pkg packages%rowtype;
  v_from application_status;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select * into v_app from filter_applications where id = p_application_id for update;
  if not found then raise exception 'not_found'; end if;
  v_from := v_app.status;
  if v_from = p_status then return v_app; end if;

  if p_status = 'scheduled' then
    update filter_applications
    set status = 'scheduled',
        scheduled_at = coalesce(p_scheduled_at, scheduled_at, now() + interval '2 days')
    where id = p_application_id returning * into v_app;
  elsif p_status = 'installed' then
    select * into v_pkg from packages where id = v_app.package_id;
    update filter_applications
    set status = 'installed',
        installed_at = now(),
        paid_at = now(),
        payment_method = coalesce(
          p_payment_method, payment_method,
          case when price_cents + installation_fee_cents = 0
               then 'free'::payment_method else 'card_on_site'::payment_method end)
    where id = p_application_id returning * into v_app;

    update memberships set status = 'superseded'
    where user_id = v_app.user_id and status = 'active';

    insert into memberships (user_id, package_id, application_id, tier, starts_at, ends_at)
    values (v_app.user_id, v_pkg.id, v_app.id, v_pkg.unlocks_tier, now(),
            now() + make_interval(days => v_pkg.access_days));
  else
    update filter_applications set status = p_status
    where id = p_application_id returning * into v_app;
  end if;

  insert into application_status_history (application_id, from_status, to_status, changed_by)
  values (p_application_id, v_from, p_status, auth.uid());
  return v_app;
end $$;

create or replace function public.mark_installed(
  p_application_id uuid, p_payment_method public.payment_method default null
) returns public.filter_applications
language sql security definer set search_path = public as $$
  select public.set_application_status(p_application_id, 'installed', null, p_payment_method)
$$;

-- Supplier self-registration: supplier (pending) + ownership link.
create or replace function public.register_supplier(
  p_name text, p_slug text, p_description jsonb, p_eshop_url text,
  p_category_id uuid, p_contact_email text
) returns public.suppliers
language plpgsql security definer set search_path = public as $$
declare
  v_supplier suppliers%rowtype;
  v_slug text := p_slug;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from supplier_users where user_id = auth.uid()) then
    raise exception 'already_registered';
  end if;
  if exists (select 1 from suppliers where slug = v_slug) then
    v_slug := v_slug || '-' || substr(gen_random_uuid()::text, 1, 4);
  end if;
  insert into suppliers (name, slug, description, eshop_url, category_id, contact_email, initials)
  values (btrim(p_name), v_slug, p_description, btrim(p_eshop_url), p_category_id,
          btrim(p_contact_email), upper(substr(btrim(p_name), 1, 2)))
  returning * into v_supplier;
  insert into supplier_users (supplier_id, user_id, role) values (v_supplier.id, auth.uid(), 'owner');
  perform set_config('alarco.trusted', '1', true); -- lets guard_profile accept this one change
  update profiles set role = 'supplier' where id = auth.uid() and role = 'member';
  perform set_config('alarco.trusted', '', true);
  return v_supplier;
end $$;

-- Admin moderation with an audit trail.
create or replace function public.moderate_offer(
  p_offer_id uuid, p_status public.offer_status, p_reason text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update offers
  set status = p_status,
      rejection_reason = case when p_status = 'rejected' then p_reason end,
      reviewed_at = now(), reviewed_by = auth.uid()
  where id = p_offer_id;
  if p_status in ('approved', 'rejected', 'paused') then
    insert into moderation_log (admin_id, action, offer_id, reason)
    values (auth.uid(),
            case p_status when 'approved' then 'approve' when 'rejected' then 'reject' else 'pause' end
              ::moderation_action,
            p_offer_id, p_reason);
  end if;
end $$;

create or replace function public.set_offer_featured(p_offer_id uuid, p_featured boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update offers set is_featured = p_featured where id = p_offer_id;
  insert into moderation_log (admin_id, action, offer_id)
  values (auth.uid(), case when p_featured then 'feature' else 'unfeature' end::moderation_action, p_offer_id);
end $$;

create or replace function public.moderate_supplier(
  p_supplier_id uuid, p_status public.supplier_status
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update suppliers
  set status = p_status,
      approved_at = case when p_status = 'approved' then now() else approved_at end,
      approved_by = case when p_status = 'approved' then auth.uid() else approved_by end
  where id = p_supplier_id;
  if p_status in ('approved', 'rejected', 'suspended') then
    insert into moderation_log (admin_id, action, supplier_id)
    values (auth.uid(),
            case p_status when 'approved' then 'approve' when 'rejected' then 'reject' else 'suspend' end
              ::moderation_action,
            p_supplier_id);
  end if;
end $$;

create or replace function public.set_supplier_featured(p_supplier_id uuid, p_featured boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update suppliers set is_featured = p_featured where id = p_supplier_id;
  insert into moderation_log (admin_id, action, supplier_id)
  values (auth.uid(), case when p_featured then 'feature' else 'unfeature' end::moderation_action, p_supplier_id);
end $$;

-- Admin dashboard numbers in one call.
create or replace function public.admin_kpis() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'applications_total', (select count(*) from filter_applications),
    'installed_starter', (select count(*) from filter_applications a join packages p on p.id = a.package_id
                          where a.status = 'installed' and p.unlocks_tier = 'starter'),
    'installed_vip', (select count(*) from filter_applications a join packages p on p.id = a.package_id
                      where a.status = 'installed' and p.unlocks_tier = 'vip'),
    'active_members', (select count(distinct user_id) from memberships where status = 'active'),
    'claims_total', (select count(*) from claims),
    'clicks_total', (select coalesce(sum(clicks_count), 0) from offers),
    'views_total', (select coalesce(sum(views_count), 0) from offers),
    'est_savings_cents', (select coalesce(sum(est_savings_cents), 0) from claims)
  );
end $$;

-- Nightly job: queue a reminder 30 days before the cartridge change. The
-- member sees it with a "renew cartridge" button that files a renewal.
create or replace function public.queue_cartridge_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  with due as (
    update memberships
    set reminder_sent_at = now()
    where status = 'active' and reminder_sent_at is null
      and ends_at <= now() + interval '30 days'
    returning id, user_id, ends_at
  ), ins as (
    insert into notifications (user_id, type, payload)
    select user_id, 'cartridge_reminder', jsonb_build_object('membership_id', id, 'ends_at', ends_at)
    from due returning 1
  )
  select count(*) into v_count from ins;
  return v_count;
end $$;

-- Nightly job: expire claims and archive offers past their end date.
create or replace function public.run_nightly_maintenance() returns void
language plpgsql security definer set search_path = public as $$
begin
  update claims set status = 'expired'
  where status = 'active' and expires_at is not null and expires_at <= now();
  update offers set status = 'archived'
  where status in ('approved', 'paused') and ends_at is not null and ends_at <= now();
  perform queue_cartridge_reminders();
end $$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.packages enable row level security;
alter table public.filter_applications enable row level security;
alter table public.application_status_history enable row level security;
alter table public.memberships enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_users enable row level security;
alter table public.offers enable row level security;
alter table public.offer_images enable row level security;
alter table public.code_batches enable row level security;
alter table public.offer_codes enable row level security;
alter table public.claims enable row level security;
alter table public.favorites enable row level security;
alter table public.offer_events enable row level security;
alter table public.moderation_log enable row level security;
alter table public.notifications enable row level security;

-- profiles: own row, admins everything
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- site settings: public keys for everyone, the rest for admins
create policy settings_select on public.site_settings for select to anon, authenticated
  using (is_public or public.is_admin());
create policy settings_admin on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- packages and categories: active rows for everyone, admins manage
create policy packages_select on public.packages for select to anon, authenticated
  using (is_active or public.is_admin());
create policy packages_admin on public.packages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy categories_select on public.categories for select to anon, authenticated
  using (is_active or public.is_admin());
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- applications: members read their own (inserted through submit_application)
create policy applications_select on public.filter_applications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy applications_admin on public.filter_applications for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy application_history_select on public.application_status_history for select to authenticated
  using (public.is_admin() or exists (
    select 1 from public.filter_applications a where a.id = application_id and a.user_id = auth.uid()
  ));

-- memberships: read own; written only by set_application_status()
create policy memberships_select on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy memberships_admin on public.memberships for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- suppliers: approved ones are public; members of a supplier see and edit theirs
create policy suppliers_select on public.suppliers for select to anon, authenticated
  using (status = 'approved' or public.is_admin() or public.is_supplier_member(id));
create policy suppliers_update on public.suppliers for update to authenticated
  using (public.is_admin() or public.is_supplier_member(id))
  with check (public.is_admin() or public.is_supplier_member(id));
create policy suppliers_admin_insert on public.suppliers for insert to authenticated
  with check (public.is_admin());
create policy suppliers_admin_delete on public.suppliers for delete to authenticated
  using (public.is_admin());

create policy supplier_users_select on public.supplier_users for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy supplier_users_admin on public.supplier_users for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- offers: the public reads offers_catalog; suppliers manage their own rows
create policy offers_select on public.offers for select to authenticated
  using (public.is_admin() or public.is_supplier_member(supplier_id));
create policy offers_insert on public.offers for insert to authenticated
  with check (public.is_admin() or public.is_supplier_member(supplier_id));
create policy offers_update on public.offers for update to authenticated
  using (public.is_admin() or public.is_supplier_member(supplier_id))
  with check (public.is_admin() or public.is_supplier_member(supplier_id));
create policy offers_delete on public.offers for delete to authenticated
  using (public.is_admin() or (public.is_supplier_member(supplier_id) and status = 'draft'));

create policy offer_images_select on public.offer_images for select to anon, authenticated
  using (true);
create policy offer_images_write on public.offer_images for all to authenticated
  using (public.is_admin() or public.owns_offer(offer_id))
  with check (public.is_admin() or public.owns_offer(offer_id));

-- codes: never for members; suppliers manage the codes of their own offers
create policy offer_codes_select on public.offer_codes for select to authenticated
  using (public.is_admin() or public.owns_offer(offer_id));
create policy offer_codes_update on public.offer_codes for update to authenticated
  using (public.is_admin() or public.owns_offer(offer_id))
  with check (public.is_admin() or public.owns_offer(offer_id));
create policy code_batches_select on public.code_batches for select to authenticated
  using (public.is_admin() or public.owns_offer(offer_id));

-- claims: members read their own; suppliers go through supplier_claims()
create policy claims_select on public.claims for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy favorites_all on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy favorites_admin_select on public.favorites for select to authenticated
  using (public.is_admin());

-- events: written by track_event()/claim_offer(); admins and owning suppliers read
create policy offer_events_select on public.offer_events for select to authenticated
  using (public.is_admin() or public.owns_offer(offer_id));

create policy moderation_log_admin on public.moderation_log for select to authenticated
  using (public.is_admin());

create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Grants. RLS above is the real gate; these keep anon read-only.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;

grant select on public.packages, public.categories, public.suppliers, public.site_settings,
  public.offer_images, public.offers_catalog, public.public_value_counter to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.packages, public.categories, public.site_settings,
  public.offers, public.offer_images, public.favorites to authenticated;
grant select, insert, update, delete on public.suppliers, public.supplier_users,
  public.filter_applications, public.memberships to authenticated;
grant select, update on public.offer_codes, public.notifications to authenticated;
grant select on public.code_batches, public.claims, public.offer_events, public.moderation_log,
  public.application_status_history, public.member_savings to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.i18n(jsonb, text), public.has_el(jsonb), public.is_admin(), public.current_tier(),
  public.is_supplier_member(uuid), public.owns_offer(uuid),
  public.track_event(uuid, public.event_type, text)
to anon, authenticated;
grant execute on function
  public.current_access(), public.claim_offer(uuid), public.claim_redirect(uuid),
  public.import_codes(uuid, text[]), public.set_shared_code(uuid, text),
  public.supplier_claims(uuid), public.mark_redeemed(uuid, public.redemption_source),
  public.submit_application(uuid, public.application_kind, text, text, text, text, text, date, public.time_slot, text),
  public.set_application_status(uuid, public.application_status, timestamptz, public.payment_method),
  public.mark_installed(uuid, public.payment_method),
  public.register_supplier(text, text, jsonb, text, uuid, text),
  public.moderate_offer(uuid, public.offer_status, text), public.set_offer_featured(uuid, boolean),
  public.moderate_supplier(uuid, public.supplier_status), public.set_supplier_featured(uuid, boolean),
  public.admin_kpis()
to authenticated;

-- ---------------------------------------------------------------------------
-- Settings and nightly schedule
-- ---------------------------------------------------------------------------
insert into public.site_settings (key, value, is_public) values
  ('platform_name', '"ALARCO CLUB"', true),
  ('enforce_access_expiry', 'false', false),
  ('cartridge_reminder_days', '30', false)
on conflict (key) do nothing;

-- pg_cron is optional: enable it in Supabase (Database > Extensions) and this
-- block schedules the nightly maintenance at 03:00 UTC.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('alarco-nightly', '0 3 * * *', 'select public.run_nightly_maintenance()');
  end if;
end $$;
