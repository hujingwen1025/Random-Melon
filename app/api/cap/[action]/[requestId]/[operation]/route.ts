import { readJson } from '../../../../../../lib/http';
import { generateChallenge, validateChallenge } from 'capjs-core';
import { visitor, sameOrigin, rate, ipRate, NOTICE_VERSION } from '../../../../../../lib/session';
import { pool } from '../../../../../../lib/db';
export const runtime='nodejs';
export async function POST(request:Request,{params}:{params:Promise<{operation:string;action?:string;requestId?:string}>}) {
 try {
 sameOrigin(request); await ipRate(request); const v=await visitor();
 if(v.acknowledged_version!==NOTICE_VERSION) return Response.json({error:'disclaimer_required'},{status:412});
 const {operation,action,requestId:id}=await params;
 await rate('cap:'+v.id,30,60);
 const secret=process.env.CAP_SECRET;
 if(!secret || secret.length<32) throw new Error('CAP is not configured');

 if(!id||!/^[a-f0-9-]{36}$/.test(id)||!['draw','contribution'].includes(action??'')) return Response.json({error:'Invalid action'},{status:400});
 const scope=v.id+':'+action+':'+id;
 if(operation==='challenge') return Response.json(await generateChallenge(secret,{scope,instrumentation:true}));
 if(operation!=='redeem') return new Response(null,{status:404});
 const body=await readJson(request);
 const result=await validateChallenge(secret,body,{scope,tokenTtlMs:300000,consumeNonce:async(signature,ttlMs)=>{
 const saved=await pool.query("INSERT INTO cap_nonces(signature,expires_at) VALUES($1,now()+($2*interval '1 millisecond')) ON CONFLICT DO NOTHING RETURNING signature",[signature,ttlMs]); return saved.rowCount===1;
 }});
 if(!result.success) return Response.json({success:false,error:'Verification failed'},{status:403});
 await pool.query('INSERT INTO cap_tokens(token_key,scope,expires_at) VALUES($1,$2,$3)',[result.tokenKey,scope,new Date(result.expires)]);
 return Response.json({success:true,token:result.token,expires:result.expires});
 } catch { return Response.json({success:false,error:'Verification unavailable. Please retry.'},{status:503}); }
}
