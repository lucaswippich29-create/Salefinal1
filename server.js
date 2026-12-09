const express=require('express'),webpush=require('web-push'),fs=require('fs'),path=require('path');
const vapid=process.env.VAPID_PUBLIC?{publicKey:process.env.VAPID_PUBLIC,privateKey:process.env.VAPID_PRIVATE}:JSON.parse(fs.readFileSync(path.join(__dirname,'vapid.json')));
webpush.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:demo@example.com',vapid.publicKey,vapid.privateKey);
const FILE=path.join(__dirname,'subs.json');
const subs=new Map(); // endpoint -> {sub,mode,total}
const timers=new Map();
const next={normal:()=>60000+Math.random()*60000,light:()=>30000,rage:()=>2000+Math.random()*3000,second:()=>1000};
const fmt=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const amount=()=>Math.round((5+Math.random()*60)*100)/100;
function save(){try{fs.writeFileSync(FILE,JSON.stringify([...subs.values()]))}catch(e){}}
function stop(ep){clearTimeout(timers.get(ep));timers.delete(ep);const s=subs.get(ep);if(s){s.mode=null;save()}}
function run(ep){
  const s=subs.get(ep);if(!s||!s.mode)return;
  timers.set(ep,setTimeout(async()=>{
    const cur=subs.get(ep);if(!cur||!cur.mode)return;
    const a=amount();
    try{await webpush.sendNotification(cur.sub,JSON.stringify({title:'Sale',body:'Du hast einen Verkauf! +'+fmt(a),amount:a}),{TTL:60,urgency:'high'});}
    catch(e){if(e.statusCode===404||e.statusCode===410){subs.delete(ep);timers.delete(ep);save();return;}}
    run(ep);
  },next[s.mode]()));
}
try{for(const s of JSON.parse(fs.readFileSync(FILE)))if(s.sub){subs.set(s.sub.endpoint,s);if(s.mode)run(s.sub.endpoint)}}catch(e){}
const app=express();app.use(express.json());
app.get('/health',(q,r)=>r.send('ok'));
app.get('/vapid',(q,r)=>r.json({key:vapid.publicKey}));
app.post('/start',(q,r)=>{
  const {sub,mode}=q.body||{};
  if(!sub||!sub.endpoint||!next[mode])return r.status(400).json({error:'bad'});
  stop(sub.endpoint);subs.set(sub.endpoint,{sub,mode});save();run(sub.endpoint);r.json({ok:true});
});
app.post('/stop',(q,r)=>{const ep=q.body&&q.body.endpoint;if(ep)stop(ep);r.json({ok:true})});
const WEB=['index.html','sw.js','manifest.json','icon-192.png','icon-512.png'];
const base=fs.existsSync(path.join(__dirname,'public','index.html'))?path.join(__dirname,'public'):__dirname;
app.get('/',(q,r)=>r.sendFile(path.join(base,'index.html')));
for(const f of WEB)app.get('/'+f,(q,r)=>r.sendFile(path.join(base,f)));
app.listen(process.env.PORT||3000,()=>console.log('läuft'));
