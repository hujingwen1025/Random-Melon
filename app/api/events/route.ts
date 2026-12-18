import { publicActivity } from '../../../lib/activity';
import { pool } from '../../../lib/db';
export const dynamic='force-dynamic';
export async function GET(request:Request) {
 let after=Number(request.headers.get('last-event-id')??new URL(request.url).searchParams.get('after')??0);
 if(!Number.isSafeInteger(after)||after<0) after=0;
 if(!request.headers.get('last-event-id')&&!new URL(request.url).searchParams.has('after')) { const latest=(await pool.query('SELECT COALESCE(max(id),0) AS id FROM events')).rows[0];after=Math.max(0,Number(latest.id)-12); }
 const encoder=new TextEncoder(); let closed=false;
 const stream=new ReadableStream({async start(controller){
 request.signal.addEventListener('abort',()=>{closed=true;});
 try { while(!closed) {
 const rows=(await pool.query('SELECT id,data,created_at FROM events WHERE id>$1 ORDER BY id LIMIT 100',[after])).rows;
 for(const row of rows) { controller.enqueue(encoder.encode('id: '+row.id+'\ndata: '+JSON.stringify({id:row.id,created_at:row.created_at,data:publicActivity(row.data)})+'\n\n')); after=Number(row.id); }
 controller.enqueue(encoder.encode(': heartbeat\n\n'));
 await new Promise(r=>setTimeout(r,1500));
 }} catch { /* Browser reconnects using its last event ID. */ } finally { try{controller.close();}catch{} }
 },cancel(){closed=true;}});
 return new Response(stream,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'}});
}
