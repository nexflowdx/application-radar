import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from './dist/server/index.js';

const db=new DatabaseSync('.radar-demo-en.sqlite');
db.exec('PRAGMA foreign_keys=ON');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const DB={
 prepare(query){
  const stmt={query,args:[],bind(...args){return {...stmt,args}},async first(){return db.prepare(query).get(...this.args)??null}};
  return stmt;
 },
 async batch(statements){
  db.exec('BEGIN');
  try{
   const result=statements.map(({query,args})=>{const s=db.prepare(query);return {results:query.startsWith('SELECT')?s.all(...args):(s.run(...args),[])}});
   db.exec('COMMIT');return result;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
};
const port=4173, host='127.0.0.1';
const server=createServer(async (req,res)=>{
 try{
  const request=new Request('http://'+host+':'+port+req.url,{method:req.method});
  const response=await app.fetch(request,{DB});
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Local server error');}
});
server.listen(port,host,()=>console.log('Application Radar (demo): http://'+host+':'+port));
process.on('SIGINT',()=>server.close(()=>{db.close();process.exit(0)}));
