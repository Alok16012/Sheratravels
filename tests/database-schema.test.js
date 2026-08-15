import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const migration = readFileSync(
  new URL('../supabase/migrations/20260814201711_whatsapp_automation_core.sql', import.meta.url),
  'utf8',
)

const tenantTables = [
  'contacts',
  'conversations',
  'messages',
  'automations',
  'scheduled_messages',
  'itineraries',
  'knowledge_sources',
]

test('every product table is tenant scoped and protected by RLS', () => {
  for (const table of tenantTables) {
    const createTable = new RegExp(`create table public\\.${table} \\([\\s\\S]*?\\n\\);`, 'i').exec(migration)?.[0]
    assert.ok(createTable, `missing ${table} table`)
    assert.match(createTable, /tenant_id uuid not null/i, `${table} needs a non-null tenant_id`)
    assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security`, 'i'))
  }
})

test('tenant CRUD policy checks both old and replacement tenant IDs', () => {
  assert.match(migration, /for update to authenticated using \(private\.is_tenant_member\(tenant_id\)\) with check \(private\.is_tenant_member\(tenant_id\)\)/i)
  assert.doesNotMatch(migration, /auth\.role\s*\(/i)
  assert.doesNotMatch(migration, /raw_user_meta_data|user_metadata/i)
})

test('scheduled delivery has a due-work index and idempotency boundary', () => {
  assert.match(migration, /unique \(tenant_id, idempotency_key\)/i)
  assert.match(migration, /scheduled_messages_due_idx[\s\S]*where status = 'pending'/i)
})
