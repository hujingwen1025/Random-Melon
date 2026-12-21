import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const source=await readFile(new URL('app/icon.svg',root),'utf8');
await mkdir(new URL('public/icons/',root),{recursive:true});
async function png(size,path,svg=source){await sharp(Buffer.from(svg)).resize(size,size).png().toFile(fileURLToPath(new URL(path,root)));}
await png(180,'app/apple-icon.png');
await png(192,'public/icons/random-melon-192.png');
await png(512,'public/icons/random-melon-512.png');
await png(512,'public/icons/random-melon-maskable-512.png',source.replace('id="melon-mark"','id="melon-mark" transform="translate(256 256) scale(0.88) translate(-256 -256)"'));
// PNG-compressed ICO frames retain detail at the browser's chosen display scale.
const sizes=[16,32,48];
const images=await Promise.all(sizes.map(size=>sharp(Buffer.from(source)).resize(size,size).png().toBuffer()));
const header=Buffer.alloc(6);header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);
let offset=6+16*images.length;
const entries=images.map((data,index)=>{const entry=Buffer.alloc(16);entry[0]=sizes[index];entry[1]=sizes[index];entry.writeUInt16LE(1,4);entry.writeUInt16LE(32,6);entry.writeUInt32LE(data.length,8);entry.writeUInt32LE(offset,12);offset+=data.length;return entry;});
await writeFile(new URL('app/favicon.ico',root),Buffer.concat([header,...entries,...images]));
console.log('Generated favicon, Apple touch icon and mobile manifest icons from app/icon.svg.');
