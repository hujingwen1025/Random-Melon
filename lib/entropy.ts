export async function entropy(): Promise<{hex:string; delay:number}> {
 const apiKey=process.env.RANDOM_ORG_API_KEY;
 if (!apiKey) throw new Error('Fresh randomness is not configured. Please try later.');
 const response=await fetch('https://api.random.org/json-rpc/4/invoke', {
  method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(10000),
  body:JSON.stringify({jsonrpc:'2.0',method:'generateStrings',params:{apiKey,n:2,length:32,characters:'0123456789abcdef',replacement:true},id:1})
 });
 if(!response.ok) throw new Error('Fresh randomness is temporarily unavailable.');
 const data=await response.json();
 const parts=data.result?.random?.data;
 if(data.error || !Array.isArray(parts) || parts.length!==2 || parts.some((s:unknown)=>typeof s!=='string'||!/^[a-f0-9]{32}$/.test(s))) throw new Error('Fresh randomness is temporarily unavailable.');
 return {hex:parts.join(''), delay:Math.max(0, Number(data.result.advisoryDelay)||0)};
}
