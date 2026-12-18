// Test harness only. Never included in the production image.
import {createHash} from 'node:crypto';
process.env.RANDOM_ORG_API_KEY='isolated-test-fixture';
const original=globalThis.fetch;let count=0;
globalThis.fetch=async(input,options)=>{
 if(String(input)==='https://api.random.org/json-rpc/4/invoke'){
  if(process.env.MELON_TEST_ENTROPY_MODE==='fail') throw new Error('isolated upstream outage');
  const hex=createHash('sha256').update('isolated integration fixture '+count++).digest('hex');
  return Response.json({result:{random:{data:[hex.slice(0,32),hex.slice(32)]},advisoryDelay:0}});
 }
 return original(input,options);
};
