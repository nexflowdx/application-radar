export const STATES=['awaiting-response','advanced','rejected','accepted','closed','unconfirmed'];
export const LABELS={'awaiting-response':'Awaiting response','advanced':'In process','rejected':'Rejected','accepted':'Accepted','closed':'Closed','unconfirmed':'Unconfirmed'};
export const EVENT_LABELS={advanced:'Advanced',rejected:'Rejected',accepted:'Accepted',submitted:'Submitted'};
export const toDay=d=>Date.parse(d+'T00:00:00Z')/86400000;
export const diff=(later,earlier)=>toDay(later)-toDay(earlier);
const include=(d,start,end)=>d&&(!start||d>=start)&&(!end||d<=end);
export function aggregate(data, filters) {
 const {kind='',platform='',current='',week=false}=filters;
 const pick=p=>(!kind||p.kind===kind)&&(!platform||p.origin===platform)&&(!current||p.state===current);
 const base=data.processes.filter(pick), ids=new Set(base.map(p=>p.id));
 const {from,to}=data.window;
 const latestWeek=week?base.filter(p=>include(p.sent,from,to)):base;
 const submitted=latestWeek.filter(p=>p.sent);
 const movements=data.events.filter(e=>ids.has(e.id)&&include(e.date,week?from:'',week?to:data.cutoff));
 const genuine=new Set(data.events.filter(e=>e.date<=data.cutoff&&['advanced','accepted'].includes(e.type)).map(e=>e.id));
 const mature=submitted.filter(p=>diff(data.cutoff,p.sent)>=14);
 const advanced14=mature.filter(p=>data.events.some(e=>e.id===p.id&&['advanced','accepted'].includes(e.type)&&diff(e.date,p.sent)>=0&&diff(e.date,p.sent)<=14));
 return {rows:latestWeek,submitted:submitted.length,undated:latestWeek.length-submitted.length,pending:latestWeek.filter(p=>p.state==='awaiting-response').length,ever:latestWeek.filter(p=>genuine.has(p.id)).length, mature:mature.length, advanced14:advanced14.length, movements,statuses:Object.fromEntries(STATES.map(state=>[state,latestWeek.filter(p=>p.state===state).length])),historicalMoves:movements.filter(e=>e.type!=='submitted')};
}
