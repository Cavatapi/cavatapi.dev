const C={ink:'#302835',orange:'#da8950',light:'#f6b86c',rust:'#a7593d',grass:'#55533c',sage:'#7d8252',soil:'#73604c',bone:'#e3d5b4',purple:'#9784af'};
export function zombie(c,x,y,frame=0){
 c.save();c.translate(Math.round(x),Math.round(y));
 const step=[0,2,0,-2][frame%4],r=(x,y,w,h,color)=>rect(c,x,y,w,h,color);
 shadow(c,0,5,22);
 r(-7,-5,6,10+step,'#565060');r(3,-5,6,10-step,'#6b6270');
 r(-9,3+step,8,4,'#302835');r(3,3-step,9,4,'#302835');
 r(-10,-20,22,18,'#735776');r(-7,-19,7,17,'#96758e');r(1,-17,3,13,'#c8b58d');
 r(-10,-5,6,5,'#735776');r(6,-6,6,4,'#735776');
 r(-15,-18,9,6,'#96758e');r(-19,-16,8,5,'#90a76e');r(9,-17,9,6,'#735776');r(15,-15,7,5,'#90a76e');
 r(-8,-34,19,16,'#718659');r(-7,-33,15,13,'#a2b880');r(8,-30,5,8,'#849b67');
 r(-9,-35,16,4,'#494c40');r(-9,-32,4,6,'#494c40');r(4,-35,5,6,'#494c40');
 r(-5,-29,5,4,'#302835');r(4,-28,5,4,'#302835');r(-4,-28,2,2,'#e0ce90');r(5,-27,2,2,'#e0ce90');
 r(-3,-22,10,3,'#4c5040');r(0,-22,2,2,'#e3d5b4');r(5,-22,2,2,'#e3d5b4');
 c.restore();
}
export function witch(c,x,y,t=0){
 c.save();c.translate(Math.round(x),Math.round(y+Math.sin(t*Math.PI/2)*2));
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 r(-27,1,52,3,'#765444');r(-29,-2,11,9,'#b68d59');r(-33,-1,7,2,'#d8b276');r(-35,3,9,2,'#d8b276');r(-31,7,10,2,'#8d6b48');
 r(-7,-16,17,20,'#33283f');r(-11,-3,27,8,'#70548b');r(-6,-15,16,14,'#8768a4');r(-5,-10,4,13,'#b59ac9');r(5,-11,5,13,'#563e70');
 r(-7,-27,16,13,'#9cac77');r(7,-22,7,4,'#c1ca92');r(-9,-26,4,18,'#ded2b6');r(6,-26,4,12,'#ded2b6');r(3,-23,3,3,'#302835');r(4,-22,1,1,'#e3e2a3');
 r(-16,-29,35,4,'#33283f');r(-10,-32,23,4,'#8768a4');r(-7,-40,16,9,'#563e70');r(-4,-46,9,7,'#70548b');r(1,-49,8,4,'#8768a4');r(6,-46,9,3,'#70548b');
 r(-7,-33,19,3,'#d0a05e');r(0,-34,5,5,'#f1ce84');r(1,-33,3,3,'#956da8');r(9,-12,10,3,'#9cac77');r(16,-13,4,5,'#c1ca92');
 c.restore();
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function line(c,x,y,w,color){rect(c,x,y,w,1,color);}
function shadow(c,x,y,w=20){c.fillStyle='#211c283f';c.beginPath();c.ellipse(x,y,w/2,4,0,0,Math.PI*2);c.fill();}
function glow(c,x,y,r,color='#e6a951'){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color+'3b');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
export function pumpkin(c,x,y,s=1,face=true){c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s);shadow(c,0,2,20);rect(c,-8,-12,16,12,C.rust);rect(c,-10,-10,20,8,C.orange);rect(c,-7,-13,14,13,C.orange);rect(c,-4,-13,3,13,'#eca45d');rect(c,2,-12,3,12,'#eea259');rect(c,-1,-17,3,5,'#8c985c');rect(c,1,-18,4,2,'#9daa69');if(face){rect(c,-6,-8,3,3,C.ink);rect(c,3,-8,3,3,C.ink);rect(c,-2,-4,4,2,C.ink);rect(c,-8,-4,2,1,'#efbb85');rect(c,7,-4,2,1,'#efbb85');}c.restore();}
export function scarecrow(c,x,y,s=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s);shadow(c,0,3,22);rect(c,-6,-8,12,10,'#a7644c');rect(c,-10,-9,20,3,'#ae7963');rect(c,-6,-7,3,8,'#747454');rect(c,3,-7,3,8,'#747454');rect(c,-5,0,3,4,'#5d4650');rect(c,3,0,3,4,'#5d4650');rect(c,-6,-19,12,11,'#ddbd87');rect(c,-4,-15,2,2,C.ink);rect(c,3,-15,2,2,C.ink);rect(c,-1,-11,3,1,C.ink);rect(c,-12,-21,24,3,'#b38959');rect(c,-7,-27,14,6,'#c29c64');rect(c,-5,-30,10,4,'#cfab73');rect(c,-7,-23,14,2,'#7c5360');rect(c,-10,-17,4,5,'#a99766');rect(c,6,-17,4,5,'#a99766');rect(c,-12,-10,3,7,'#d0b97c');rect(c,10,-10,3,7,'#d0b97c');c.restore();}
export function tower(c,x,y,type,level=1,facing=Math.PI){if(type==='aggroshroom'){c.save();c.translate(x,y);shadow(c,0,4,30);rect(c,-4,-17,8,22,'#eacbb9');rect(c,-17,-27,34,13,'#a04468');rect(c,-12,-33,24,8,'#d96b96');rect(c,-8,-28,5,4,'#ffe1aa');rect(c,7,-25,5,4,'#ffe1aa');rect(c,-7,-16,4,3,'#472840');rect(c,4,-16,4,3,'#472840');rect(c,-1,-10,3,3,'#472840');c.restore();return;}if(type==='hammervine'||type==='ectofungus'){c.save();c.translate(x,y);shadow(c,0,3,30);if(type==='hammervine'){rect(c,-3,-22,6,26,'#6f926b');rect(c,-15,-28,30,12,'#aea5b8');rect(c,-13,-26,10,8,'#dfc28a');}else{glow(c,0,-16,30,'#a8eee0');rect(c,-3,-14,6,18,'#a8cbbb');rect(c,-16,-24,32,12,'#91d6c9');rect(c,-10,-28,20,6,'#c9f5e4');rect(c,-8,-21,4,4,'#332b3b');rect(c,5,-21,4,4,'#332b3b');}c.restore();return;}if(['corn','candlepod','vine','mushroom','grave'].includes(type)){gardenPlant(c,x,y,type);return;}c.save();c.translate(x,y);shadow(c,0,3,30);if(type==='cannon'){rect(c,-11,-5,23,9,'#63544e');rect(c,-10,1,5,5,C.ink);rect(c,6,1,5,5,C.ink);pumpkin(c,1,-3,1.3,false);c.save();c.translate(0,-10);c.rotate(facing);rect(c,3,-4,14,8,'#453845');rect(c,14,-5,5,10,'#8c7563');rect(c,17,-3,2,6,'#292530');c.restore();rect(c,6,-17,3,4,'#ffc97a');}else if(type==='lantern'){rect(c,-2,-21,4,24,'#6e8153');rect(c,-10,-10,9,4,'#85975c');rect(c,2,-14,8,4,'#a1ac6b');glow(c,0,-22,24);rect(c,-8,-31,16,17,'#6a5255');rect(c,-6,-29,12,12,'#e4a361');rect(c,-4,-28,8,10,'#ffda88');rect(c,-9,-33,18,3,'#a57861');rect(c,-5,-36,10,3,'#97735c');rect(c,-9,-15,18,3,'#a37860');rect(c,-1,-31,2,16,'#a57b55');}else if(type==='fence'){for(let i=-14;i<=14;i+=14){rect(c,i-2,-22,5,28,'#9b805a');rect(c,i-1,-25,3,3,'#bd9d66');}rect(c,-17,-18,35,4,'#bc966a');rect(c,-17,-6,35,4,'#af8961');rect(c,-13,-15,5,15,'#657c54');rect(c,-8,-12,11,4,'#809562');rect(c,2,-18,4,17,'#789159');rect(c,6,-16,10,4,'#637b51');rect(c,-11,-11,2,2,'#e6a482');rect(c,9,-15,2,2,'#e6a482');}else{rect(c,-2,-23,4,26,'#83956d');rect(c,-10,-9,9,4,'#96a47b');rect(c,2,-15,8,4,'#6f926b');glow(c,0,-25,20,'#b6a8e4');for(const [a,b]of[[-8,-25],[5,-25],[-3,-33],[-3,-19]])rect(c,a,b,7,7,'#b8a2cc');rect(c,-4,-27,9,9,'#ecd1d2');rect(c,-2,-25,5,5,'#f6dea0');}if(level>1){rect(c,8,0,12,8,'#332b3b');c.fillStyle='#efc78d';c.font='6px monospace';c.fillText(''+level,11,6);}c.restore();}
function skeleton(c,x,y,t,boss=false,armored=false){c.save();c.translate(Math.round(x),Math.round(y));c.scale(boss?1.9:1,boss?1.9:1);shadow(c,0,5,17);const step=Math.sin(t*7+x)*2;rect(c,-4,-3,3,8+step,'#ad9b88');rect(c,3,-3,3,8-step,'#ad9b88');rect(c,-6,4+step,5,3,'#55434b');rect(c,3,4-step,5,3,'#55434b');rect(c,-5,-12,12,10,armored?'#8e9093':C.bone);rect(c,-1,-11,2,10,'#a38d7e');for(let j=0;j<3;j++)rect(c,-3,-10+j*3,8,1,'#9f8c7b');rect(c,-9,-11,3,10,C.bone);rect(c,9,-10,3,8,C.bone);rect(c,-6,-23,15,11,C.bone);rect(c,-8,-20,19,5,C.bone);rect(c,-3,-20,4,4,C.ink);rect(c,5,-20,4,4,C.ink);rect(c,1,-15,2,2,C.ink);rect(c,-3,-12,10,2,C.bone);if(boss){rect(c,-7,-28,17,5,'#dfad5b');rect(c,-7,-33,3,6,'#f4c970');rect(c,0,-35,3,8,'#f4c970');rect(c,7,-33,3,6,'#f4c970');rect(c,0,-27,3,3,'#b77990');}if(armored){rect(c,-8,-25,18,4,'#8d9295');rect(c,-4,-28,11,4,'#a2a4a1');}c.restore();}
export function tree(c,x,y,s=1,color=0){const shades=color?['#766650','#a47d51','#c39a5f']:['#885540','#ad693f','#ce8a49'];c.save();c.translate(x,y);c.scale(s,s);shadow(c,0,9,43);rect(c,-4,-18,8,29,'#675046');rect(c,-8,-22,4,9,'#6d5147');rect(c,4,-29,5,17,'#6d5147');rect(c,-25,-49,49,28,shades[0]);rect(c,-30,-41,57,14,shades[0]);rect(c,-20,-59,39,38,shades[1]);rect(c,-26,-49,46,21,shades[1]);rect(c,-14,-66,24,13,shades[1]);rect(c,-17,-55,29,15,shades[2]);rect(c,-22,-44,13,8,shades[2]);rect(c,5,-55,13,8,shades[2]);rect(c,-9,-64,14,9,shades[2]);rect(c,14,-40,8,6,shades[0]);rect(c,-12,-29,6,3,shades[0]);c.restore();}
function house(c,sleeping=true){shadow(c,432,222,90);rect(c,397,114,73,91,'#b39674');rect(c,403,118,60,83,'#c6ab82');for(let y=125;y<199;y+=9)line(c,403,y,60,'#b69a78');rect(c,393,199,81,9,'#716154');rect(c,407,203,55,5,'#9d8769');rect(c,414,208,40,4,'#a99572');rect(c,440,61,12,30,'#71535a');rect(c,437,60,18,4,'#a57866');rect(c,388,105,89,12,'#6a4352');for(let i=0;i<8;i++){rect(c,388+i*5,100-i*5,89-i*10,7,i%2?'#976354':'#a36d54');}rect(c,395,112,75,3,'#c28b64');rect(c,426,168,19,34,'#73564e');rect(c,429,171,12,27,'#957155');rect(c,439,185,2,2,'#e3c28c');rect(c,409,136,18,21,'#6e5555');rect(c,444,136,18,21,'#6e5555');for(let x of [411,446]){glow(c,x+7,145,28);rect(c,x,138,14,16,'#e8b86b');rect(c,x+3,139,8,13,'#f8d28c');rect(c,x+6,138,2,16,'#8a6751');rect(c,x,145,14,2,'#8a6751');}rect(c,425,99,19,14,'#59404c');rect(c,430,103,9,9,'#e2ae6d');rect(c,432,101,5,3,'#e2ae6d');rect(c,400,119,4,78,'#8f705d');rect(c,462,119,4,78,'#8f705d');rect(c,386,171,10,21,'#806b52');rect(c,386,174,10,2,'#534b43');rect(c,386,185,10,2,'#534b43');pumpkin(c,469,202,.75,false);pumpkin(c,393,205,.6,true);if(!sleeping)return;c.fillStyle='#f6dca4';c.font='10px Georgia';c.fillText('z',452,126);c.font='8px Georgia';c.fillText('z',460,118);c.font='6px Georgia';c.fillText('z',466,111);}
function seed(c,x,y,t){
 const cy=y+Math.sin(t*3+x)*1.5,halo=c.createRadialGradient(x,cy,0,x,cy,14);
 halo.addColorStop(0,'#c15cffa6');halo.addColorStop(.45,'#a338ff66');halo.addColorStop(1,'#9d40ff00');c.fillStyle=halo;c.fillRect(x-14,cy-14,28,28);
 rect(c,x-3,cy-5,6,10,'#722ab8');rect(c,x-2,cy-4,4,8,'#c269ff');rect(c,x-4,cy-2,8,4,'#d898ff');rect(c,x-1,cy-3,2,5,'#f5d9ff');
}
function tag(c,text,x,y,color='#d7bd91'){c.font='5px monospace';const w=c.measureText(text).width+10;rect(c,x-w/2,y-7,w,12,'#292632cb');c.fillStyle=color;c.textAlign='center';c.fillText(text,x,y+1);c.textAlign='left';}
const ringPlots=()=>Array.from({length:12},(_,id)=>{const facing=id<8?id*Math.PI/4:Math.PI/4+(id-8)*Math.PI/2,r=id<8?300:170;return {id,x:900+r*Math.cos(facing),y:700+r*Math.sin(facing),facing,tower:null};});
const preview={phase:'preview',plots:ringPlots(),players:[{id:'preview1',x:1000,y:700,skin:'pumpkin',name:'You',hp:100,connected:true},{id:'preview2',x:817,y:744,skin:'scarecrow',name:'A friend',hp:100,connected:true}],enemies:[0,.85,2.7,4.4].map(a=>({x:900+470*Math.cos(a),y:700+470*Math.sin(a),hp:100,maxHp:100})),drops:[{x:1130,y:700},{x:900,y:930},{x:670,y:700}],effects:[],projectiles:[]};
preview.plots.forEach((p,i)=>{const kinds=['cannon','lantern','cannon','fence','cannon',null,'cannon','fence','flower',null,'flower','lantern'];if(kinds[i])p.tower={type:kinds[i],level:i===0?2:1};});
let landscape;
function makeLandscape(){
 const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=1100;const c=canvas.getContext('2d');rect(c,0,0,canvas.width,canvas.height,'#414735');
 let n=72391;const rnd=()=>{n=(n*16807)%2147483647;return n/2147483647;};
 for(let i=0;i<14000;i++){const x=rnd()*canvas.width,y=rnd()*canvas.height;rect(c,x,y,1+rnd()*3,1,['#58583f','#646043','#464a38','#6d6747'][Math.floor(rnd()*4)]);}
 c.fillStyle='#666044';c.beginPath();c.arc(450,350,175,0,Math.PI*2);c.fill();
 c.strokeStyle='#8b7650';c.lineWidth=10;c.beginPath();c.arc(450,350,175,0,Math.PI*2);c.stroke();
 c.strokeStyle='#7b694b';c.lineWidth=14;c.beginPath();c.arc(450,350,115,0,Math.PI*2);c.stroke();
 for(let i=0;i<2200;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*175;rect(c,450+Math.cos(a)*r,350+Math.sin(a)*r,2,1,['#ada07055','#444c3d55','#b59a6855'][i%3]);}
 for(let i=0;i<4;i++){const a=i*Math.PI/2,x=450+115*Math.cos(a),y=350+115*Math.sin(a);rect(c,x-12,y-9,24,18,'#564837');for(let k=-1;k<=1;k++){rect(c,x+k*6,y-6,2,12,'#86945a');rect(c,x+k*6-2,y-1,6,2,'#a0ab6b');}}
 for(let i=0;i<64;i++){const a=i*Math.PI*2/64,x=450+181*Math.cos(a),y=350+181*Math.sin(a);rect(c,x,y,3,2,'#afa084');rect(c,x+1,y-1,2,1,'#c4b18c');}
 // Tree sprites are drawn from the authoritative world obstacles.
 for(let i=0;i<14;i++){const a=i*Math.PI/7; pumpkin(c,450+210*Math.cos(a),350+210*Math.sin(a),.6,i%3===0);}
 c.save();c.translate(450,313);c.scale(.65,.65);c.translate(-432,-155);house(c);c.restore();
 return canvas;
}
export function renderFarm(canvas,state,myId,selected,t,camera){
 if(!landscape)landscape=makeLandscape();const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.setTransform(1,0,0,1,0,0);c.fillStyle='#323a2e';c.fillRect(0,0,canvas.width,canvas.height);
 const scale=canvas.width/camera.viewWidth;c.setTransform(scale*2,0,0,scale*2,canvas.width/2-camera.x*scale,canvas.height/2-camera.y*scale);c.drawImage(landscape,0,0);const s=state&&state.phase!=='lobby'?state:preview;for(const t of state?.trees||[])tree(c,t.x/2,t.y/2,t.scale,t.color);
const chosen=s.plots.find(p=>p.id===selected);if(chosen&&(!chosen.tower||chosen.tower.type==='cannon')){const x=chosen.x/2,y=chosen.y/2,a=chosen.facing;c.beginPath();c.moveTo(x,y);c.arc(x,y,115,a-Math.PI/2,a+Math.PI/2);c.closePath();c.fillStyle='#f5c97516';c.fill();c.strokeStyle='#eecb8788';c.lineWidth=.8;c.setLineDash([3,3]);c.stroke();c.setLineDash([]);}
for(const p of s.plots){const x=p.x/2,y=p.y/2;c.strokeStyle=p.id===selected?'#ffe2a0':'#a18b6165';c.lineWidth=p.id===selected?1.5:1;c.setLineDash(p.id===selected?[]:[3,3]);c.strokeRect(x-17,y-15,34,29);c.setLineDash([]);if(!p.tower){rect(c,x-3,y-1,7,1,'#be9c6666');rect(c,x,y-4,1,7,'#be9c6666');}else{tower(c,x,y,p.tower.type,p.tower.level,p.facing);if(p.tower.hp<p.tower.maxHp){rect(c,x-13,y+9,26,2,'#352b35');rect(c,x-13,y+9,26*p.tower.hp/p.tower.maxHp,2,'#aabc80');}if(p.tower.charged){c.fillStyle='#eac5ef';c.font='9px monospace';c.fillText('✦',x+10,y-20);}}}
for(const d of s.drops)seed(c,d.x/2,d.y/2,t);
const pellets=s===preview?[0,2,4,6].flatMap(id=>{const p=s.plots[id],d=8+(t*100%100);return Array.from({length:9},(_,i)=>{const angle=p.facing-Math.PI/2+i*Math.PI/8;return {x:p.x+Math.cos(angle)*d,y:p.y+Math.sin(angle)*d,angle};});}):s.projectiles||[];
for(const p of pellets){const x=p.x/2,y=p.y/2;c.strokeStyle=p.splash?'#ed9b69':'#e8cb81';c.lineWidth=p.splash?2:1;c.beginPath();c.moveTo(x-Math.cos(p.angle)*5,y-Math.sin(p.angle)*5);c.lineTo(x,y);c.stroke();rect(c,x-1.5,y-1.5,3,3,p.splash?'#ffc08a':'#ffe5a2');}

const actors=[...s.enemies.map(e=>({...e,enemy:true})),...s.players];actors.sort((a,b)=>a.y-b.y);for(const a of actors){const x=a.x/2,y=a.y/2;if(a.enemy){skeleton(c,x,y,t,a.boss,a.armored);if(a.hp<a.maxHp||a.boss){rect(c,x-12,y-32,24,2,'#302732');rect(c,x-12,y-32,24*a.hp/a.maxHp,2,'#d6a191');}continue;}if(!a.connected)continue;if(a.ghost>0){c.globalAlpha=.6;rect(c,x-7,y-17,14,14,'#d0bddb');rect(c,x-4,y-20,8,4,'#d0bddb');rect(c,x-4,y-14,2,3,C.ink);rect(c,x+3,y-14,2,3,C.ink);c.globalAlpha=1;}else{if(a.id===myId||a.id==='preview1'){c.strokeStyle='#f7d399';c.lineWidth=1;c.beginPath();c.ellipse(x,y+2,13,5,0,0,Math.PI*2);c.stroke();}const bob=Math.sin(t*3+a.x)*.6;if(a.skin==='scarecrow')scarecrow(c,x,y+bob,.8);else{rect(c,x-5,y,3,4,'#6f5546');rect(c,x+3,y,3,4,'#6f5546');pumpkin(c,x,y+bob,1);}}if(a.id===myId||s===preview)tag(c,a.id===myId?'YOU':a.name,x,y+14,a.id===myId?'#f3d39a':'#d9c7d6');}
for(const e of s.effects||[]){const alpha=Math.max(0,e.ttl/.8);c.globalAlpha=alpha;if(e.type==='shot'){const progress=Math.min(1,(.8-e.ttl)*6);const x=(e.x+(e.tx-e.x)*progress)/2,y=(e.y+(e.ty-e.y)*progress)/2;glow(c,x,y,9);rect(c,x-2,y-2,4,4,'#f4c879');c.font='bold 7px monospace';c.fillStyle='#ffe1a0';c.fillText(e.text,e.tx/2,e.ty/2-25-(.8-e.ttl)*12);}else{c.fillStyle=e.type==='seed'?'#d6e0a1':'#f5c797';c.font='bold 7px monospace';c.textAlign='center';c.fillText(e.text,e.x/2,e.y/2-22-(.8-e.ttl)*12);c.textAlign='left';if(e.type==='splash'){c.strokeStyle='#f6bf74';c.beginPath();c.arc(e.x/2,e.y/2,(.8-e.ttl)*50,0,Math.PI*2);c.stroke();}}c.globalAlpha=1;}
for(let i=0;i<45;i++){const x=(i*83+Math.sin(t*.2+i)*12)%890,y=25+(i*67)%650+Math.cos(t*.3+i)*7;c.globalAlpha=.25+.2*Math.sin(t*2+i);rect(c,x,y,1,1,'#ffdfa0');c.globalAlpha=1;}
 c.setTransform(1,0,0,1,0,0);const vignette=c.createRadialGradient(canvas.width/2,canvas.height/2,canvas.height*.2,canvas.width/2,canvas.height/2,canvas.width*.65);vignette.addColorStop(0,'#21192300');vignette.addColorStop(1,'#21192355');c.fillStyle=vignette;c.fillRect(0,0,canvas.width,canvas.height);if(state?.phase==='won'){c.fillStyle='#f2c78422';c.fillRect(0,0,canvas.width,canvas.height);}}
