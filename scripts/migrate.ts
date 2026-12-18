import {readFile} from 'node:fs/promises';
import {pool,transaction} from '../lib/db';
await transaction(async db=>{await db.query('SELECT pg_advisory_xact_lock(724603)');await db.query(await readFile(new URL('../db/schema.sql',import.meta.url),'utf8'));});
await pool.end();console.log('Database schema ready');
