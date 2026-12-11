// Calendar-only computation: no network, storage, time-of-birth or timezone inference.
const formatter=new Intl.DateTimeFormat('en-US-u-ca-islamic-civil-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
export function cairoToday(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const pick=type=>parts.find(p=>p.type===type)?.value;
 return [pick('year'),pick('month'),pick('day')].join('-');
}
export function gregorianToHijri(value,today=cairoToday()){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>today)return null;
 const date=new Date(value+'T12:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return null;
 const parts=formatter.formatToParts(date),get=type=>Number(parts.find(p=>p.type===type)?.value);
 const year=get('year'),month=get('month'),day=get('day');
 return Number.isInteger(year)&&month>=1&&month<=12&&day>=1&&day<=30?{year,month,day}:null;
}
