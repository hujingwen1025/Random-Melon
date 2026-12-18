import {afterAll,describe,it,expect} from 'vitest';
import pg from 'pg';
import {randomUUID} from 'node:crypto';
import {spawn,type ChildProcess} from 'node:child_process';
import {sha,mix,draw} from '../lib/rng';
const enabled=!!process.env.INTEGRATION_DATABASE_URL;
const pool=new pg.Pool({connectionString:process.env.INTEGRATION_DATABASE_URL});
const base='http://localhost:3000';const visitors:string[]=[];let worker:ChildProcess|undefined;
const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function person(ack=true){const id=randomUUID();visitors.push(id);await pool.query('INSERT INTO visitors(id,acknowledged_version) VALUES($1,$2)',[id,ack?'2026-12-18.1':null]);return id;}
async function token(visitor:string,id:string,action='draw',expired=false){const secret=randomUUID(),key=randomUUID();await pool.query("INSERT INTO cap_tokens(token_key,scope,expires_at) VALUES($1,$2,now()+($3*interval '1 second'))",[key+':'+sha(secret),visitor+':'+action+':'+id,expired?-1:300]);return key+':'+secret;}
async function post(visitor:string,id:string,capToken:string,payload:any={kind:'coin'},action='draw',origin=base){return fetch(base+(action==='draw'?'/api/draws':'/api/contributions'),{method:'POST',headers:{origin,cookie:'melon-visitor='+visitor,'Content-Type':'application/json'},body:JSON.stringify({requestId:id,capToken,payload})});}
function startWorker(mode='success'){worker=spawn(process.execPath,['--import','tsx','--import','./tests/entropy-fixture.mjs','scripts/worker.ts'],{env:{...process.env,DATABASE_URL:process.env.INTEGRATION_DATABASE_URL,MELON_TEST_ENTROPY_MODE:mode},stdio:'ignore'});}
async function stopWorker(){if(!worker)return;const child=worker;worker=undefined;await new Promise<void>(resolve=>{child.once('exit',()=>resolve());child.kill('SIGTERM');});}
async function wait(id:string){for(let i=0;i<100;i++){const row=(await pool.query('SELECT * FROM jobs WHERE id=$1',[id])).rows[0];if(['complete','failed'].includes(row.status))return row;await delay(100);}throw new Error('Worker timeout');}
async function state(){return (await pool.query('SELECT * FROM chain WHERE id=1')).rows[0];}
afterAll(async()=>{await stopWorker();for(const id of visitors){await pool.query('DELETE FROM events WHERE job_id IN (SELECT id FROM jobs WHERE visitor_id=$1)',[id]);await pool.query('DELETE FROM jobs WHERE visitor_id=$1',[id]);await pool.query('DELETE FROM visitors WHERE id=$1',[id]);await pool.query('DELETE FROM cap_tokens WHERE scope LIKE $1',[id+':%']);}await pool.end();});
describe.skipIf(!enabled)('real HTTP and PostgreSQL admission',()=>{
 it('enforces acknowledgment, origin, token expiry, session and request scope',async()=>{
 const a=await person(),b=await person(),unack=await person(false);
 expect((await post(unack,randomUUID(),'invalid')).status).toBe(412);
 expect((await post(a,randomUUID(),'invalid',undefined,'draw','https://attacker.invalid')).status).toBe(403);
 expect((await post(a,randomUUID(),'invalid')).status).toBe(403);
 const expired=randomUUID();expect((await post(a,expired,await token(a,expired,'draw',true))).status).toBe(403);
 const request=randomUUID(),t=await token(a,request);expect((await post(b,request,t)).status).toBe(403);
 expect((await post(a,randomUUID(),t)).status).toBe(403);
 expect((await post(a,request,t)).status).toBe(202);
 // Recovery of the same request requires no second verification, but payload changes are rejected.
 expect((await post(a,request,'already-used')).status).toBe(202);
 expect((await post(a,request,'already-used',{kind:'number',min:1,max:10})).status).toBe(409);
 expect(Number((await pool.query('SELECT count(*) FROM jobs WHERE id=$1',[request])).rows[0].count)).toBe(1);
 await pool.query("UPDATE jobs SET status='failed' WHERE id=$1",[request]);
 });
 it('serializes simultaneous duplicate submissions and rejects another pending action',async()=>{
 const a=await person(),id=randomUUID(),t=await token(a,id);
 const responses=await Promise.all(Array.from({length:5},()=>post(a,id,t)));
 expect(responses.map(r=>r.status)).toEqual([202,202,202,202,202]);
 const other=randomUUID();expect((await post(a,other,await token(a,other))).status).toBe(409);
 await pool.query("UPDATE jobs SET status='failed' WHERE id=$1",[id]);
 });
 it('rejects oversized bodies without relying on Content-Length',async()=>{
 const a=await person();const response=await fetch(base+'/api/draws',{method:'POST',headers:{origin:base,cookie:'melon-visitor='+a,'Content-Type':'application/json'},body:JSON.stringify({padding:'x'.repeat(65000)})});expect(response.status).toBe(413);
 });
 it('applies known entropy, updates one chain per action, recovers processing after restart, and fails closed',async()=>{
 const a=await person();let original=await state();expect(original).toBeTruthy();
 const input=sha('integration contribution'),id=randomUUID();
 expect((await post(a,id,await token(a,id,'contribution'),{inputHash:input},'contribution')).status).toBe(202);
 // Simulate an interrupted worker before final commitment.
 await pool.query("UPDATE jobs SET status='processing' WHERE id=$1",[id]);startWorker();const result=await wait(id);await stopWorker();
 const r=sha('isolated integration fixture 0');const expected=mix(original.hash,r,input);
 expect(result.status).toBe('complete');expect(result.result.before).toBe(draw(mix(original.hash,r,original.input_hash),{kind:'number',min:1,max:10}).value);expect(result.result.after).toBe(draw(expected,{kind:'number',min:1,max:10}).value);
 let current=await state();expect(current.hash).toBe(expected);expect(current.input_hash).toBe(input);expect(BigInt(current.version)).toBe(BigInt(original.version)+1n);
 const b=await person();const next=randomUUID();expect((await post(b,next,await token(b,next),{kind:'choice',choices:['secret-a','secret-b']})).status).toBe(202);
 startWorker();const drawn=await wait(next);await stopWorker();current=await state();expect(current.hash).toBe(mix(expected,r,input));expect(drawn.result.contributionId).toBe(id);
 const event=(await pool.query('SELECT data FROM events WHERE job_id=$1',[next])).rows[0].data;expect(JSON.stringify(event)).not.toContain('secret-');
 const failed=randomUUID();expect((await post(a,failed,await token(a,failed))).status).toBe(202);original=await state();startWorker('fail');expect((await wait(failed)).status).toBe('failed');await stopWorker();expect(await state()).toEqual(original);
 },30000);
 it('rejects a full queue and expires old unprocessed work',async()=>{
 const a=await person();
 for(let i=0;i<100;i++){const id=randomUUID();await pool.query("INSERT INTO jobs(id,visitor_id,idempotency_key,payload_hash,action,payload,created_at) VALUES($1,$2,$1,'fixture','draw','{\"kind\":\"coin\"}',now()-interval '61 seconds')",[id,a]);}
 const b=await person(),id=randomUUID();const response=await post(b,id,await token(b,id));expect(response.status).toBe(409);expect((await response.json()).error).toBe('queue_full');
 startWorker();await delay(1000);await stopWorker();
 expect(Number((await pool.query("SELECT count(*) FROM jobs WHERE visitor_id=$1 AND status='failed'",[a])).rows[0].count)).toBe(100);
 });
 it('rolls back chain and receipt when activity insertion fails',async()=>{
 const a=await person(),id=randomUUID(),original=await state();
 await pool.query(`CREATE OR REPLACE FUNCTION melon_test_fail_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.job_id = '${id}'::uuid THEN RAISE EXCEPTION 'isolated transaction failure'; END IF; RETURN NEW; END; $$`);
 await pool.query('CREATE TRIGGER melon_test_failure BEFORE INSERT ON events FOR EACH ROW EXECUTE FUNCTION melon_test_fail_event()');
 try{expect((await post(a,id,await token(a,id))).status).toBe(202);startWorker();expect((await wait(id)).status).toBe('failed');await stopWorker();expect(await state()).toEqual(original);expect((await pool.query('SELECT id FROM events WHERE job_id=$1',[id])).rowCount).toBe(0);}finally{await stopWorker();await pool.query('DROP TRIGGER IF EXISTS melon_test_failure ON events');await pool.query('DROP FUNCTION IF EXISTS melon_test_fail_event()');}
 },20000);
 it('does not expose chain state through public API responses or other visitors history',async()=>{
 const a=await person(),b=await person();const id=randomUUID();await post(a,id,await token(a,id));
 const response=await fetch(base+'/api/requests/'+id,{headers:{cookie:'melon-visitor='+b}});expect(response.status).toBe(404);
 const own=await (await fetch(base+'/api/requests/'+id,{headers:{cookie:'melon-visitor='+a}})).json();expect(own).not.toHaveProperty('payload_hash');expect(own).not.toHaveProperty('hash');expect(own).not.toHaveProperty('visitor_id');
 await pool.query("UPDATE jobs SET status='failed' WHERE id=$1",[id]);
 });
});
