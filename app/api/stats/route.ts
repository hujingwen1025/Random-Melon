import { pool } from '../../../lib/db';
export const dynamic='force-dynamic';
export async function GET() {
 const rows=(await pool.query("SELECT payload,result FROM jobs WHERE status='complete' AND action='draw' ORDER BY sequence DESC LIMIT 1000")).rows;
 const coin:Record<string,number>={Heads:0,Tails:0},number=Array(10).fill(0),dice=Array(6).fill(0);
 for(const {payload:p,result:r} of rows) {
 if(p.kind==='coin') coin[r.value]++;
 if(p.kind==='number'&&p.min===1&&p.max===10) number[r.value-1]++;
 if(p.kind==='dice'&&p.sides===6) for(const value of r.rolls) dice[value-1]++;
 }
 return Response.json({coin,number,dice});
}
