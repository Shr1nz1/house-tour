import {build} from 'esbuild';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const source=fileURLToPath(new URL('.',import.meta.url));
const out=source+'../../studio/';
await build({absWorkingDir:source,entryPoints:['tour.js'],bundle:true,format:'esm',minify:true,supported:{'template-literal':false},target:'es2021',outdir:out,legalComments:'none'});
for(const file of ['style.css','index.html','gallery.js'])await fs.copyFile(source+file,out+file);
await fs.copyFile(source+'../../node_modules/three/LICENSE',out+'three-license.txt');
