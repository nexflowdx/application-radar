import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';

import {aggregate,STATES,LABELS,EVENT_LABELS} from './model.mjs';
const showDate=d=>d?new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z')):'Date not confirmed';
const tone=['pending','progress','declined','approved','closed','unknown'];
const tabs=[['','All'],['job','Jobs'],['freelance','Freelance']];
const icon=<svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="9" stroke="currentColor" strokeWidth="2"/><path d="M8 22V16m5 6V12m6 10V8m5 14V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
function App({data}){
 const [kind,setKind]=useState(''),[platform,setPlatform]=useState(''),[current,setCurrent]=useState(''),[week,setWeek]=useState(true);
 const options=Array.from(new Set(data.processes.filter(p=>!kind||p.kind===kind).map(p=>p.origin))).sort((a,b)=>a.localeCompare(b,'en-US'));
 const metrics=aggregate(data,{kind,platform,current,week});
 const total=metrics.rows.length;
 const upcoming=metrics.historicalMoves.slice().sort((a,b)=>b.date.localeCompare(a.date));
 const byId=new Map(data.processes.map(p=>[p.id,p]));
 const percent=metrics.mature?new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:0}).format(metrics.advanced14/metrics.mature):'—';
 const reset=()=>{setKind('');setPlatform('');setCurrent('');setWeek(true)};
 return <><header className="top"><div className="wrap top-inner"><span className="brand">{icon} Application Radar</span><span className="secure">Sample data</span></div></header>
 <div className="wrap"><section className="intro"><p className="eyebrow">JOBS & FREELANCE</p><h1>How are your applications doing?</h1><p className="lead">See what you submitted, what moved forward, and which platforms still need checking.</p><p className="stamp">Demo with fictional data. As of {showDate(data.cutoff)}.</p></section>
 <section className="filters" aria-label="Dashboard filters">
   <div className="segments" aria-label="Opportunity type">{tabs.map(([key,label])=><button type="button" key={label} aria-pressed={kind===key} onClick={()=>{setKind(key);setPlatform('')}}>{label}</button>)}</div>
   <label>Date range<select value={week?'sample':'all'} onChange={e=>setWeek(e.target.value==='sample')}><option value="sample">{showDate(data.window.from)} to {showDate(data.window.to)}</option><option value="all">All recorded history</option></select></label>
   <label>Platform<select value={platform} onChange={e=>setPlatform(e.target.value)}><option value="">All</option>{options.map(p=><option key={p}>{p}</option>)}</select></label>
   <label>Current status<select value={current} onChange={e=>setCurrent(e.target.value)}><option value="">All</option>{STATES.map(p=><option key={p} value={p}>{LABELS[p]}</option>)}</select></label>
   <button type="button" className="reset" onClick={reset}>Clear filters</button>
 </section>
 <section className="kpis" aria-label="Period summary" aria-live="polite">
  <Tile value={metrics.submitted} label="Dated submissions" subtitle={metrics.undated?metrics.undated+' with no confirmed date':'Applications and proposals'}/>
  <Tile value={metrics.pending} label="Awaiting a response" subtitle="An acknowledgment does not count as progress"/>
  <Tile value={metrics.ever} label="Moved forward" subtitle="Progress still counts after a rejection"/>
  <Tile value={percent} label="Advanced within 14 days" subtitle={metrics.mature?metrics.mature+' submissions had a full 14-day window':'No submissions with a full 14-day window yet'}/>
 </section>
 <div className="split"><section className="card"><h2>Submission status</h2><p className="sub">Select a status to filter the list.</p>
 <div className="bars">{STATES.map((state,i)=><button key={state} className={'barrow '+(current===state?'chosen':'')} aria-pressed={current===state} onClick={()=>setCurrent(current===state?'':state)}>
  <span>{LABELS[state]}</span><span className="track" aria-hidden="true"><span className={'fill '+tone[i]} style={{width:(total?Math.round(metrics.statuses[state]/total*100):0)+'%'}}/></span><b>{metrics.statuses[state]}</b>
 </button>)}</div></section>
 <section className="card"><h2>Activity in this period</h2><p className="sub">Includes updates on applications submitted before this period.</p>
 {upcoming.length?<ul className="events">{upcoming.map((e,i)=><li key={i}><span className={'eventtype '+(e.type==='rejected'?'declined':'progress')}>{EVENT_LABELS[e.type] ?? e.type}</span><div><strong>{byId.get(e.id)?.company??'Application'}</strong><span>{showDate(e.date)} · {byId.get(e.id)?.origin}</span></div></li>)}</ul>:<p className="blank">No confirmed updates match these filters.</p>}
 </section></div>
 <section className="card" aria-label="Application and proposal list"><div className="section-title"><h2>Applications and proposals</h2><span>{total} matching</span></div>
 {total?<ul className="processes">{metrics.rows.map(p=><li key={p.id}><div><strong>{p.title}</strong><p>{p.company} · {p.origin}{p.origin!==p.portal?' / '+p.portal:''}</p></div><div className="process-state"><span className={'chip '+tone[STATES.indexOf(p.state)]}>{LABELS[p.state]}</span><small>{showDate(p.sent)}</small></div></li>)}</ul>:<p className="blank">No submissions match these filters. Try a different date range or clear the filters.</p>}
 </section>
 <details className="card coverage"><summary>Platform coverage</summary><p className="sub">Blocked access or an unconfirmed account does not mean there were no opportunities.</p><ul>{data.coverage.map(x=><li key={x.platform}><strong>{x.platform}</strong><span>{x.status}</span></li>)}</ul></details>
 <footer>React demo with a Cloudflare Worker and SQLite/D1. This dashboard does not submit proposals or change applications.</footer>
 </div></>
}
function Tile({value,label,subtitle}){return <article className="tile"><p>{label}</p><strong>{value}</strong><small>{subtitle}</small></article>}
const root=createRoot(document.getElementById('root'));
async function start(){
 root.render(<div className="wrap intro" role="status">Loading applications…</div>);
 try{
  const res=await fetch('/api/snapshot',{cache:'no-store'});
  if(!res.ok)throw Error('Data unavailable');
  const data=await res.json();
  root.render(<App data={data}/>);
 }catch{root.render(<div className="wrap intro"><h1>Couldn't load the dashboard</h1><p>The data is currently unavailable.</p><button type="button" className="reset" onClick={start}>Try again</button></div>);}
}
start();
