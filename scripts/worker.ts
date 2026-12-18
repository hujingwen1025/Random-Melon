import { pool, transaction } from '../lib/db';
import { entropy } from '../lib/entropy';
import { sha, mix, draw, type Draw } from '../lib/rng';
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
let stopped=false;
process.on('SIGTERM',()=>{stopped=true;}); process.on('SIGINT',()=>{stopped=true;});
const lock=await pool.connect();
const acquired=await lock.query('SELECT pg_try_advisory_lock(724601) AS ok');
if(!acquired.rows[0].ok) { console.error('Another worker is active'); process.exit(1); }
console.log('Random Melon worker ready');
lock.on('error',()=>process.exit(1));
while(!stopped) {
 try {
  await pool.query("UPDATE jobs SET status='failed',error='The queue timed out. Please try again.',completed_at=now() WHERE status='queued' AND created_at < now()-interval '60 seconds'");
  const pending=await pool.query("SELECT * FROM jobs WHERE status IN ('queued','processing') ORDER BY sequence LIMIT 1");
  const job=pending.rows[0];
  if(!job) { await sleep(500); continue; }
  await pool.query("UPDATE jobs SET status='processing' WHERE id=$1",[job.id]);
  try {
   const timing=await pool.query('SELECT next_at FROM upstream WHERE id=1');
   await sleep(Math.max(0,new Date(timing.rows[0].next_at).getTime()-Date.now()));
   const fresh=await entropy();
   await pool.query("UPDATE upstream SET next_at=now()+($1 * interval '1 millisecond') WHERE id=1",[fresh.delay]);
   await transaction(async db=>{
    let state=(await db.query('SELECT * FROM chain WHERE id=1 FOR UPDATE')).rows[0];
    if(!state) {
     // The first action's entropy bootstraps the private genesis; a separate value is required for its action.
     await db.query('INSERT INTO chain(id,hash,input_hash) VALUES(1,$1,$2)',[sha(Buffer.concat([Buffer.from('Random Melon genesis v1'),Buffer.from(fresh.hex,'hex')])),sha('')]);
     return;
    }
    const input=job.action==='contribution'?job.payload.inputHash:state.input_hash;
    const next=mix(state.hash,fresh.hex,input);
    const contribution=job.action==='contribution'?job.id:state.contribution_id;
    const result=job.action==='contribution'?{
     before:draw(mix(state.hash,fresh.hex,state.input_hash),{kind:'number',min:1,max:10}).value,
     after:draw(next,{kind:'number',min:1,max:10}).value
    }:draw(next,job.payload as Draw);
    const receipt={...result,contributionId:contribution};
    await db.query('UPDATE chain SET hash=$1,input_hash=$2,contribution_id=$3,version=version+1 WHERE id=1',[next,input,contribution]);
    await db.query("UPDATE jobs SET status='complete',result=$2,completed_at=now() WHERE id=$1",[job.id,receipt]);
    const event={action:job.action,kind:job.payload.kind??'contribution',...(job.payload.kind==='choice'?{}:result),contributionId:contribution};
    await db.query('INSERT INTO events(job_id,data) VALUES($1,$2)',[job.id,event]);
   });
  } catch { await pool.query("UPDATE jobs SET status='failed',error='Fresh randomness is unavailable. Please try again later.',completed_at=now() WHERE id=$1 AND status!='complete'",[job.id]); }
  await pool.query('DELETE FROM cap_nonces WHERE expires_at<now()');
  await pool.query('DELETE FROM cap_tokens WHERE expires_at<now()');
  await pool.query('DELETE FROM rate_limits WHERE expires_at<now()');
 } catch { console.error('Worker operation failed; retrying database connection'); await sleep(2000); }
}
await lock.query('SELECT pg_advisory_unlock(724601)'); lock.release(); await pool.end();
