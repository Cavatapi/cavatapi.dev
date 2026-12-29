const colors=['#ffbb69','#8ee5ed','#e6a0eb','#c4e788','#f38f9a','#a7b4ff','#f6e799','#f7d6d0'];

/** DOM overlay stays crisp at any arena zoom, including portrait phones. */
export class BossHUD {
  constructor(parent,strike,menu){
    this.root=document.createElement('section');this.root.className='boss-hud hidden';this.root.id='boss-hud';
    this.root.setAttribute('aria-label','Skeleton King boss encounter');
    this.root.innerHTML='<div class="boss-heading"><span><span id="boss-night"></span> · <b id="boss-movement">PHASE 1</b></span><strong>Skeleton King</strong><span id="boss-health"></span></div><div class="boss-life" role="progressbar" aria-label="Skeleton King health" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="boss-pattern"><strong id="boss-pattern"></strong><time id="boss-time"></time></div><div id="boss-crew" aria-label="Spirit crew"></div><button id="boss-strike" class="hud-button hidden">Attack</button>';
    const menuButton=document.createElement('button');menuButton.id='boss-menu';menuButton.className='hud-button';menuButton.textContent='⋮';menuButton.setAttribute('aria-label','Boss fight settings');menuButton.onclick=()=>menu();this.root.querySelector('.boss-heading').append(menuButton);
    parent.append(this.root);this.root.querySelector('#boss-strike').onclick=()=>strike();
  }
  receive(state,id,connected){
    const e=state?.phase==='wave'?state.encounter:null;
    document.body.classList.toggle('boss-fight',!!e);this.root.classList.toggle('hidden',!e);if(!e)return;
    const set=(selector,value)=>{const n=this.root.querySelector(selector);if(n.textContent!==value)n.textContent=value;};
    set('#boss-night',`NIGHT ${state.wave}`);this.root.setAttribute('aria-label',`Night ${state.wave} boss encounter`);
    set('#boss-movement',e.phase===3?'PHASE 3 · LAST STAND':e.stage==='opening'?'PHASE 2 · AMBUSH':`PHASE ${e.phase} · ${Number(e.attackSpeed.toFixed(2))}×`);set('#boss-health',`${Math.ceil(e.hp)} / ${e.maxHp}`);
    const percent=Math.max(0,e.hp/e.maxHp*100);this.root.querySelector('.boss-life i').style.width=`${percent}%`;this.root.querySelector('.boss-life').setAttribute('aria-valuenow',Math.round(percent));
    const me=state.players.find(p=>p.id===id),down=me?.hp<=0;
    const fighting=e.phase>=2&&(e.stage==='attack'||e.stage==='opening'||e.stage==='zombies');
    const enemyName=e.stage==='zombies'?'zombie':'enemy',enemyPlural=e.stage==='zombies'?'zombies':'enemies';
    set('#boss-pattern',e.stage==='attack'||e.stage==='maze'?'':e.pattern);set('#boss-time',fighting?`${e.enemiesRemaining} ${e.enemiesRemaining===1?enemyName:enemyPlural}`:e.stage==='final-seed'?'Collect it!':`${Math.ceil(state.time)}s`);
    const strike=this.root.querySelector('#boss-strike');strike.classList.toggle('hidden',!fighting);strike.disabled=!connected||down;
    const key=state.players.map(p=>`${p.id}:${p.connected}:${Math.ceil(p.hp)}:${p.maxHp}:${p.name}`).join('|');
    if(key!==this.crewKey){
      this.crewKey=key;const crew=this.root.querySelector('#boss-crew');crew.replaceChildren();
      state.players.forEach((p,i)=>{if(!p.connected)return;const badge=document.createElement('span');badge.style.setProperty('--soul-color',colors[i%8]);badge.className=p.hp<=0?'fallen':'';badge.textContent=`${p.hp<=0?'×':'◆'} ${p.id===id?'You':p.name} ${Math.ceil(p.hp)}`;badge.title=`${p.name}: ${Math.ceil(p.hp)} / ${p.maxHp} spirit`;crew.append(badge);});
    }
  }
}

export function frameArena(camera,arena,width,height){
  if(height<500&&width>height){
    // Landscape phones put the status panel beside the encounter, leaving its height for dodging.
    const side=Math.min(250,width*.32),scale=Math.max((arena.width+90)/(width-side),(arena.top+arena.height+35-(arena.y-170))/(height-30));
    camera.viewWidth=width*scale;camera.viewHeight=height*scale;
    camera.x=arena.left+arena.width/2-side*scale/2;
    camera.y=(arena.y-170+arena.top+arena.height+35)/2;
    return;
  }
  // Reserve the overlay above, and space below for a mobile thumbstick.
  const top=width<600?160:135,bottom=width<600?105:45;
  const extentTop=arena.y-170,extentBottom=arena.top+arena.height+35;
  const usable=Math.max(90,height-top-bottom);
  const scale=Math.max((arena.width+90)/width,(extentBottom-extentTop)/usable);
  camera.viewWidth=width*scale;camera.viewHeight=height*scale;
  camera.x=arena.left+arena.width/2;
  camera.y=(extentTop+extentBottom)/2-(top-bottom)*scale/2;
}
