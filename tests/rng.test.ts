import { describe,it,expect } from 'vitest';
import { sha,mix,PCG64,draw } from '../lib/rng';
import { drawSchema } from '../lib/validation';
describe('hash chain',()=>{
 it('hashes exact UTF-8 and combines decoded bytes',()=>{
 const h=sha('old'),r=sha('entropy'),u=sha('text');
 expect(mix(h,r,u)).toBe(sha(Buffer.concat([h,r,u].map(v=>Buffer.from(v,'hex')))));
 expect(sha('text ')).not.toBe(u);
 });
 it('rejects malformed internal values',()=>expect(()=>mix('bad',sha('r'),sha('u'))).toThrow());
});
describe('PCG64',()=>{
 it('reproduces the same sequence for the same seed',()=>{
 const a=new PCG64(sha('seed')),b=new PCG64(sha('seed'));
 for(let i=0;i<1000;i++) expect(a.next()).toBe(b.next());
 });
 it('keeps full 64-bit outputs and bounds',()=>{
 const a=new PCG64(sha('seed'));let wide=false;
 for(let i=0;i<10000;i++){const n=a.next();expect(n>=0n&&n<2n**64n).toBe(true);wide ||= n>BigInt(Number.MAX_SAFE_INTEGER);expect(a.bounded(10)).toBeLessThan(10);}
 expect(wide).toBe(true);expect(a.bounded(1)).toBe(0);
 });
 it('returns inclusive numbers, dice totals and listed choices',()=>{
 expect(draw(sha('x'),{kind:'number',min:-4,max:-4}).value).toBe(-4);
 const d=draw(sha('x'),{kind:'dice',count:20,sides:6});
 expect(d.rolls).toHaveLength(20);expect(d.value).toBe(d.rolls!.reduce((a,b)=>a+b,0));
 expect(['a','b']).toContain(draw(sha('x'),{kind:'choice',choices:['a','b']}).value);
 });
});
describe('public configuration validation',()=>{
 it('rejects inverted ranges, duplicates and excessive batches',()=>{
 for(const value of [{kind:'number',min:5,max:1},{kind:'choice',choices:['a','a']},{kind:'dice',count:21,sides:6}])expect(drawSchema.safeParse(value).success).toBe(false);
 });
});

it('matches independent canonical C++ pcg64 outputs',()=>{
const vectors=[
['11182865412690521307','10050669988789264340','11190801026461747883','16651138459933640295','7271898436958437602','3628722603971397040','8077207451505833708','4117837307161671537'],
['4059049731024704644','8873405046227612102','16584247196691135936','16780772052938659298','17046209525608984128','10628029867177377183','9829559525898220629','9269972757625256003'],
['15536810034360030788','2603953974291169144','7425791820477473997','3717638304009114112','7896048443025138803','303774743563279099','14921506427261764312','7310797440026196439']];
vectors.forEach((expected,k)=>{const seed=BigInt(k).toString(16).padStart(32,'0')+BigInt(54+k).toString(16).padStart(32,'0');const rng=new PCG64(seed);expect(expected.map(()=>rng.next().toString())).toEqual(expected);});
});

it('discards the biased low region before mapping bounded outputs',()=>{const rng=new PCG64(sha('rejection'));let calls=0;const values=[0n,5n,16n];rng.next=()=>{calls++;return values.shift()!;};expect(rng.bounded(10)).toBe(6);expect(calls).toBe(3);});
