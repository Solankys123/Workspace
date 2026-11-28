import type { PortfolioContent } from "./schema";
export type ResumeSuggestion = {
 name:string; role:string; email:string; summary:string;
 links:PortfolioContent["contact"]["links"];
 skills:string[]; certifications:string[];
 experiences:Omit<PortfolioContent["experiences"][number],"id">[];
 education:Omit<PortfolioContent["education"][number],"id">[];
 projects:{title:string;summary:string;technologies:string[];sourceUrl:string;liveUrl:string}[];
 unassigned:string[];
};
const headings:Record<string,string> = {
 "summary":"summary","professional summary":"summary","profile":"summary","objective":"summary","career objective":"summary","about me":"summary",
 "experience":"experience","work experience":"experience","professional experience":"experience","employment history":"experience","internships":"experience",
 "education":"education","academic background":"education","academic qualifications":"education","qualifications":"education",
 "skills":"skills","technical skills":"skills","core skills":"skills","technical proficiency":"skills","tools and technologies":"skills","technologies":"skills",
 "featured project":"projects","featured projects":"projects","additional projects":"projects","selected project":"projects","projects":"projects","personal projects":"projects","academic projects":"projects","selected projects":"projects","project experience":"projects",
 "certifications":"certifications","certificates":"certifications","licenses and certifications":"certifications","courses":"certifications",
 "contact":"contact","contact information":"contact","links":"contact","languages":"other","interests":"other","achievements":"other","awards":"other","references":"other"
};
const clean=(s:string,n:number)=>s.trim().slice(0,n);
const unique=(xs:string[])=>[...new Set(xs.map(s=>s.trim()).filter(Boolean))];
const bullet=(s:string)=>/^[•●▪◦*–-]\s+/.test(s);
const strip=(s:string)=>s.replace(/^[•●▪◦*–-]\s+/,"").trim();
const dateLine=(s:string)=>/\b(?:19|20)\d{2}\b|\b(?:present|current)\b/i.test(s);
const urls=(s:string)=>unique(s.match(/https?:\/\/[^\s<>]+|(?:www\.)?(?:github\.com|linkedin\.com)\/[^\s<>]+/gi)??[]).map(u=>u.replace(/[),.;]+$/,"")).map(u=>/^https?:/i.test(u)?u:"https://"+u).filter(u=>{try{const p=new URL(u);return !p.username&&!p.password&&u.length<=400}catch{return false}});
export function parseResumeText(text:string):ResumeSuggestion {
 const result:ResumeSuggestion={name:"",role:"",email:"",summary:"",links:[],skills:[],certifications:[],experiences:[],education:[],projects:[],unassigned:[]};
 const blocks:Record<string,string[][]>={}; let section="header"; let current:string[]=[];
 const flush=()=>{if(current.length)(blocks[section]??=[]).push(current);current=[];};
 for(const raw of text.split(/\r?\n/)){const line=raw.trim();if(!line){flush();continue;}const normalized=line.replace(/[_═─━]{2,}/g," ").toLowerCase().replace(/[:\s]+$/,"").replace(/\s+/g," ").trim();const h=headings[normalized];if(h){flush();section=h;continue;}if(section==="experience" && !bullet(line) && /\s[|]\s/.test(line) && dateLine(line) && current.length)flush();current.push(line);}flush();
 const header=(blocks.header??[]).flat();
 const name=header[0]??"";if(/^[\p{L}][\p{L} .'-]{1,78}$/u.test(name))result.name=name;
 const role=header[1]??"";if(role.length<=100&&!/[@\d]|https?:|linkedin|github/i.test(role))result.role=role;
 result.email=clean(text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]??"",254);
 result.links=urls([...header,...(blocks.contact??[]).flat()].join("\n")).filter(u=>/^(www\.)?(github\.com|linkedin\.com)$/i.test(new URL(u).hostname)).map(url=>({label:new URL(url).hostname.includes("github")?"GitHub":"LinkedIn",url})).slice(0,8);
 result.summary=clean((blocks.summary??[]).flat().map(strip).join(" "),1200);
 result.skills=unique((blocks.skills??[]).flat().filter(s=>!(/^[A-Z &/]+$/.test(s)&&!s.includes(",")&&s.length>4)).flatMap(s=>strip(s).replace(/^[^:]{1,35}:\s*/,"").split(/[,;|•](?![^()]*\))/))).map(s=>clean(s,60)).slice(0,96);
 result.certifications=unique((blocks.certifications??[]).flat().map(strip)).map(s=>clean(s,120)).slice(0,12);
 for(const b of blocks.experience??[]){const head=b.filter(s=>!bullet(s));const datePattern=/(?:\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+)?\b(?:19|20)\d{2}\s*(?:[–—-]|\bto\b)\s*(?:(?:[A-Za-z]{3,9}\s+)?(?:19|20)\d{2}|Present|Current)\b/i;const inline=head.find(s=>datePattern.test(s));const date=inline?.match(datePattern)?.[0]??head.find(s=>dateLine(s)&&!s.includes("|"))??"";const fields=head.map(s=>date?s.replace(date,"").trim():s).filter(Boolean);const pair=(fields[0]??"").split(/\s+[|–—]\s+|\s+at\s+/i);const role=pair.length>1?pair[0]:fields[0]??"";const organisation=pair.length>1?pair.slice(1).join(" "):fields[1]??"";if(role&&organisation)result.experiences.push({role:clean(role,100),organisation:clean(organisation,110),dates:clean(date,80),contributions:b.filter(bullet).map(s=>clean(strip(s),500)).slice(0,6)});else result.unassigned.push(...b);}
 for(const b of blocks.education??[]){const degreeLine=b.find(s=>/\b(?:b\.?tech|m\.?tech|bachelor|master|degree|diploma|b\.?sc|m\.?sc|mba|bca|mca|ph\.?d|class)\b/i.test(s));const date=degreeLine?.match(/\b(?:19|20)\d{2}\s*$/)?.[0]??b.find(s=>/^\d{4}(?:\s*[-–]\s*\d{4})?$/.test(s))??"";const fields=b.filter(s=>!bullet(s)).map(s=>date?s.replace(new RegExp(" "+date+"$"),"").trim():s).filter(s=>s&&s!==date);const degree=fields.find(s=>/\b(?:b\.?tech|m\.?tech|bachelor|master|degree|diploma|b\.?sc|m\.?sc|mba|bca|mca|ph\.?d|class)\b/i.test(s))??fields[0]??"";const org=fields.find(s=>s!==degree)??"";if(degree&&org)result.education.push({qualification:clean(degree,110),organisation:clean(org,110),dates:clean(date,80),description:clean(fields.filter(s=>s!==degree&&s!==org).map(strip).join(" "),600)});else result.unassigned.push(...b);}
 for(const b of blocks.projects??[]){const title=b[0]??"";if(!title||bullet(title)){result.unassigned.push(...b);continue;}const links=urls(b.join("\n"));const tech=b.slice(1).filter(s=>/^(?:tech(?:nologies| stack)?|tools|stack)\s*:/i.test(strip(s))||(!bullet(s)&&s.includes(" | ")&&!urls(s).length));result.projects.push({title:clean(title,110),summary:clean(b.slice(1).filter(s=>!tech.includes(s)&&!/^https?:/i.test(s)).map(strip).join(" "),360),technologies:unique(tech.flatMap(s=>strip(s).replace(/^(?:tech(?:nologies| stack)?|tools|stack)\s*:/i,"").split(/[,;|]/))).map(s=>clean(s,50)).slice(0,12),sourceUrl:links.find(u=>new URL(u).hostname==="github.com")??"",liveUrl:links.find(u=>new URL(u).hostname!=="github.com"&&new URL(u).hostname!=="linkedin.com")??""});}
 result.unassigned.push(...(blocks.other??[]).flat(),...header.slice(2).filter(s=>!s.includes(result.email||"\0")&&!urls(s).length));
 result.experiences=result.experiences.slice(0,12);result.education=result.education.slice(0,8);result.projects=result.projects.slice(0,12);
 return result;
}
export function mergeResume(d:PortfolioContent,s:ResumeSuggestion,replaceIdentity:boolean):PortfolioContent{
 const same=(a:string,b:string)=>a.trim().toLowerCase()===b.trim().toLowerCase();
 const append=<T,>(old:T[],incoming:T[],eq:(a:T,b:T)=>boolean,max:number)=>{const next=[...old];for(const item of incoming)if(next.length<max&&!next.some(x=>eq(x,item)))next.push(item);return next;};
 const skills=unique(s.skills).filter(x=>!d.capabilities.some(c=>c.skills.some(v=>same(v,x))));
 const groups=Array.from({length:Math.ceil(skills.length/12)},(_,i)=>({id:crypto.randomUUID(),label:i?"Imported skills "+(i+1):"Imported skills",skills:skills.slice(i*12,i*12+12)}));
 return {...d,identity:{...d.identity,name:replaceIdentity&&s.name.trim()?s.name.trim():d.identity.name,role:replaceIdentity&&s.role.trim()?s.role.trim():d.identity.role,introduction:d.identity.introduction||s.summary},
 contact:{...d.contact,email:d.contact.email||s.email,links:append(d.contact.links,s.links,(a,b)=>same(a.url,b.url),8),showEmail:d.contact.email?d.contact.showEmail:false},
 experiences:append(d.experiences,s.experiences.filter(x=>x.role.trim()&&x.organisation.trim()).map(x=>({...x,id:crypto.randomUUID()})),(a,b)=>same(a.role,b.role)&&same(a.organisation,b.organisation)&&same(a.dates,b.dates),12),
 education:append(d.education,s.education.filter(x=>x.qualification.trim()&&x.organisation.trim()).map(x=>({...x,id:crypto.randomUUID()})),(a,b)=>same(a.qualification,b.qualification)&&same(a.organisation,b.organisation),8),
 projects:append(d.projects,s.projects.filter(x=>x.title.trim()).map(x=>({...x,id:crypto.randomUUID(),slug:"project-"+crypto.randomUUID().slice(0,8),role:"",dates:"",problem:"",contribution:"",decisions:"",outcomes:"",lessons:"",images:[],featured:false})),(a,b)=>same(a.title,b.title),12),
 capabilities:[...d.capabilities,...groups].slice(0,8),certifications:append(d.certifications??[],s.certifications,same,12)};
}
