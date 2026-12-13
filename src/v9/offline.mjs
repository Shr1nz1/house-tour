// Package the gallery, comparisons, textures and generated 3D as one self-contained file.
import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url)),base=root+'../../v9/';
const target=process.argv[2];
if(!target)throw Error('provide destination .html');
const read=p=>fs.readFile(p,'utf8');
const site='https://shr1nz1.github.io/house-tour/v9/';
const data={};
for(const p of ['images/','tex/'])for(const name of await fs.readdir(base+p)){
 if(/\.(webp|png)$/.test(name))data[p+name]='data:image/'+name.split('.').at(-1)+';base64,'+(await fs.readFile(base+p+name)).toString('base64')
}
for(const name of ['master-v8','after-v8']){
 const path='../assets/'+name+'.webp';
 data[path]='data:image/webp;base64,'+(await fs.readFile(base+path)).toString('base64')
}
const source=(await read(root+'gallery.js'))
 .replace('new URL(location.href)','new URL("'+site+'")')
 .replace("if(location.protocol!=='file:')history.replaceState(null,'',url())",'')
 .replace('const src=path+\'.webp\', before=',"const src=localAsset(path+'.webp'), before=localAsset(")
 .replace("+'-v8.webp';","+'-v8.webp');")
 .replace("href=path+'.png'","href=localAsset(path+'.png')")
 .replace("src='images/'+b.dataset.room+(night?'-dusk':'')+'.webp'","src=localAsset('images/'+b.dataset.room+(night?'-dusk':'')+'.webp')");
const input=`import {DefaultLoadingManager} from 'three';
function localAsset(s){return files[s.replace(/^\\.\\//,'')]||s}
DefaultLoadingManager.setURLModifier(localAsset);
`+source;
const compiled=await build({stdin:{contents:input,resolveDir:root},bundle:true,minify:true,format:'iife',write:false,target:'es2021',legalComments:'none'});
const css=await read(root+'style.css'),lic=await read(base+'three-license.txt');
let html=(await read(root+'index.html'))
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('href="../?v=8"','href="'+site.replace('v9/','?v=8')+'"')
  .replace(/src="images\/(?:dining|master)\.webp"/g,'')
  .replace('href="images/dining.png"','')
  .replace('<script src="gallery.js"></script>',()=>'<script>const files='+JSON.stringify(data)+';'+compiled.outputFiles[0].text+'</script>');
html=html.replace('</body>',()=> '<!-- '+lic+' -->\n</body>');
await fs.writeFile(target,html);
console.log(Object.keys(data).length+' embedded files; '+Buffer.byteLength(html)+' bytes');
