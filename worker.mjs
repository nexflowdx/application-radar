import HTML from './dist/index.html';
import CSS from './dist/app.css';
import APP from './dist/app.js';
import initial from './snapshot.json';
import ICON from './radar.svg';
import MANIFEST from './radar.webmanifest';
import ICON192 from './radar-icon-192.png';
import ICON512 from './radar-icon-512.png';
import MASK from './radar-icon-maskable.png';
import APPLE from './apple-touch-icon.png';
import PNG48 from './radar-favicon-48.png';
import ICO from './favicon.ico';
const assets={
 '/radar-favicon-48.png':[PNG48,'image/png'],
 '/favicon.ico':[ICO,'image/x-icon'],
 '/favicon.svg':[ICON,'image/svg+xml'],
 '/radar.webmanifest':[MANIFEST,'application/manifest+json; charset=utf-8'],
 '/radar-icon-192.png':[ICON192,'image/png'],
 '/radar-icon-512.png':[ICON512,'image/png'],
 '/radar-icon-maskable.png':[MASK,'image/png'],
 '/apple-touch-icon.png':[APPLE,'image/png']
};
const privateHeaders={'cache-control':'private, no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer'};
const response=(body,kind,status=200)=>new Response(body,{status,headers:{...privateHeaders,'content-type':kind}});
const json=(body,status=200)=>response(JSON.stringify(body),'application/json;charset=utf-8',status);
const selectMeta='SELECT cutoff, week_from AS start, week_to AS end FROM radar_settings WHERE id = 1';
async function initialize(db){
 if(await db.prepare(selectMeta).first())return;
 const statements=[];
 for(const p of initial.processes)
  statements.push(db.prepare('INSERT OR IGNORE INTO radar_processes (id,kind,origin,portal,company,title,sent,state) VALUES (?,?,?,?,?,?,?,?)').bind(p.id,p.kind,p.origin,p.portal,p.company,p.title,p.sent,p.state));
 for(const e of initial.events)
  statements.push(db.prepare('INSERT OR IGNORE INTO radar_events (process_id,event_on,kind) VALUES (?,?,?)').bind(e.id,e.date,e.type));
 for(const c of initial.coverage)
  statements.push(db.prepare('INSERT OR IGNORE INTO radar_coverage (platform,status) VALUES (?,?)').bind(c.platform,c.status));
 statements.push(db.prepare('INSERT OR IGNORE INTO radar_settings (id,cutoff,week_from,week_to) VALUES (1,?,?,?)').bind(initial.cutoff,initial.window.from,initial.window.to));
 await db.batch(statements);
}
export async function readSnapshot(db){
 await initialize(db);
 const [settings, processes, events, coverage]=await db.batch([
  db.prepare(selectMeta),
  db.prepare('SELECT id,kind,origin,portal,company,title,sent,state FROM radar_processes ORDER BY sent DESC NULLS LAST, id'),
  db.prepare('SELECT process_id AS id, event_on AS date, kind AS type FROM radar_events ORDER BY event_on DESC, process_id'),
  db.prepare('SELECT platform,status FROM radar_coverage ORDER BY platform')
 ]);
 const meta=settings.results[0];
 if(!meta)throw Error('Radar settings unavailable');
 return {cutoff:meta.cutoff,window:{from:meta.start,to:meta.end},processes:processes.results,events:events.results,coverage:coverage.results};
}
export default {async fetch(request,env){
 const {pathname}=new URL(request.url);
 if(request.method!=='GET')return json({error:'Method not allowed.'},405);
 if(pathname==='/')return response(HTML,'text/html; charset=utf-8');
 if(pathname==='/app.css')return response(CSS,'text/css; charset=utf-8');
 if(pathname==='/app.js')return response(APP,'application/javascript; charset=utf-8');
 if(Object.hasOwn(assets,pathname))return response(...assets[pathname]);
 if(pathname==='/api/snapshot'){
  try{ return json(await readSnapshot(env.DB)); }catch(err){console.error('Radar D1 read failed',String(err));return json({error:'Database unavailable. Please try again.'},503);}
 }
 return json({error:'Page not found.'},404);
}};