export function drawMascots(canvas){const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.scale(2,2);glow(c,64,39,48);rect(c,21,47,95,2,'#514251');pumpkin(c,47,44,1.6);scarecrow(c,88,43,1.35);rect(c,16,23,2,2,'#d6b584');rect(c,17,21,1,6,'#d6b584');rect(c,14,23,6,1,'#d6b584');rect(c,117,13,2,2,'#d6b584');rect(c,114,14,7,1,'#d6b584');rect(c,117,11,1,7,'#d6b584');}
export function drawTowerIcon(canvas,type){const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.setTransform(2,0,0,2,0,0);tower(c,29,43,type);}

/** Static title illustration using the same farmhouse and character art as the game. */
export function drawTitleScene(canvas,{gameOver=false}={}){
 const c=canvas.getContext('2d');c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false;
 const sky=c.createLinearGradient(0,0,0,320);sky.addColorStop(0,'#211f35');sky.addColorStop(.58,'#4b4051');sky.addColorStop(1,'#615444');c.fillStyle=sky;c.fillRect(0,0,480,320);
 for(let i=0;i<65;i++){const x=(i*137+23)%480,y=(i*43+11)%135;rect(c,x,y,i%7===0?2:1,1,i%3?'#c8b5be66':'#f4d6a8aa');}
 glow(c,367,53,47,'#ead9ab');c.fillStyle='#eed7a2';c.beginPath();c.arc(367,53,15,0,Math.PI*2);c.fill();c.fillStyle='#302c3f';c.beginPath();c.arc(374,48,14,0,Math.PI*2);c.fill();
 // Distant orchard and gently rolling farm ground.
 for(let i=0;i<14;i++){c.globalAlpha=.25;tree(c,15+i*36,178+(i%3)*8,.8+(i%4)*.12,i%2);}c.globalAlpha=1;
 c.fillStyle='#494c3c';c.beginPath();c.ellipse(252,308,355,145,0,0,Math.PI*2);c.fill();
 c.fillStyle='#626047';c.beginPath();c.ellipse(277,239,173,65,0,0,Math.PI*2);c.fill();
 c.fillStyle='#857357';c.beginPath();c.moveTo(286,193);c.bezierCurveTo(235,222,292,259,361,320);c.lineTo(419,320);c.bezierCurveTo(317,255,264,223,307,193);c.closePath();c.fill();
 for(let i=0;i<700;i++){const x=(i*139+17)%480,y=182+(i*47)%138;rect(c,x,y,1+i%3,1,['#8c855633','#b4a27033','#303e3433'][i%3]);}
 for(const [x,y,s,col] of [[26,220,1.8,0],[72,190,1.05,1],[441,203,1.55,1],[482,235,2.1,0]])tree(c,x,y,s,col);
 glow(c,292,213,95,'#f8ba65');
 c.save();c.translate(294,220);c.scale(1.08,1.08);c.translate(-432,-208);house(c,!gameOver);c.restore();
 // Warm window light reaches the two friends waiting just outside the door.
 c.fillStyle='#e0b76b18';c.beginPath();c.ellipse(261,241,82,24,-.08,0,Math.PI*2);c.fill();
 for(let i=0;i<3;i++){const x=123+i*25;tower(c,x,220,'fence');}
 pumpkin(c,112,230,1.15,false);pumpkin(c,366,237,.9,false);
 if(gameOver){
  victoriousKing(c,386,207,3.5);
  defeatedFriends(c);
 }else{
  rect(c,196,250,6,9,'#6f5546');rect(c,210,250,6,9,'#6f5546');pumpkin(c,206,253,2.05);
  scarecrow(c,255,253,1.75);
 }
 for(const [x,y] of [[153,244],[305,259],[344,224],[100,200],[285,171]]){glow(c,x,y,9,'#ffe0a0');rect(c,x,y,1,2,'#ffe3a4');}
 for(let i=0;i<26;i++){const x=i*21-12,y=303+(i*11)%20;rect(c,x,y,3,10,'#343c32');rect(c,x-4,y+3,12,2,'#424a38');}
 const edge=c.createRadialGradient(261,194,90,240,180,290);edge.addColorStop(0,'#17152200');edge.addColorStop(1,'#171522b0');c.fillStyle=edge;c.fillRect(0,0,480,320);
}

