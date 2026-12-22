// สร้างจาก build_ext.py
export function runPanel(root, api) {
const { getCurrentMessageId, getLastMessageId, getChatMessages, getVariables, insertOrAssignVariables, setChatMessages, triggerSlash } = api;
var byId=function(i){return root.getElementById(i)};
var star=String.fromCharCode(42);
var d={};
byId('raw').textContent.split('\n').forEach(function(line){
  var m=line.split(star).join('').match(/^[\s-]{0,}([a-z_]+)\s{0,}[:：](.{0,})/i);
  if(m){d[m[1].toLowerCase()]=m[2].trim()}
});
function num(s,def){var m=String(s||'').match(/-?\d+/);return m?Number(m[0]):def}
function pair(s,max){var a=String(s||'').split('/');var v=num(a[0],0);return [v,num(a[1],max)]}
function pct(v,m){return m>0?Math.max(0,Math.min(100,v/(m/100))):0}
function has(s){return !!s&&s!=='-'&&s!=='ไม่มี'&&s!=='เว้นว่าง'}
function clean(s){return String(s||'').replace(/[|{}]/g,' ').trim()}
function bare(s){return clean(String(s||'').replace(/[(（].{0,}/,''))}
function el(tag,cls,text){var e=document.createElement(tag);if(cls){e.className=cls}if(text!==undefined){e.textContent=text}return e}
function button(cls,text,fn){var b=el('button',cls,text);b.onclick=fn;return b}
function bar(host,label,text,p,color){
  var b=el('div','bar'),h=el('div','bl'),t=el('div','tr'),f=el('i');
  h.append(el('span','',label),el('span','',text));
  f.style.width=p+'%';f.style.background=color;
  t.append(f);b.append(h,t);host.append(b);
}
function grid(host,items){
  var g=el('div','grid');
  items.forEach(function(x){var b=el('div','box');b.append(el('span','',x[0]),el('b','',x[1]));g.append(b)});
  host.append(g);
}
function parseSkills(s){
  return String(s||'').split(/[,，、]/).map(function(x){
    var tag=/Lv[.]?\s{0,}(\d+)/i,m=x.match(tag),a=x.replace(tag,'').split(/[:：]/);
    return [bare(a[0]),Math.max(1,Math.min(10,num(m?m[1]:a[1],1)))];
  }).filter(function(x){return has(x[0])});
}
function toast(t){var ts=byId('ts');ts.classList.add('on');ts.textContent=t}
function say(t){
  if(typeof triggerSlash==='function'){triggerSlash('/setinput '+clean(t));toast('ใส่ในช่องพิมพ์แล้ว แก้ได้ก่อนกดส่ง')}
  else{toast('ใน SillyTavern จะใส่ข้อความนี้ในช่องพิมพ์: '+t)}
}

var STAGE=[[1,'ดาบสนิม','ใบดาบขึ้นสนิม แต่จิตยังคม'],[10,'ดาบเหล็กตื่นรู้','สนิมหลุด พลังจิตแรงขึ้น'],[25,'ดาบรูนวิญญาณ','อักขระบนใบดาบเรืองแสง'],[50,'ดาบดาราอรุณ','ร่างสูงสุดที่ยังไม่มีใครเคยเห็น']];
var ODDS=[0,10,20,30,40,50,60,70,80,90,99];
var HUNTING=['ช่วงชิง'];
var SKILL={
  'ช่วงชิง':['ล่าสกิล','ล้มมอนแล้วชิงสกิลของมันได้ ทอยแยกทีละสกิล ได้เลเวลเท่าของมัน'],
  'กระแสจิต':['ติดตัว','คุยกับผู้ถือในใจ คนอื่นไม่ได้ยิน','0 MP'],
  'พลังจิต':['ใช้งาน','ขยับและลอยตัวดาบได้เอง','5 MP'],
  'แบ่งปันสกิล':['ติดตัว','ให้ผู้ถือใช้สกิลของดาบได้','0 MP'],
  'ประเมิน':['ใช้งาน','ดูข้อมูลและจุดอ่อนของเป้าหมาย','3 MP'],
  'ฟื้นฟู':['ใช้งาน','รักษาบาดแผลให้ผู้ถือ','10 MP'],
  'เสริมร่างกาย':['ใช้งาน','เพิ่มแรงและความเร็วให้ผู้ถือชั่วครู่','6 MP'],
  'ซุ่มเงียบ':['ใช้งาน','ลบเสียงและกลิ่นอาย','4 MP'],
  'ขว้างแม่น':['ติดตัว','พุ่งดาบเข้าเป้าได้แม่นขึ้น','0 MP'],
  'คลื่นเสียง':['ใช้งาน','จับตำแหน่งด้วยเสียงสะท้อน','5 MP'],
  'มองในมืด':['ติดตัว','เห็นชัดในที่มืด','0 MP'],
  'ต้านกรด':['ติดตัว','กันการกัดกร่อน','0 MP'],
  'คืนรูป':['ใช้งาน','ซ่อมรอยบิ่นของดาบ','6 MP'],
  'สัมผัสไว':['ติดตัว','รู้ตัวเมื่อถูกซุ่ม','0 MP'],
  'พุ่งทะยาน':['ใช้งาน','พุ่งเข้าประชิดในพริบตา','5 MP'],
  'ใยเหนียว':['ใช้งาน','ตรึงเป้าหมาย','5 MP'],
  'พิษอ่อน':['ใช้งาน','เคลือบคมดาบด้วยพิษ','5 MP'],
  'ต้านพิษ':['ติดตัว','กันพิษให้ผู้ถือ','0 MP'],
  'วิชาดาบ':['ติดตัว','ผู้ถือใช้ดาบคล่องขึ้น','0 MP'],
  'เสริมไฟ':['ใช้งาน','คมดาบลุกเป็นไฟ','8 MP'],
  'ต้านไฟ':['ติดตัว','ทนความร้อน','0 MP'],
  'ใบมีดลม':['ใช้งาน','ฟันคลื่นลมโจมตีระยะไกล','8 MP'],
  'ตาเหยี่ยว':['ติดตัว','มองเห็นได้ไกล','0 MP'],
  'ประกายสายฟ้า':['ใช้งาน','ปล่อยไฟฟ้าให้ศัตรูชา','8 MP'],
  'ต้านสายฟ้า':['ติดตัว','ทนกระแสไฟฟ้า','0 MP'],
  'คมน้ำแข็ง':['ใช้งาน','แผลเกาะน้ำแข็ง ศัตรูช้าลง','8 MP'],
  'ต้านหนาว':['ติดตัว','ทนความเย็น','0 MP'],
  'พละกำลัง':['ติดตัว','เพิ่มแรงฟัน','0 MP'],
  'หนังหนา':['ติดตัว','ลดความเสียหายให้ผู้ถือ','0 MP']
};
var MON=[['ก็อบลิน','F','ซุ่มเงียบ','ขว้างแม่น'],['ค้างคาว','F','คลื่นเสียง','มองในมืด'],['สไลม์','F','ต้านกรด','คืนรูป'],['หมาป่า','E','สัมผัสไว','พุ่งทะยาน'],['แมงมุม','E','ใยเหนียว','พิษอ่อน'],['โครงกระดูก','E','ต้านพิษ','วิชาดาบ'],['ซาลาแมนเดอร์','D','เสริมไฟ','ต้านไฟ'],['เหยี่ยวพายุ','D','ใบมีดลม','ตาเหยี่ยว'],['กิ้งก่าสายฟ้า','D','ประกายสายฟ้า','ต้านสายฟ้า'],['หมาป่าหิมะ','D','คมน้ำแข็ง','ต้านหนาว'],['หมีสองหัว','D','พละกำลัง','หนังหนา']];
// ค่าจากการ์ดทับค่าในตัว แก้มอนหรือสกิลได้โดยไม่ต้องแก้ตัวเสริม
if(api.cfg.monsters){MON=api.cfg.monsters}
if(api.cfg.skills){Object.assign(SKILL,api.cfg.skills)}
if(api.cfg.stages){STAGE=api.cfg.stages}
if(api.cfg.odds){ODDS=api.cfg.odds}

var lv=num(d.lv,1);
var baseSkills=parseSkills(d.skills);
HUNTING.forEach(function(n){if(!baseSkills.some(function(x){return x[0]===n})){baseSkills.unshift([n,1])}});
var prey=null;
if(has(d.prey)){
  var parts=d.prey.split(/[|｜]/);
  var theirs=parseSkills(parts[1]).filter(function(x){return HUNTING.indexOf(x[0])<0});
  if(bare(parts[0])&&theirs.length){prey={name:bare(parts[0]),skills:theirs}}
}

var canStore=typeof getCurrentMessageId==='function'&&typeof getVariables==='function';
var me=canStore?getCurrentMessageId():0;
var state={log:[],done:null,lines:[]};
if(canStore){
  try{var saved=getVariables({type:'message',message_id:me}).sword_hunt;if(saved){state.log=saved.log||[];state.done=saved.done||null;state.lines=saved.lines||[]}}catch(e){}
}
var earlier=[];
if(canStore&&me>0&&typeof getChatMessages==='function'){
  try{getChatMessages('0-'+(me-1)).forEach(function(m){var h=m.data&&m.data.sword_hunt;if(h&&h.log){earlier=earlier.concat(h.log)}})}catch(e){}
}
function save(){if(canStore){try{insertOrAssignVariables({sword_hunt:state},{type:'message',message_id:me})}catch(e){}}}
function live(){
  if(typeof getLastMessageId!=='function'||typeof getChatMessages!=='function'){return true}
  var last=getLastMessageId();
  if(last<=me){return true}
  return getChatMessages((me+1)+'-'+last).every(function(m){return m.role==='system'});
}
var queue=Promise.resolve();
function post(){
  if(typeof triggerSlash!=='function'){return}
  var text=clean('【ผู้ประกาศ】 '+state.lines.join(' / ')+tail(view()));
  queue=queue.then(function(){
    var last=typeof getLastMessageId==='function'?getLastMessageId():me;
    var m=last>me&&typeof setChatMessages==='function'?getChatMessages(last)[0]:null;
    if(m&&m.message.indexOf('【ผู้ประกาศ】')===0){return setChatMessages([{message_id:last,message:text}])}
    return triggerSlash('/sys '+text);
  }).catch(function(){toast('ส่งประกาศลงแชตไม่ได้')});
}
function view(){
  var list=baseSkills.map(function(x){return {name:x[0],lv:x[1],fresh:false}});
  var sp=num(d.sp,0),last=null;
  function find(n){return list.find(function(x){return x.name===n})}
  function apply(ev,mine){
    var s=find(ev.name);
    if(!s){s={name:ev.name,lv:0,fresh:false};list.push(s)}
    if(ev.lv>s.lv){s.lv=ev.lv}
    if(ev.up){last=ev}else if(mine){s.fresh=true}
  }
  earlier.forEach(function(ev){apply(ev,false)});
  state.log.forEach(function(ev){apply(ev,true)});
  if(last){sp=last.left+Math.max(0,lv-last.at)}
  return {list:list,sp:Math.max(0,sp),lvOf:function(n){var s=find(n);return s?s.lv:0}};
}
function tail(v){return ' — สกิลทั้งหมดตอนนี้: '+v.list.map(function(x){return x.name+':'+x.lv}).join(', ')+' · แต้มสกิลเหลือ '+v.sp}
function odds(v,n){return ODDS[Math.min(10,v.lvOf(n))]}
function rollDie(){return Math.min(100,Math.floor(Math.random()/0.01)+1)}

var busy=false,opened='',dex=false;
function hunt(mode){
  if(busy||state.done){return}
  if(!live()){toast('ช้าไป ซากของเป้าหมายสลายไปแล้ว');return}
  busy=true;
  var v=view(),chance=odds(v,mode),rows=[],got=[],missed=[];
  var targets=prey.skills;
  targets.forEach(function(t){
    var die=rollDie(),ok=die<=chance,own=v.lvOf(t[0]);
    var next=own?Math.min(10,own+1):1;
    next=Math.max(next,t[1]);
    rows.push([t[0]+' · ทอยได้ '+die+' (ต้อง '+chance+' ลงมา) '+(ok?'✓ ได้ Lv.'+next:'✗ พลาด'),ok]);
    if(ok){got.push(t[0]+' Lv.'+next+' (ทอย '+die+')');state.log.push({name:t[0],lv:next})}
    else{missed.push(t[0]+' (ทอย '+die+')')}
  });
  state.done={mode:mode,rows:rows};
  var text=mode+'จาก'+prey.name+' โอกาส '+chance+'% : '+(got.length?'สำเร็จ ได้ '+got.join(', '):'ล้มเหลว ไม่ได้สกิลใหม่')+(missed.length?', พลาด '+missed.join(', '):'');
  state.lines.push(text);
  save();
  var host=byId('hunt'),spin=el('div','spin','…');
  host.innerHTML='';host.append(el('div','ht','กำลัง'+mode+'...'),spin);
  var tick=setInterval(function(){spin.textContent=rollDie()},70);
  setTimeout(function(){clearInterval(tick);busy=false;post();render()},900);
}
function upgrade(name){
  if(busy){return}
  if(!live()){toast('อัปเกรดได้ที่สถานะล่าสุดเท่านั้น');return}
  var v=view();
  if(v.sp<1||v.lvOf(name)>=10){return}
  var next=v.lvOf(name)+1;
  state.log.push({name:name,lv:next,up:true,left:v.sp-1,at:lv});
  state.lines.push('ใช้ 1 แต้มสกิล อัปเกรด '+name+' เป็น Lv.'+next+(HUNTING.indexOf(name)>=0?' (โอกาส '+odds(view(),name)+'%)':''));
  save();
  post();
  toast('อัปเกรด '+name+' เป็น Lv.'+next+' แล้ว');
  render();
}

function renderHunt(v){
  var host=byId('hunt');host.innerHTML='';
  if(!prey){return}
  host.classList.add('on');
  host.append(el('div','ht','🎯 ล้มได้: '+prey.name));
  if(state.done){
    host.append(el('div','hn',state.done.mode+'ไปแล้ว'));
    state.done.rows.forEach(function(r){host.append(el('div','rr '+(r[1]?'ok':'no'),r[0]))});
    host.append(el('div','hn','บอทรู้ผลแล้ว พิมพ์ตาต่อไปได้เลย'));
    return;
  }
  var chips=el('div','chips');
  prey.skills.forEach(function(s){chips.append(el('span','chip',s[0]+' Lv.'+s[1]))});
  var go=el('div','two one');
  go.append(button('','⚔️ ช่วงชิงสกิล · โอกาส '+odds(v,'ช่วงชิง')+'%',function(){hunt('ช่วงชิง')}));
  host.append(chips,go,el('div','hn','ทอยแยกทีละสกิล · ได้เลเวลเท่ามอน · กดได้ครั้งเดียวต่อตัว'));
}
function skillRow(v,x){
  var info=SKILL[x.name]||['สกิลใหม่','สกิลที่เพิ่งค้นพบ ดูรายละเอียดจากเนื้อเรื่อง','? MP'];
  var hunting=HUNTING.indexOf(x.name)>=0;
  var s=el('div','sk'+(opened===x.name?' open':'')),top=el('div','top'),left=el('span','',x.name),more=el('div','more');
  left.append(el('span','pips','●'.repeat(Math.min(10,x.lv))));
  if(x.fresh){left.append(el('span','fresh','ใหม่!'))}
  top.append(left,el('em','',hunting?'โอกาส '+odds(v,x.name)+'%':info[2]));
  more.append(el('div','',info[0]+' · Lv.'+x.lv+' · '+info[1]));
  if(info[0]==='ใช้งาน'){more.append(button('act','ใช้สกิล',function(){say('(อาจารย์ใช้สกิล '+x.name+')')}))}
  if(v.sp>0&&x.lv<10){more.append(button('act','อัปเกรด 1 แต้ม',function(){upgrade(x.name)}))}
  top.onclick=function(){opened=opened===x.name?'':x.name;render()};
  s.append(top,more);return s;
}
function renderSkills(v){
  var host=byId('p2');host.innerHTML='';
  host.append(el('div','h','แตะสกิลเพื่อดูรายละเอียดหรืออัปเกรด · แต้มเหลือ '+v.sp));
  v.list.forEach(function(x){host.append(skillRow(v,x))});
  var own=v.list.map(function(x){return x.name}),total=0,got=0;
  MON.forEach(function(m){[m[2],m[3]].forEach(function(n){total+=1;if(own.indexOf(n)>=0){got+=1}})});
  host.append(button('dexbtn','📖 สมุดสกิลมอนสเตอร์ '+got+' / '+total+(dex?' ▴':' ▾'),function(){dex=!dex;render()}));
  if(!dex){return}
  MON.forEach(function(m){
    var row=el('div','mon');row.append(el('b','',m[0]+' ('+m[1]+')'));
    [m[2],m[3]].forEach(function(n){var on=own.indexOf(n)>=0;row.append(el('span','core'+(on?' got':''),on?n:'???'))});
    host.append(row);
  });
}
function render(){
  var v=view();
  byId('sub').textContent='โหมด'+(d.mode||'ปกติ')+' · ช่วงชิง '+odds(v,'ช่วงชิง')+'%';
  var p0=byId('p0');p0.innerHTML='';
  var exp=pair(d.exp,lv+'00'),rust=num(d.rust,0);
  bar(p0,'EXP',exp[0]+' / '+exp[1],pct(exp[0],exp[1]),'#f1d58a');
  bar(p0,'สนิมที่เหลือ',rust+'%',pct(rust,100),'#b06a3c');
  grid(p0,[['โอกาสช่วงชิง',odds(v,'ช่วงชิง')+'%'],['แต้มสกิล',v.sp],['แก่นที่ดูดแล้ว',num(d.cores,0)],['โหมด',d.mode||'ปกติ']]);
  renderSkills(v);
  if(!busy){renderHunt(v)}
}

var stage=lv>=50?3:lv>=25?2:lv>=10?1:0;
var mp=pair(d.mp,50),hp=pair(d.hp,40),bond=num(d.bond,0);
byId('s'+stage).classList.add('on');
byId('nm').textContent=STAGE[stage][1];
byId('loc').textContent='📍 '+(d.loc||'-')+' · '+(d.time||'-');
byId('lv').textContent=lv;
if(has(d.notice)){byId('nt').textContent='【ระบบ】 '+d.notice;byId('nt').classList.add('on')}
if(has(d.dice)){byId('dc').textContent='🎲 เต๋าชะตา: '+d.dice;byId('dc').classList.add('on')}
bar(byId('quick'),'HP ฟราน',hp[0]+' / '+hp[1],pct(hp[0],hp[1]),'#e0656f');
bar(byId('quick'),'MP ดาบ',mp[0]+' / '+mp[1],pct(mp[0],mp[1]),'#5fb4ff');
var p1=byId('p1');
var bl=bond>=90?'ใจเดียวกัน':bond>=70?'ครอบครัว':bond>=40?'คู่หู':bond>=20?'เริ่มเชื่อใจ':'ยังระแวง';
bar(p1,'HP',hp[0]+' / '+hp[1],pct(hp[0],hp[1]),'#e0656f');
bar(p1,'ความผูกพัน · '+bl,bond+' / 100',pct(bond,100),'#ff9ec4');
grid(p1,[['เลเวลฟราน',num(d.fran_lv,1)],['อารมณ์ตอนนี้',d.mood||'-']]);
var p3=byId('p3');
STAGE.forEach(function(s,i){
  var done=lv>=s[0],hide=i===3&&!done;
  var e=el('div','stage'+(done?' done':''));
  e.append(el('b','','Lv '+s[0]+' · '+(hide?'???':s[1])),el('small','',hide?'ยังไม่มีใครรู้':s[2]));
  p3.append(e);
});
var next=STAGE.find(function(s){return lv<s[0]});
if(next){bar(p3,'ถึงร่างถัดไป','Lv '+lv+' / '+next[0],pct(lv,next[0]),'#b48cff')}
if(has(d.quest)){byId('quest').textContent=d.quest;byId('qs').classList.add('on')}
String(d.choices||'').split(/[|｜]/).map(function(x){return x.trim()}).filter(has).forEach(function(c){
  byId('ch').append(button('','▸ '+c,function(){say(c)}));
});
byId('tg').onclick=function(){
  var on=byId('full').classList.toggle('on');
  byId('tg').textContent=on?'▴ ย่อสถานะ':'▾ เปิดสถานะเต็ม';
};
var tabs=root.querySelectorAll('nav button');
tabs.forEach(function(t){t.onclick=function(){
  root.querySelectorAll('nav button,section').forEach(function(x){x.classList.remove('on')});
  t.classList.add('on');byId(t.dataset.p).classList.add('on');
}});
render();
}
