export async function readJson(request:Request,limit=64000){
 const reader=request.body?.getReader();if(!reader)throw new Error('invalid_body');
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error('request_too_large');}chunks.push(value);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
