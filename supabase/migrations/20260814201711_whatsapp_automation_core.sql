-- Multi-tenant WhatsApp automation core.
-- All customer and automation records are isolated by tenant membership.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  default_language text not null default 'en',
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'agent' check (role in ('owner', 'admin', 'agent', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create or replace function private.is_tenant_member(requested_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = requested_tenant_id
      and tm.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_tenant_member(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_tenant_member(uuid) to authenticated;

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  phone_e164 text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  email text,
  preferred_language text not null default 'en',
  source text not null default 'whatsapp',
  status text not null default 'lead' check (status in ('lead', 'qualified', 'customer', 'archived')),
  lead_score smallint not null default 0 check (lead_score between 0 and 100),
  tags text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  opted_in_at timestamptz,
  opted_out_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, phone_e164),
  unique (tenant_id, id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  contact_id uuid not null,
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'web', 'email')),
  status text not null default 'open' check (status in ('open', 'waiting', 'resolved', 'archived')),
  assigned_user_id uuid references auth.users(id) on delete set null,
  external_thread_id text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, channel, external_thread_id),
  foreign key (tenant_id, contact_id) references public.contacts(tenant_id, id) on delete cascade
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  contact_id uuid,
  direction text not null check (direction in ('inbound', 'outbound')),
  sender_type text not null check (sender_type in ('contact', 'agent', 'automation', 'ai', 'system')),
  content_type text not null default 'text' check (content_type in ('text', 'image', 'audio', 'video', 'document', 'location', 'template')),
  body text,
  media_url text,
  provider_message_id text,
  language text,
  status text not null default 'queued' check (status in ('queued', 'sent', 'delivered', 'read', 'failed', 'received')),
  error_message text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, provider_message_id),
  foreign key (tenant_id, conversation_id) references public.conversations(tenant_id, id) on delete cascade,
  foreign key (tenant_id, contact_id) references public.contacts(tenant_id, id) on delete set null (contact_id),
  check (body is not null or media_url is not null)
);

create table public.automations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  trigger_type text not null check (trigger_type in ('new_lead', 'keyword', 'no_reply', 'travel_date', 'manual', 'webhook')),
  trigger_config jsonb not null default '{}'::jsonb check (jsonb_typeof(trigger_config) = 'object'),
  actions jsonb not null default '[]'::jsonb check (jsonb_typeof(actions) = 'array'),
  enabled boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id)
);

create table public.scheduled_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  contact_id uuid not null,
  conversation_id uuid,
  automation_id uuid,
  body text not null,
  language text not null default 'en',
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'sent', 'cancelled', 'failed')),
  idempotency_key text not null,
  attempts smallint not null default 0 check (attempts >= 0),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, idempotency_key),
  foreign key (tenant_id, contact_id) references public.contacts(tenant_id, id) on delete cascade,
  foreign key (tenant_id, conversation_id) references public.conversations(tenant_id, id) on delete cascade,
  foreign key (tenant_id, automation_id) references public.automations(tenant_id, id) on delete set null (automation_id)
);

create table public.itineraries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  contact_id uuid,
  title text not null,
  destination text not null,
  start_date date,
  end_date date,
  travelers smallint not null default 1 check (travelers > 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  estimated_total numeric(12,2) check (estimated_total >= 0),
  status text not null default 'draft' check (status in ('draft', 'shared', 'accepted', 'expired')),
  content jsonb not null default '{"days":[]}'::jsonb check (jsonb_typeof(content) = 'object'),
  share_token uuid not null default gen_random_uuid() unique,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, contact_id) references public.contacts(tenant_id, id) on delete set null (contact_id),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  source_type text not null check (source_type in ('url', 'document', 'faq', 'text')),
  source_url text,
  content text,
  checksum text,
  ingestion_status text not null default 'pending' check (ingestion_status in ('pending', 'processing', 'ready', 'failed')),
  ingestion_error text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  last_ingested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  check (source_url is not null or content is not null)
);

create index contacts_tenant_status_idx on public.contacts (tenant_id, status, updated_at desc);
create index conversations_tenant_contact_idx on public.conversations (tenant_id, contact_id, last_message_at desc);
create index messages_tenant_conversation_idx on public.messages (tenant_id, conversation_id, created_at desc);
create index scheduled_messages_due_idx on public.scheduled_messages (scheduled_for) where status = 'pending';
create index itineraries_tenant_contact_idx on public.itineraries (tenant_id, contact_id, created_at desc);
create index knowledge_sources_tenant_status_idx on public.knowledge_sources (tenant_id, ingestion_status);

alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.contacts enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.automations enable row level security;
alter table public.scheduled_messages enable row level security;
alter table public.itineraries enable row level security;
alter table public.knowledge_sources enable row level security;

create policy tenants_member_select on public.tenants for select to authenticated
using (private.is_tenant_member(id));
create policy tenant_members_member_select on public.tenant_members for select to authenticated
using (private.is_tenant_member(tenant_id));

-- CRUD policies deliberately require membership on both existing and new rows,
-- preventing tenant_id reassignment during UPDATE.
do $$
declare table_name text;
begin
  foreach table_name in array array['contacts','conversations','messages','automations','scheduled_messages','itineraries','knowledge_sources']
  loop
    execute format('create policy %I on public.%I for select to authenticated using (private.is_tenant_member(tenant_id))', table_name || '_member_select', table_name);
    execute format('create policy %I on public.%I for insert to authenticated with check (private.is_tenant_member(tenant_id))', table_name || '_member_insert', table_name);
    execute format('create policy %I on public.%I for update to authenticated using (private.is_tenant_member(tenant_id)) with check (private.is_tenant_member(tenant_id))', table_name || '_member_update', table_name);
    execute format('create policy %I on public.%I for delete to authenticated using (private.is_tenant_member(tenant_id))', table_name || '_member_delete', table_name);
  end loop;
end $$;

grant select on public.tenants, public.tenant_members to authenticated;
grant select, insert, update, delete on public.contacts, public.conversations, public.messages,
  public.automations, public.scheduled_messages, public.itineraries, public.knowledge_sources to authenticated;
