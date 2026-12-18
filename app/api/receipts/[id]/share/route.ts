import { randomBytes } from 'node:crypto';
import { pool } from '../../../../../lib/db';
import { sameOrigin,visitor } from '../../../../../lib/session';
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
 try { sameOrigin(request);const v=await visitor();const {id}=await params;
 if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404});
 const row=(await pool.query("UPDATE jobs SET share_token=COALESCE(share_token,$3) WHERE id=$1 AND visitor_id=$2 AND status='complete' RETURNING share_token",[id,v.id,randomBytes(24).toString('hex')])).rows[0];
 return row?Response.json({url:'/r/'+row.share_token}):new Response(null,{status:404});
 }catch{return Response.json({error:'Unable to share'},{status:403});}
}
