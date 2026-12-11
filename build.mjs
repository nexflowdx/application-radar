import fs from 'node:fs/promises';
import {build} from 'esbuild';
await fs.mkdir('dist/server',{recursive:true});
await build({entryPoints:['app.jsx'],bundle:true,minify:true,format:'esm',target:['es2022'],outfile:'dist/app.js',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}});
for(const file of ['index.html','app.css'])await fs.copyFile(file,'dist/'+file);
await build({entryPoints:['worker.mjs'],bundle:true,platform:'browser',format:'esm',minify:true,target:['es2022'],outfile:'dist/server/index.js',loader:{'.html':'text','.css':'text','.js':'js','.svg':'text','.webmanifest':'text','.png':'binary','.ico':'binary'},plugins:[{name:'embedded-app',setup(b){b.onLoad({filter:/dist\/app\.js$/},async a=>({contents:await fs.readFile(a.path,'utf8'),loader:'text'}));}}]});
