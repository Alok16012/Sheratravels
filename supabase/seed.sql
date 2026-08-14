-- Deterministic proof-of-product data. Uses service-role/local seed execution.
insert into public.tenants (id, name, slug, default_language, timezone)
values ('10000000-0000-4000-8000-000000000001', 'Shera Travels Demo', 'shera-travels-demo', 'en', 'Asia/Kolkata')
on conflict (id) do nothing;

insert into public.contacts (id, tenant_id, name, phone_e164, email, preferred_language, status, lead_score, tags, opted_in_at)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Aarav Mehta', '+919876543210', 'aarav@example.com', 'hi', 'qualified', 86, array['family','kashmir'], now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Sara Khan', '+919812345678', 'sara@example.com', 'en', 'lead', 63, array['honeymoon'], now())
on conflict (id) do nothing;

insert into public.conversations (id, tenant_id, contact_id, channel, status, last_message_at)
values ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'whatsapp', 'open', now())
on conflict (id) do nothing;

insert into public.messages (id, tenant_id, conversation_id, contact_id, direction, sender_type, body, language, status, sent_at)
values
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'inbound', 'contact', 'Family Kashmir package chahiye for 4 people.', 'hi', 'received', now()),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'outbound', 'ai', 'Bilkul! Main aapke liye personalised itinerary bana raha hoon.', 'hi', 'delivered', now())
on conflict (id) do nothing;

insert into public.automations (id, tenant_id, name, description, trigger_type, trigger_config, actions, enabled)
values ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'New lead concierge', 'Detect language, qualify lead, and draft an itinerary.', 'new_lead', '{}', '[{"type":"detect_language"},{"type":"ai_reply"},{"type":"create_itinerary"}]', true)
on conflict (id) do nothing;

insert into public.scheduled_messages (id, tenant_id, contact_id, conversation_id, automation_id, body, language, scheduled_for, idempotency_key)
values ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'Namaste Aarav, should I reserve these dates for you?', 'hi', now() + interval '1 day', 'demo-follow-up-aarav-1')
on conflict (tenant_id, idempotency_key) do nothing;

insert into public.itineraries (id, tenant_id, contact_id, title, destination, start_date, end_date, travelers, estimated_total, status, content)
values ('70000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Aarav''s Kashmir Escape', 'Kashmir', current_date + 30, current_date + 35, 4, 148000, 'shared', '{"days":[{"day":1,"title":"Srinagar arrival and Dal Lake"},{"day":2,"title":"Gulmarg gondola and snow activities"}]}'::jsonb)
on conflict (id) do nothing;

insert into public.knowledge_sources (id, tenant_id, name, source_type, content, checksum, ingestion_status, last_ingested_at)
values ('80000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Demo Kashmir FAQ', 'faq', 'Gondola tickets are subject to availability. Carry government-issued photo identification.', 'demo-kashmir-faq-v1', 'ready', now())
on conflict (id) do nothing;
