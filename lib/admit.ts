import { readJson } from './http';
import { z } from 'zod';
import { transaction } from './db';
import { visitor, sameOrigin, rate, ipRate, NOTICE_VERSION } from './session';
import { contributionSchema, drawSchema } from './validation';
import { sha } from './rng';
const envelope=z.object({requestId:z.string().uuid(),capToken:z.string().max(1000),payload:z.unknown()});
export async function admit(request:Request,action:'draw'|'contribution') {
 try {
 sameOrigin(request);
 if(Number(request.headers.get('content-length')??0)>64000) return Response.json({error:'Request too large'},{status:413});
 await ipRate(request);
 const v=await visitor(); const data=envelope.parse(await readJson(request));
 const payload=(action==='draw'?drawSchema:contributionSchema).parse(data.payload);
 const payloadHash=sha(JSON.stringify({action,payload}));
 const result=await transaction(async db=>{
 const current=(await db.query('SELECT * FROM visitors WHERE id=$1 FOR UPDATE',[v.id])).rows[0];
 const existing=(await db.query('SELECT id,status,payload_hash FROM jobs WHERE visitor_id=$1 AND idempotency_key=$2',[v.id,data.requestId])).rows[0];
 if(existing) { if(existing.payload_hash!==payloadHash) throw new Error('idempotency_conflict'); return {id:existing.id,status:existing.status}; }
 if(current.acknowledged_version!==NOTICE_VERSION) throw new Error('disclaimer_required');
 await rate('action:'+v.id,30,60);
 if((await db.query("SELECT id FROM jobs WHERE visitor_id=$1 AND status IN ('queued','processing') LIMIT 1",[v.id])).rowCount) throw new Error('request_pending');
 // Serialize queue admission to enforce the global cap across web instances.
 await db.query('SELECT pg_advisory_xact_lock(724602)');
 if(Number((await db.query("SELECT count(*) FROM jobs WHERE status IN ('queued','processing')")).rows[0].count)>=100) throw new Error('queue_full');
 const parts=data.capToken.split(':');
 if(parts.length!==2) throw new Error('captcha_required');
 const tokenKey=parts[0]+':'+sha(parts[1]);
 const consumed=await db.query('DELETE FROM cap_tokens WHERE token_key=$1 AND scope=$2 AND expires_at>now() RETURNING token_key',[tokenKey,v.id+':'+action+':'+data.requestId]);
 if(!consumed.rowCount) throw new Error('captcha_required');
 await db.query('INSERT INTO jobs(id,visitor_id,idempotency_key,payload_hash,action,payload) VALUES($1,$2,$1,$3,$4,$5)',[data.requestId,v.id,payloadHash,action,payload]);
 return {id:data.requestId,status:'queued'};
 });
 return Response.json(result,{status:202});
 } catch(e) {
 const message=e instanceof Error?e.message:'request_failed';
 const allowed=['request_too_large','rate_limited','disclaimer_required','captcha_required','origin_forbidden','idempotency_conflict','request_pending','queue_full'];
 const error=allowed.includes(message)?message:'request_failed';
 if(e instanceof z.ZodError) return Response.json({error:'Invalid input',details:e.issues.map(i=>i.message)},{status:400});
 return Response.json({error},{status:error==='request_too_large'?413:error==='rate_limited'?429:error==='disclaimer_required'?412:error==='captcha_required'?403:error==='origin_forbidden'?403:409});
 }
}
