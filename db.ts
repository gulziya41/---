import path from 'node:path';

// Accounts and personal entries live in Postgres: Supabase when POSTGRES_URL is set,
// otherwise an embedded PGlite database in .data/pg for local development.

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  plan: 'free' | 'monthly' | 'annual';
  planUpdatedAt: string | null;
  createdAt: string;
}

export type EntryKind = 'journal' | 'checkin' | 'gratitude';

type Row = Record<string, unknown>;
type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

// A schema of its own (not "public") plus row level security without policies keeps
// these tables out of reach of Supabase's public REST API.
// Must run in one transaction: the lock keeps parallel cold starts from colliding.
const SCHEMA_SQL = `
select pg_advisory_xact_lock(727401);
create schema if not exists dem;
create table if not exists dem.users (
  id text primary key,
  name text not null,
  email text not null unique,
  password_salt text not null,
  password_hash text not null,
  plan text not null default 'free',
  plan_updated_at text,
  created_at text not null
);
create table if not exists dem.entries (
  user_id text not null references dem.users(id) on delete cascade,
  kind text not null,
  slot text not null,
  sort_key text not null,
  data jsonb not null,
  primary key (user_id, kind, slot)
);
create table if not exists dem.news_digests (
  date_key text not null,
  lang text not null,
  data jsonb not null,
  primary key (date_key, lang)
);
alter table dem.users enable row level security;
alter table dem.entries enable row level security;
alter table dem.news_digests enable row level security;
`;

/** False on Vercel until the database and the session secret are both configured. */
export const DATABASE_READY =
  !process.env.VERCEL || Boolean(process.env.POSTGRES_URL && process.env.SESSION_SECRET);

async function connect(): Promise<Query> {
  const connectionString = process.env.POSTGRES_URL;
  if (connectionString) {
    const { default: postgres } = await import('postgres');
    const url = new URL(connectionString);
    const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
    // Supabase appends pooler hints that Postgres itself would reject as settings
    url.search = '';
    const sql = postgres(url.toString(), {
      ssl: isLocal ? false : 'require',
      prepare: false, // the transaction pooler does not keep prepared statements
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      onnotice: () => {},
    });
    await sql.begin((tx) => tx.unsafe(SCHEMA_SQL));
    return async (text, params = []) => [...(await sql.unsafe(text, params as never[]))] as Row[];
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const fs = await import('node:fs');
  const dir = path.resolve(process.cwd(), '.data', 'pg');
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const db = await PGlite.create(dir);
  await db.transaction((tx) => tx.exec(SCHEMA_SQL));
  return async (text, params = []) => (await db.query<Row>(text, params)).rows;
}

let connection: Promise<Query> | null = null;

const query: Query = async (text, params) => {
  connection ??= connect().catch((err) => {
    connection = null; // let the next request retry
    throw err;
  });
  return (await connection)(text, params);
};

function toUser(row: Row | undefined): StoredUser | null {
  if (!row) return null;
  return {
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    passwordSalt: row.password_salt as string,
    passwordHash: row.password_hash as string,
    plan: row.plan as StoredUser['plan'],
    planUpdatedAt: row.plan_updated_at as string | null,
    createdAt: row.created_at as string,
  };
}

/** Returns false when the email is already registered. */
export async function createUser(user: StoredUser): Promise<boolean> {
  const rows = await query(
    `insert into dem.users (id, name, email, password_salt, password_hash, plan, plan_updated_at, created_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (email) do nothing returning id`,
    [user.id, user.name, user.email, user.passwordSalt, user.passwordHash, user.plan, user.planUpdatedAt, user.createdAt]
  );
  return rows.length === 1;
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  return toUser((await query('select * from dem.users where email = $1', [email]))[0]);
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  return toUser((await query('select * from dem.users where id = $1', [id]))[0]);
}

export async function setUserPlan(id: string, plan: StoredUser['plan']): Promise<StoredUser | null> {
  const rows = await query(
    'update dem.users set plan = $2, plan_updated_at = $3 where id = $1 returning *',
    [id, plan, new Date().toISOString()]
  );
  return toUser(rows[0]);
}

export async function listEntries<T>(userId: string, kind: EntryKind, limit: number): Promise<T[]> {
  const rows = await query(
    `select data from dem.entries where user_id = $1 and kind = $2
     order by sort_key desc limit ${Math.trunc(limit)}`,
    [userId, kind]
  );
  return rows.map((r) => r.data as T);
}

/** Saves an entry; an existing one in the same slot is replaced but keeps its id. */
export async function saveEntry<T extends { id: string; userId: string }>(
  kind: EntryKind,
  slot: string,
  sortKey: string,
  entry: T
): Promise<T> {
  // $n::text::jsonb: the driver must send the JSON as plain text, not encode it a second time
  const rows = await query(
    `insert into dem.entries (user_id, kind, slot, sort_key, data)
     values ($1, $2, $3, $4, $5::text::jsonb)
     on conflict (user_id, kind, slot) do update
       set sort_key = excluded.sort_key,
           data = excluded.data || jsonb_build_object('id', dem.entries.data->'id')
     returning data`,
    [entry.userId, kind, slot, sortKey, JSON.stringify(entry)]
  );
  return rows[0].data as T;
}

/** Returns false when the user has no such entry. */
export async function deleteEntry(userId: string, kind: EntryKind, id: string): Promise<boolean> {
  const rows = await query(
    `delete from dem.entries where user_id = $1 and kind = $2 and data->>'id' = $3 returning slot`,
    [userId, kind, id]
  );
  return rows.length > 0;
}

export async function completedTasks(userId: string, dateKey: string): Promise<string[]> {
  const rows = await query(
    `select data from dem.entries where user_id = $1 and kind = 'tasks' and slot = $2`,
    [userId, dateKey]
  );
  return (rows[0]?.data as string[] | undefined) ?? [];
}

/** One statement, so simultaneous toggles cannot overwrite each other. */
export async function toggleTask(
  userId: string,
  dateKey: string,
  taskId: string,
  forceComplete: boolean
): Promise<string[]> {
  const rows = await query(
    `insert into dem.entries (user_id, kind, slot, sort_key, data)
     values ($1, 'tasks', $2, $2, jsonb_build_array($3::text))
     on conflict (user_id, kind, slot) do update set data = case
       when not jsonb_exists(dem.entries.data, $3::text) then dem.entries.data || jsonb_build_array($3::text)
       when $4::text = 'force' then dem.entries.data
       else dem.entries.data - $3::text
     end
     returning data`,
    [userId, dateKey, taskId, forceComplete ? 'force' : 'toggle']
  );
  return rows[0].data as string[];
}

export async function findDigest<T>(dateKey: string, lang: string): Promise<T | null> {
  const rows = await query('select data from dem.news_digests where date_key = $1 and lang = $2', [dateKey, lang]);
  return (rows[0]?.data as T | undefined) ?? null;
}

export async function saveDigest(dateKey: string, lang: string, digest: unknown): Promise<void> {
  await query(
    `insert into dem.news_digests (date_key, lang, data) values ($1, $2, $3::text::jsonb)
     on conflict (date_key, lang) do update set data = excluded.data`,
    [dateKey, lang, JSON.stringify(digest)]
  );
  // Editions are only ever read for the current day or the day before
  await query('delete from dem.news_digests where date_key < $1', [
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  ]);
}
