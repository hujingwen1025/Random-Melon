import { visitor } from '../../../../lib/session';
import { pool } from '../../../../lib/db';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
 const v=await visitor(); const {id}=await params;
 if(!/^[a-f0-9-]{36}$/.test(id)) return new Response(null,{status:404});
 const row=(await pool.query(`SELECT id,status,action,CASE WHEN action='contribution' THEN '{}'::jsonb ELSE payload END AS payload,result,error,created_at,completed_at FROM jobs WHERE id=$1 AND visitor_id=$2`,[id,v.id])).rows[0];
 return row?Response.json(row):new Response(null,{status:404});
}