function crossedEyes(c,x,y,size=1){
 for(let i=0;i<3;i++){rect(c,x+i*size,y+i*size,size,size,C.ink);rect(c,x+(2-i)*size,y+i*size,size,size,C.ink);}
}
function defeatedFriends(c){
 c.save();c.translate(206,253);c.rotate(-.19);c.scale(2.05,2.05);
 rect(c,-5,0,3,4,'#6f5546');rect(c,3,0,3,4,'#6f5546');pumpkin(c,0,0,1,false);
 crossedEyes(c,-6,-8);crossedEyes(c,3,-8);rect(c,-2,-3,4,2,C.ink);c.restore();
 c.save();c.translate(249,253);c.rotate(.22);c.scale(1.75,1.75);scarecrow(c,0,0);
 rect(c,-6,-19,12,11,'#ddbd87');crossedEyes(c,-4,-15);crossedEyes(c,3,-15);rect(c,-1,-10,3,1,C.ink);c.restore();
}
function victoriousKing(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);shadow(c,0,5,25);
 // The same simple skull, ribs and crown as the in-game king, with raised arms.
 rect(c,-4,-3,3,8,'#ad9b88');rect(c,3,-3,3,8,'#ad9b88');
 rect(c,-6,4,5,3,'#55434b');rect(c,3,4,5,3,'#55434b');
 rect(c,-5,-12,12,10,C.bone);rect(c,-1,-11,2,10,'#a38d7e');
 for(let j=0;j<3;j++)rect(c,-3,-10+j*3,8,1,'#9f8c7b');
 for(const side of [-1,1]){c.save();c.translate(side<0?-8:11,-12);c.rotate(side*.45);rect(c,-1.5,-10,3,10,C.bone);c.restore();}
 rect(c,-6,-23,15,11,C.bone);rect(c,-8,-20,19,5,C.bone);
 rect(c,-3,-20,4,4,C.ink);rect(c,5,-20,4,4,C.ink);rect(c,1,-15,2,2,C.ink);rect(c,-3,-12,10,2,C.bone);
 rect(c,-7,-28,17,5,'#dfad5b');rect(c,-7,-33,3,6,'#f4c970');rect(c,0,-35,3,8,'#f4c970');rect(c,7,-33,3,6,'#f4c970');rect(c,0,-27,3,3,'#b77990');c.restore();
}

