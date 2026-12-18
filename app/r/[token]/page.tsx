import { displayLabel } from '../../../lib/display';
import DiceFaces from '../../dice-faces';
import { pool } from '../../../lib/db';
import { notFound } from 'next/navigation';
export const dynamic='force-dynamic';
export default async function Receipt({params}:{params:Promise<{token:string}>}) {
 const {token}=await params;if(!/^[a-f0-9]{48}$/.test(token))notFound();
 const row=(await pool.query("SELECT action,payload,result,completed_at FROM jobs WHERE share_token=$1 AND status='complete'",[token])).rows[0];if(!row)notFound();
 return <main className="receipt"><a href="/">Random Melon</a><h1>A little slice of chance.</h1><p>{row.action==='contribution'?'A contribution to the shared generator':displayLabel(row.payload.kind)+' result'}</p>{row.payload.kind==='number'&&<p>Inclusive range: {row.payload.min} to {row.payload.max}</p>}{row.payload.kind==='dice'&&<p>{row.payload.count} dice with {row.payload.sides} sides each</p>}{row.payload.kind==='choice'&&<p>One selection from {row.payload.choices.length} equally likely choices</p>}{row.payload.kind==='dice'&&row.result.rolls?<DiceFaces rolls={row.result.rolls} sides={row.payload.sides}/>:<div className="receipt-result">{row.action==='contribution'?`${row.result.before} → ${row.result.after}`:String(row.result.value)}</div>}<p>{new Date(row.completed_at).toLocaleString('en-US',{timeZone:'UTC'})} UTC</p><p>Latest contribution: {row.result.contributionId??'Initial seed'}</p><a href="/">Pick your own result</a></main>;
}
