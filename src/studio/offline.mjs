import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const src=fileURLToPath(new URL('.',import.meta.url)),site=src+'../../studio/';
const read=p=>fs.readFile(site+p,'utf8');
const dst=process.argv[2];
if(!dst)throw Error('Pass an output HTML path.');
const files={};
for(let dir of ['img','tex'])for(let n of await fs.readdir(site+dir)){
 if(!n.endsWith('.webp'))continue;
 let f=dir+'/'+n;
 files[f]='data:image/webp;base64,'+(await fs.readFile(site+f)).toString('base64');
}
const js="import {DefaultLoadingManager} from 'three';\nfunction inline(s){return files[s.replace(/^\\.\\//,'')]||s}\nDefaultLoadingManager.setURLModifier(inline);\n"+(await read('gallery.js')).replace('const asset=p=>p;', 'const asset=inline;');
const compiled=await build({stdin:{contents:js,resolveDir:src},bundle:true,minify:true,format:'iife',write:false,target:'es2021',legalComments:'none'});
const css=await read('style.css'),license=await read('three-license.txt');
const html=(await read('index.html'))
 .replace(/<link rel="stylesheet" [^>]+>/,()=>'<style>'+css+'</style>')
 .replace(/<meta property="og:image"[^>]+>/,'')
 .replace('class="brand" href="./"','class="brand" href="#review"')
 .replace('href="three-license.txt"','href="data:text/plain;charset=utf-8,'+encodeURIComponent(license)+'"')
 .replace(/<script src="gallery.js[^"]*"><\/script>/,()=>'<script>const files='+JSON.stringify(files)+';'+compiled.outputFiles[0].text+'</script>');
if(!html.includes('const files=')||Object.keys(files).length!==35)throw Error('Check embedded files');
await fs.writeFile(dst,html);
console.log(Object.keys(files).length+' embedded images and textures, '+Buffer.byteLength(html)+' bytes');
