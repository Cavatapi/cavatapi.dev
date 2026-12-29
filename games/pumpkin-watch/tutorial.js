import {clearOfTrees} from './obstacles.js';

export const LESSONS=[
 {type:'flower',x:900,y:810,name:'Moonflower',hint:'Walk into the glow, then tap Moonflower.'},
 {type:'cannon',x:800,y:930,name:'Pumpkin Cannon',hint:'Near the well: walk into the glow, then tap Pumpkin Cannon.'}
];
export function tutorialSpot(lesson,state){
 for(const [dx,dy] of [[0,0],[40,0],[-40,0],[0,40],[0,-40],[60,40],[-60,40]]){
  const p={x:lesson.x+dx,y:lesson.y+dy};
  if(clearOfTrees(p,44,state.trees||[])&&(state.structures||[]).every(b=>Math.hypot(p.x-b.x,p.y-b.y)>=b.radius+48)&&
     (state.plots||[]).every(q=>!q.tower||Math.hypot(p.x-q.x,p.y-q.y)>=72)&&
     (state.plantZones||[]).some(z=>Math.hypot(p.x-z.x,p.y-z.y)+24<=z.radius))return p;
 }
 return null;
}
export class PlantTutorial {
 constructor(stage,toggle,storage){
  this.storage=storage;this.toggle=toggle;this.run=null;this.step=0;this.spot=null;
  try{toggle.checked=storage?.getItem('pumpkin-tutorial')!=='off';}catch{toggle.checked=true;}
  toggle.addEventListener('change',()=>{try{storage?.setItem('pumpkin-tutorial',toggle.checked?'on':'off');}catch{}});
  this.root=document.createElement('div');this.root.id='plant-tutorial';this.root.className='plant-tutorial hidden';
  this.root.innerHTML='<p id="tutorial-hint" role="status"></p><div id="tutorial-spot" aria-hidden="true"></div><span id="tutorial-arrow" aria-hidden="true">↓</span>';
  stage.append(this.root);this.hint=this.root.querySelector('p');this.ring=this.root.querySelector('#tutorial-spot');this.arrow=this.root.querySelector('#tutorial-arrow');
 }
 receive(state,myId){
  const run=state?`${state.runId}:${myId}`:null;
  if(run!==this.run){this.run=run;this.step=0;this.spot=null;try{this.step=Number(this.storage?.getItem(`pumpkin-tutorial-step:${run}`))||0;}catch{}}
  this.state=state;this.myId=myId;
  const lesson=LESSONS[this.step];
  if(lesson&&this.spot&&state?.plots.some(p=>p.tower?.type===lesson.type&&p.tower.owner===myId&&Math.hypot(p.x-this.spot.x,p.y-this.spot.y)<=28)){
   this.step++;this.spot=null;try{this.storage?.setItem(`pumpkin-tutorial-step:${run}`,String(this.step));}catch{}
  }
  if(this.spot&&state?.plots.some(p=>p.tower&&Math.hypot(p.x-this.spot.x,p.y-this.spot.y)<72))this.spot=null;
 }
 draw(camera,rect){
  const state=this.state,lesson=LESSONS[this.step],player=state?.players.find(p=>p.id===this.myId);
  const active=this.toggle.checked&&lesson&&state?.phase==='wave'&&state.wave===1&&!state.loadedFromSave&&!state.encounter&&player?.ghost<=0&&!document.querySelector('dialog[open]');
  this.root.classList.toggle('hidden',!active);if(!active)return;
  if(!this.spot)this.spot=tutorialSpot(lesson,state);
  const card=document.querySelector(`#build-grid [data-type="${lesson.type}"]`);
  if(!this.spot||!card||card.classList.contains('hidden')){this.root.classList.add('hidden');return;}
  const stage=this.root.parentElement.getBoundingClientRect(),scale=rect.width/camera.viewWidth;
  this.ring.style.left=`${rect.left-stage.left+rect.width/2+(this.spot.x-camera.x)*scale}px`;
  this.ring.style.top=`${rect.top-stage.top+rect.height/2+(this.spot.y-camera.y)*scale}px`;
  this.ring.style.width=this.ring.style.height=`${48*scale}px`;
  this.ring.dataset.x=this.spot.x;this.ring.dataset.y=this.spot.y;this.root.dataset.step=lesson.type;
  const c=card.getBoundingClientRect();this.arrow.style.left=`${c.left-stage.left+c.width/2}px`;this.arrow.style.top=`${c.top-stage.top-31}px`;
  if(this.hint.textContent!==lesson.hint)this.hint.textContent=lesson.hint;
 }
}

export function sunriseSeconds(state){
 if(state?.phase==='wave'&&!state.encounter&&!state.spawnDelay&&state.time<=10)return Math.max(0,Math.ceil(state.time));
 if(state?.phase==='resolve'&&!state.encounter&&!state.endReason&&state.resolveRemaining>=(state.resolveDuration||8)-.8)return 0;
 return null;
}
