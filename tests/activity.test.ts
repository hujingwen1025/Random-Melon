import {it,expect,vi} from 'vitest';
import {publicActivity,activityLabel} from '../lib/activity';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
import DiceFaces from '../app/dice-faces';
vi.mock('../lib/db',()=>({pool:{query:vi.fn(async()=>({rows:[{id:'42',created_at:'2026-12-18T00:00:00Z',data:{action:'draw',kind:'dice',value:12,rolls:[6,6],before:3,after:4,contributionId:'private-id',choices:['secret']}}]}))}}));
it.each(['number','coin','dice','choice','contribution'])('public activity allowlists only action metadata for %s',kind=>{
 const action=kind==='contribution'?'contribution':'draw';
 expect(publicActivity({action,kind,...{value:'outcome-secret-98765',rolls:[6],before:1,after:2,contributionId:'secret'}})).toEqual({action,kind});
 expect(activityLabel({action,kind})).not.toContain('outcome-secret-98765');
});
it('removes historical outcomes from the SSE response before broadcasting',async()=>{
 const {GET}=await import('../app/api/events/route');const abort=new AbortController();
 const response=await GET(new Request('http://localhost/api/events?after=0',{signal:abort.signal}));
 const reader=response.body!.getReader();const first=await reader.read();abort.abort();await reader.cancel();
 const text=new TextDecoder().decode(first.value);const data=JSON.parse(text.split('data: ')[1].trim());
 expect(data).toEqual({id:'42',created_at:'2026-12-18T00:00:00Z',data:{action:'draw',kind:'dice'}});
});
it('renders six-sided results as pips, with accessible labels and no printed roll numbers',()=>{
 const markup=renderToStaticMarkup(React.createElement(DiceFaces,{rolls:[1,6],sides:6}));
 expect(markup.match(/<circle/g)).toHaveLength(7);expect(markup).not.toContain('<text');
 expect(markup).toContain('Die 2: 6 on a 6-sided die');
});
it('renders nonstandard dice as labeled faceted faces',()=>{
 const markup=renderToStaticMarkup(React.createElement(DiceFaces,{rolls:[17],sides:20}));
 expect(markup).toContain('Die 1: 17 on a 20-sided die');expect(markup).toContain('<path');expect(markup).toContain('>17</text>');
});
