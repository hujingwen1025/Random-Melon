import {afterEach,it,expect,vi} from 'vitest';
import {entropy} from '../lib/entropy';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('requests exactly two fresh hexadecimal strings and obeys advisory delay',async()=>{
 vi.stubEnv('RANDOM_ORG_API_KEY','test-only');let body:any;
 vi.stubGlobal('fetch',vi.fn(async(_url,options)=>{body=JSON.parse(options.body);return Response.json({result:{random:{data:['a'.repeat(32),'b'.repeat(32)]},advisoryDelay:1234}});}));
 expect(await entropy()).toEqual({hex:'a'.repeat(32)+'b'.repeat(32),delay:1234});
 expect(body.params).toEqual({apiKey:'test-only',n:2,length:32,characters:'0123456789abcdef',replacement:true});expect(body.params).not.toHaveProperty('pregeneratedRandomization');
});
it('fails closed without credentials and never contacts upstream',async()=>{vi.stubEnv('RANDOM_ORG_API_KEY','');const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);await expect(entropy()).rejects.toThrow();expect(fetcher).not.toHaveBeenCalled();});
it.each([{error:{code:402}},{result:{random:{data:['bad','bad']}}},{result:{random:{data:['a'.repeat(32)]}}}])('rejects quota errors and malformed entropy %#',async body=>{vi.stubEnv('RANDOM_ORG_API_KEY','test-only');vi.stubGlobal('fetch',vi.fn(async()=>Response.json(body)));await expect(entropy()).rejects.toThrow();});
it('rejects upstream HTTP failures',async()=>{vi.stubEnv('RANDOM_ORG_API_KEY','test-only');vi.stubGlobal('fetch',vi.fn(async()=>new Response(null,{status:503})));await expect(entropy()).rejects.toThrow();});