/** Reframe the shared title illustration without cropping out the boss on phones. */
export function drawGameOverScene(canvas){
 const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
 const scale=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 const scene=document.createElement('canvas');scene.width=960;scene.height=640;drawTitleScene(scene,{gameOver:true});
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 if(width<height){
  // Reserve the sky above the scene for real, touch-friendly controls.
  c.fillStyle='#211f35';c.fillRect(0,0,canvas.width,canvas.height);
  const sceneHeight=Math.min(canvas.height*.64,canvas.width*1.08),sceneWidth=sceneHeight*1.5;
  const top=canvas.height-sceneHeight;
  c.drawImage(scene,canvas.width*.5-sceneWidth*.64,top,sceneWidth,sceneHeight);
  const fade=c.createLinearGradient(0,top,0,top+sceneHeight*.18);fade.addColorStop(0,'#211f35');fade.addColorStop(1,'#211f3500');c.fillStyle=fade;c.fillRect(0,top,canvas.width,sceneHeight*.18);
 }else{
  const fit=Math.max(canvas.width/960,canvas.height/640);
  c.drawImage(scene,(canvas.width-960*fit)/2,(canvas.height-640*fit)/2,960*fit,640*fit);
 }
}

function gardenPlant(c,x,y,type){
 c.save();c.translate(x,y);shadow(c,0,4,25);
 if(type==='corn'){
  rect(c,-2,-34,4,38,'#6e8c49');rect(c,-15,-16,13,5,'#6e8c49');rect(c,2,-24,12,5,'#8ea757');rect(c,-9,-30,7,18,'#b58c42');rect(c,2,-23,7,18,'#d1a34e');
  for(let i=0;i<4;i++){rect(c,-7,-29+i*4,3,2,'#ffe19a');rect(c,4,-22+i*4,3,2,'#f7cf72');}rect(c,-6,-39,13,3,'#e5c48c');rect(c,-1,-43,3,6,'#f8dda0');
 }else if(type==='candlepod'){
  rect(c,-14,-4,28,8,'#647f53');rect(c,-10,-12,8,10,'#9caf76');rect(c,4,-10,9,9,'#8d9f65');rect(c,-5,-27,10,25,'#d5b7a0');rect(c,-3,-26,3,12,'#f2ddbe');rect(c,-2,-33,4,6,'#a27952');rect(c,-3,-39,6,7,'#edaa5c');rect(c,-1,-37,3,5,'#ffe2a0');
 }else if(type==='vine'){
  rect(c,-18,-2,36,7,'#783e45');rect(c,-15,-10,9,12,'#a54f51');rect(c,-9,-19,8,12,'#b95d58');rect(c,-2,-29,8,15,'#c86a5e');rect(c,5,-31,10,7,'#af5053');rect(c,11,-26,5,13,'#923b4d');rect(c,5,-15,10,6,'#c46a61');rect(c,-12,-15,4,4,'#efab80');rect(c,0,-25,4,4,'#efab80');
 }else if(type==='mushroom'){
  rect(c,-4,-18,8,22,'#cec2bb');rect(c,-14,-25,28,12,'#978cb5');rect(c,-10,-30,20,6,'#b4a9cd');rect(c,-7,-26,5,4,'#f3daba');rect(c,5,-23,4,4,'#e6dcd9');rect(c,-20,-8,11,6,'#887d9b');rect(c,-17,-2,4,7,'#c9b5b9');
 }else{
  rect(c,-17,-1,34,7,'#453946');rect(c,-13,-27,26,29,'#797d78');rect(c,-9,-34,18,8,'#90938a');rect(c,-10,-27,20,24,'#a2a394');rect(c,-2,-26,4,17,'#596364');rect(c,-7,-22,14,4,'#596364');rect(c,7,-6,6,6,'#788553');
 }c.restore();
}
export function creature(c,kind,frame){
 c.save();shadow(c,0,5,20);
 if(kind==='ghost'){
  const y=-2+Math.sin(frame*Math.PI/2)*2;rect(c,-10,-29+y,20,25,'#a6bfc8');rect(c,-6,-34+y,12,6,'#c9dade');rect(c,-14,-23+y,5,20,'#a6bfc8');rect(c,9,-23+y,5,20,'#a6bfc8');
  for(let i=0;i<3;i++)rect(c,-10+i*8,-5+y,5,5+(i+frame)%2*3,'#c9dade');rect(c,-6,-25+y,4,6,'#374557');rect(c,3,-25+y,4,6,'#374557');rect(c,-2,-16+y,4,5,'#566c7b');
 }else{
  const flap=[-8,-3,3,-3][frame];for(let side of [-1,1]){c.save();c.scale(side,1);rect(c,4,-19,20,7,'#76536e');rect(c,11,-22+flap,14,8,'#96738d');rect(c,20,-25+flap,7,10,'#62445f');rect(c,7,-12,5,4,'#aa8294');c.restore();}
  rect(c,-6,-22,12,18,'#554057');rect(c,-7,-28,4,9,'#86607a');rect(c,3,-28,4,9,'#86607a');rect(c,-4,-19,3,3,'#ffbf88');rect(c,2,-19,3,3,'#ffbf88');
 }c.restore();
}
