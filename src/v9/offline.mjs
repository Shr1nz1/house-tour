// Single-file version with the same gallery, originals, materials and local 3D engine.
import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url)),base=root+'../../v9/';
const target=process.argv[2];
if(!target)throw Error('provide destination .html');
const read=p=>fs.readFile(p,'utf8');
const site='https://shr1nz1.github.io/house-tour/v9/';
const data={};
async function embed(path){
 const type=path.split('.').at(-1).replace('jpg','jpeg');
 data[path]='data:image/'+type+';base64,'+(await fs.readFile(base+path)).toString('base64')
}
for(const p of ['images/','tex/'])for(const name of await fs.readdir(base+p)){
 if(/\.(webp|png|jpg)$/.test(name)&&name!=='light.webp')await embed(p+name)
}
for(const name of ['master','after','kitchen'])await embed('../assets/'+name+'-v8.webp');
const source=(await read(root+'gallery.js'))
 .replace('new URL(location.href)','new URL("'+site+'")')
 .replace("if(location.protocol!=='file:')history.replaceState(null,'',url())",'')
 .replace('const asset=p=>p;', 'const asset=localAsset;')
 .replace(/tour\.js\?v=\d+/g,'tour.js');
const input=`import {DefaultLoadingManager} from 'three';
function localAsset(s){return files[s.replace(/^\\.\\//,'')]||s}
DefaultLoadingManager.setURLModifier(localAsset);
`+source;
const compiled=await build({stdin:{contents:input,resolveDir:root},bundle:true,minify:true,format:'iife',write:false,target:'es2021',legalComments:'none'});
const css=await read(root+'style.css'),lic=await read(base+'three-license.txt');
let html=(await read(root+'index.html'))
  .replace(/<link rel="stylesheet" href="style.css[^"]*">/,()=>'<style>'+css+'</style>')
  .replace('href="../?v=8"','href="'+site.replace('v9/','?v=8')+'"')
  .replace(/src="images\/[^"]+"/g,'')
  .replace('href="images/dining.png"','')
  .replace(/<script src="gallery.js[^"]*"><\/script>/,()=>'<script>const files='+JSON.stringify(data)+';'+compiled.outputFiles[0].text+'</script>');
html=html.replace('</body>',()=> '<!-- '+lic+' -->\n</body>');
if(html.includes('<script src=')||html.includes('rel="stylesheet"')||!html.includes('const files='))throw Error('missing embed');
await fs.writeFile(target,html);
console.log(Object.keys(data).length+' embedded files; '+Buffer.byteLength(html)+' bytes');
