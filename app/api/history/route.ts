import { visitor } from '../../../lib/session';
import { pool } from '../../../lib/db';
export const dynamic='force-dynamic';
export async function GET() { const v=await visitor(); return Response.json((await pool.query(`SELECT id,status,action,CASE WHEN action='contribution' THEN '{}'::jsonb ELSE payload END AS payload,result,error,created_at FROM jobs WHERE visitor_id=$1 ORDER BY sequence DESC LIMIT 30`,[v.id])).rows); }
