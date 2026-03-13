// db/migrate.mjs
// Usage: node -r dotenv/config db/migrate.mjs
import { readFileSync } from 'fs';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL);
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

console.log('Running migrations…');
await sql.unsafe(schema);
console.log('Done.');
await sql.end();
