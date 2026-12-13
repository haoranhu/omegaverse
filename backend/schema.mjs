// The site's own tables, kept in step with migrations/0001_site.sql.
// The Worker creates them on first use, so a dev or smoke copy of an empty D1
// answers like the migrated one instead of failing every write.
export const SCHEMA_STATEMENTS = [
  "create table if not exists shipsite_users ( id text primary key, email text unique not null, name text, picture text, created_at text not null, last_seen_at text )",
  "create table if not exists shipsite_sessions ( token text primary key, user_id text not null, created_at text not null, expires_at text not null )",
  "create index if not exists shipsite_sessions_user on shipsite_sessions (user_id)",
  "create table if not exists shipsite_orders ( id text primary key, user_id text, email text, tier text not null, amount_usd real not null default 0, provider text, provider_ref text unique, status text not null default 'pending', created_at text not null )",
  "create index if not exists shipsite_orders_email on shipsite_orders (email)",
  "create table if not exists shipsite_credits ( id text primary key, user_id text, email text, units integer not null default 0, order_ref text, created_at text not null )",
  "create index if not exists shipsite_credits_user on shipsite_credits (user_id)",
  "create table if not exists shipsite_readings ( id text primary key, user_id text, email text, answers text not null, result text not null, status text not null default 'queued', reading text, error text, created_at text not null, updated_at text not null )",
  "create index if not exists shipsite_readings_user on shipsite_readings (user_id, created_at)",
  "create table if not exists shipsite_contact_messages ( id text primary key, name text, email text not null, message text not null, path text, user_agent text, payload text, created_at text not null )",
  "create table if not exists shipsite_events ( id text primary key, name text not null, path text, props text, created_at text not null )",
];

let ready = null;

export function ensureSchema(env) {
  if (!env?.DB) return Promise.resolve(false);
  if (!ready) {
    ready = (async () => {
      for (const statement of SCHEMA_STATEMENTS) {
        await env.DB.prepare(statement).run();
      }
      return true;
    })().catch((error) => {
      ready = null;
      console.warn("schema unavailable", error?.message ?? error);
      return false;
    });
  }
  return ready;
}
