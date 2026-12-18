import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { pool } from './db';
export const NOTICE_VERSION='2026-12-18.1';
export async function visitor() {
 const jar=await cookies();
 let id=jar.get('melon-visitor')?.value;
 let row=id&&/^[a-f0-9-]{36}$/.test(id)?(await pool.query('SELECT * FROM visitors WHERE id=$1 AND expires_at>now()',[id])).rows[0]:null;
 if(!row) {
  id=randomUUID();
  row=(await pool.query('INSERT INTO visitors(id) VALUES($1) RETURNING *',[id])).rows[0];
  jar.set('melon-visitor',id,{httpOnly:true,secure:process.env.COOKIE_SECURE==='true',sameSite:'lax',path:'/',maxAge:365*86400});
 }
 return row;
}
export function sameOrigin(request:Request) {
 if(!process.env.APP_ORIGIN || request.headers.get('origin')!==process.env.APP_ORIGIN) throw new Error('origin_forbidden');
}
export async function rate(key:string,limit:number,seconds:number) {
 const result=await pool.query(`INSERT INTO rate_limits(key,count,expires_at) VALUES($1,1,now()+($2*interval '1 second')) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN rate_limits.expires_at<now() THEN 1 ELSE rate_limits.count+1 END, expires_at=CASE WHEN rate_limits.expires_at<now() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END RETURNING count`,[key,seconds]);
 if(result.rows[0].count>limit) throw new Error('rate_limited');
}

export async function ipRate(request:Request){
 // Only trust forwarded addresses behind a proxy that overwrites incoming forwarding headers.
 const address=process.env.TRUST_PROXY==='true'?(request.headers.get('x-forwarded-for')?.split(',')[0].trim()??'unknown'):'direct';
 const {createHmac}=await import('node:crypto');
 const key=createHmac('sha256',process.env.CAP_SECRET??'unconfigured').update(address).digest('hex');
 await rate('ip:'+key,300,60);
}
