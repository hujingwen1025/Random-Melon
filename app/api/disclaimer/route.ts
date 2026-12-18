import { readJson } from '../../../lib/http';
import { visitor, sameOrigin, NOTICE_VERSION } from '../../../lib/session';
import { pool } from '../../../lib/db';
export const dynamic='force-dynamic';
export async function GET() { const v=await visitor(); return Response.json({version:NOTICE_VERSION,acknowledged:v.acknowledged_version===NOTICE_VERSION}); }
export async function POST(request:Request) {
 try { sameOrigin(request); const v=await visitor(); const data=await readJson(request);
 if(data.version!==NOTICE_VERSION || data.acknowledged!==true) return Response.json({error:'acknowledgment_required'},{status:400});
 await pool.query('UPDATE visitors SET acknowledged_version=$2,acknowledged_at=now() WHERE id=$1',[v.id,NOTICE_VERSION]);
 return Response.json({acknowledged:true});
 } catch { return Response.json({error:'Unable to acknowledge notice'},{status:403}); }
}
