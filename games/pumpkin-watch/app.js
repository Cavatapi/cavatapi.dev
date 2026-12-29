import {shopPrice} from './shop-price.js';
import { LobbyChat } from './chat.js';
import { BossHUD, frameArena } from './boss.js';
import { RunPersistence } from './highscores.js';
import {cardMotion} from './card-motion.js';
import { DeckBoard } from './decks.js';
import { cardImage, plantCardImage } from './card-art.js';
import { NightResolve } from './resolve.js';
import { GameMenus } from './menus.js';
import { PlantTutorial, sunriseSeconds } from './tutorial.js';
import { ControlPreferences, joystickInput, editingControl } from './controls.js';
import { ControlsMenu } from './controls-menu.js';
import { hideCardDetails } from './card-details.js';
import { MusicDirector } from './music.js';
import { SoundEffects, GameSounds } from './sounds.js';
// Restore with the commented placement-preview path if ground targeting returns:
// import {clearOfTrees} from './obstacles.js';
import { FarmTouches, applyCameraGesture } from './touch.js';
import { CannonRotation } from './rotation.js';
import { LocalMotion } from './motion.js';
import { postJson, INPUT_TIMEOUT_MS, StateStream } from './network.js';
import { BandwidthPanel } from './bandwidth.js';
import { offlineRuntime } from './offline-runtime.js';
import { drawMascots, drawTitleScene, drawGameOverScene } from './art.js';
import { createCamera, centerCamera, constrainCamera, screenToWorld, panCamera, advanceCamera, WORLD, MIN_ZOOM, MAX_ZOOM } from './camera.js';

const $ = id => document.getElementById(id);
const visible = (id, on) => $(id).classList.toggle('hidden', !on);
const text = (id, value) => { if ($(id).textContent !== String(value)) $(id).textContent = value; };
const el = (tag, value, cls) => { const n = document.createElement(tag); if (value != null) n.textContent = value; if (cls) n.className = cls; return n; };
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k,v) => { try { if(v==null) sessionStorage.removeItem(k); else sessionStorage.setItem(k,v); } catch {} } };
let persistence;
let menus;
let lobbyChat;
let config, state = null, token = store.get('pumpkin-token'), myId, stream, selected = null, skin = 'pumpkin', busy = false, connected = false;
let stateJson=null;let previousPlayer=null, receivedAt=performance.now(); let planting=null, plantType=null, pointerWorld={x:1100,y:700};
let lastPhase = '', rosterKey = '', charmKey = '', resultShown = '', toastTimer, inputBusy = false, audio, sound = false;
const keys = new Set();
let controlStorage;try{controlStorage=window.localStorage;}catch{}
const controls=new ControlPreferences(controlStorage);
const farmTouches=new FarmTouches();
const cannonRotation=new CannonRotation();
const joystick={id:null,x:0,y:0};let selectedBuilding=null;
const motion=new LocalMotion();
const camera=createCamera();let drag=null,rightSteer=null;
const active = () => state?.phase === 'wave';
let bossHUD;
const me = () => state?.players.find(p => p.id === myId);
const shopGuests = () => state?.players.filter(p => p.connected && p.id !== state.host) || [];
const shopReady = () => shopGuests().every(p => p.ready);
const fmt = n => { const s = String(n); if(s.length > 15) return `${s[0]}.${s.slice(1,3)}e${s.length-1}`; return BigInt(s).toLocaleString(); };
function toast(message) { text('toast', message); $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3800); }
// Some Android audio devices repeatedly suspend Web Audio while native media
// keeps playing. Keep both music and effects independent of that audio engine.
const nativeAudio = /Android/i.test(navigator.userAgent);
const music = new MusicDirector({onError: toast, native: nativeAudio});
const effects = new SoundEffects({onError: toast, native: nativeAudio});
const gameSounds = new GameSounds(effects,{onNight:next=>music.beginNightTransition(()=>!next.zombieWave&&effects.play('night',{priority:2}),next.encounter?'boss':next.zombieWave?'intense':'calm')});
effects.setVisible(!document.hidden);
music.setVisible(!document.hidden);
Object.defineProperty(window, 'pumpkinMusic', {get: () => music.status()});
Object.defineProperty(window, 'pumpkinSounds', {get: () => effects.status()});
// Also update before the renderer is ready, so title music does not depend on WebGL.
setInterval(() => music.update(state, camera, performance.now(), !state || connected), 50);
function api(path, data = {}, options = {}) {
  if (offlineRuntime) return offlineRuntime.request(path, data);
  return postJson(path, data, {token, ...options});
}
async function command(data, quiet = false, options = {}) { if(!connected) { if(!quiet){toast('Waiting for your connection to the patch.');effects.play('denied',{priority:1});} return false; } const session=token;try { await api('action', data, options);if(session!==token)return false;gameSounds.command(data);return true; } catch(e) { if(session!==token)return false;if(e.status===401){clearRoom();toast(e.message);}else if(!quiet){toast(e.message);effects.play('denied',{priority:1});}return false; } }
function resetControls() { motion.setInput(0,0,null);keys.clear();joystick.id=null;joystick.x=joystick.y=0;$('joystick-knob')?.style.setProperty('transform','translate(-50%,-50%)');farmTouches.reset();cannonRotation.reset();drag=null;rightSteer=null;$("farm").classList.remove("dragging"); }
function showDialog(id,{modal=false}={}) { $('settings-menu')?.classList.add('hidden');$('settings-toggle')?.setAttribute('aria-expanded','false');resetControls(); if(!$(id).open){if(modal){(document.fullscreenElement||document.body).append($(id));$(id).showModal();}else if($(id).closest('.game-stage'))$(id).show();else $(id).showModal();} }
function enter(result) {
  lobbyChat.clear();
  gameSounds.receive(result.state,camera,result.id,{baseline:true});
  token=result.token;myId=result.id;store.set('pumpkin-token',token);lastPhase='';resultShown='';rosterKey='';charmKey='';selected=null;selectedBuilding=null;state=result.state;stateJson=JSON.stringify(state);motion.reset();motion.receive(state,me());previousPlayer=null;centerCamera(camera,me());renderUI();
  connectStream();
  if(state.phase!=='lost')$('farm').focus({preventScroll:true});
}
function connectionLost(){connected=false;gameSounds.reset();effects.stop();resetControls();visible('connection',true);renderUI();}
function connectStream(){
  stream?.close();connected=false;receivedAt=performance.now();
  if(offlineRuntime){
    stream=offlineRuntime.subscribe(next=>{
      receivedAt=performance.now();connected=true;visible('connection',false);
      previousPlayer=me()?{x:me().x,y:me().y}:null;state=next;stateJson=JSON.stringify(next);
      gameSounds.receive(state,camera,myId);motion.receive(state,me());renderUI();
    });
    connected=true;visible('connection',false);renderUI();return;
  }
  const session=token,source=new EventSource(`./api/events?token=${encodeURIComponent(session)}&protocol=2`),decoder=new StateStream();stream=source;
  const current=()=>source===stream&&session===token;
  let checking=false;
  source.addEventListener('chat-history',e=>{if(current())lobbyChat.receive(JSON.parse(e.data),false);});
  source.addEventListener('chat',e=>{if(current())lobbyChat.receive(JSON.parse(e.data));});
  source.onopen=()=>{if(!current()||!navigator.onLine)return;receivedAt=performance.now();connected=true;visible('connection',false);renderUI();};
  source.onmessage=e=>{if(!current()||!navigator.onLine)return;let next;try{next=decoder.receive(JSON.parse(e.data));}catch{connectionLost();connectStream();return;}if(!next)return;receivedAt=performance.now();if(state?.code===next.code&&(next.run<state.run||(state.run===next.run&&next.elapsed<state.elapsed)))return;connected=true;visible('connection',false);previousPlayer=me()?{x:me().x,y:me().y}:null;state=next;stateJson=JSON.stringify(next);gameSounds.receive(state,camera,myId);motion.receive(state,me());renderUI();};
  source.onerror=async()=>{if(!current())return;connectionLost();if(checking||!navigator.onLine)return;checking=true;try{await api('resume');}catch(e){if(current()&&e.status===401){clearRoom();toast(e.message);}}finally{checking=false;}};
}
// A half-open SSE socket can stop delivering snapshots without firing onerror.
// The server publishes even in the shop/lobby; a fresh stream preserves the run.
function checkConnection(){
  if(state&&token&&stream&&navigator.onLine&&!document.hidden&&performance.now()-receivedAt>3500){connectionLost();connectStream();}
}
setInterval(checkConnection,1000);
window.addEventListener('online',()=>{if(!offlineRuntime&&state&&token){connectionLost();connectStream();}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkConnection();});
function clearRoom() { lobbyChat.clear(); gameSounds.reset();effects.stop();stream?.close();stream=null;token=null;store.set('pumpkin-token',null);state=null;selectedBuilding=null;motion.reset();connected=false;selected=null;lastPhase='';resetControls();for(const d of document.querySelectorAll('dialog'))d.close();visible('connection',false);visible('charm-menu',false);visible('vote-panel',false);visible('settings-menu',false);$('settings-toggle').setAttribute('aria-expanded','false');renderUI(); }
async function join(practice=false, code=null) {
  if(busy)return;busy=true;for(const id of ['create','practice'])$(id).disabled=true;
  try { const result=await api(code?'join':'create',{ name:$('name').value,skin,practice,...(code?{code}:loadMagic()) });store.set('pumpkin-name',$('name').value);if(result.slots){persistence.chooseSlot(code,result.slots);return;}enter(result);effects.play('join',{priority:1}); }
  catch(e){toast(e.message);}finally{busy=false;for(const id of ['create','practice'])$(id).disabled=false;}
}
function renderRoster() {
  const key=JSON.stringify(state.players.map(p=>[p.id,p.name,p.skin,p.ready,p.connected]))+state.host+state.phase;
  if(key===rosterKey)return;rosterKey=key;$('roster').replaceChildren();
  for(const p of state.players){const row=el('div',null,'roster-player');row.append(el('span',p.skin==='pumpkin'?'🎃':'🌾','roster-avatar'));const name=el('div',p.name,'roster-name');name.append(el('small',offlineRuntime?'YOU':`${p.id===myId?'YOU · ':''}${p.id===state.host?'PATCH HOST':'NIGHT CREW'}`));row.append(name,el('span',!p.connected?'away':state.phase==='lobby'?(p.ready?'✓ ready':'getting cozy'):'on watch','player-status'));$('roster').append(row);}
}
function loadMagic(){return {collection:{},activeCards:{}};}
function renderCharms() {
  const total=(me()?.magicCards||[]).filter(Boolean).length;
  text('charm-count',`${total}/${me()?.tarotSlots||1}`);
  if(state&&!$('charm-menu').classList.contains('hidden'))magicBoard.render();
}
function renderSelection() {
  const player=me(),can=active()&&!state.encounter&&connected&&player?.ghost<=0;
  const available=availablePlants();
  $('plant-hud').classList.toggle('expanded-plants',available.length>5);
  $('plant-hud').style.setProperty('--plant-columns',Math.min(available.length,6));
  for(const button of $('build-grid').children){
    const type=button.dataset.type,spec=config.types[type],unlocked=!state||availablePlants().includes(type);
    button.classList.toggle('hidden',!unlocked);button.disabled=!can||!unlocked||state.seeds<(state.plantCosts?.[type]??spec.cost);
    const cost=state?.plantCosts?.[type]??spec.cost,key=unlocked?controls.label(`plant${available.indexOf(type)+1}`):'';
    button.querySelector('.cost').textContent=`◈ ${cost}`;
    button.querySelector('.key').textContent=key;
    button.style.order=unlocked?available.indexOf(type):99;
    button.title=`${spec.name} · ${cost} moonseeds · ${plantDescriptions[type]}`;
    button.setAttribute('aria-label',`${spec.name}, ${cost} moonseeds${key?`, shortcut ${key}`:''}. ${plantDescriptions[type]}`);
  }
  visible('plot-actions',false);visible('cancel-plant',false);text('build-hint','');
}
function renderVote(newPhase) {
  if(newPhase){$('game-stage').append($('vote-panel'));$('vote-panel').classList.remove('embedded-vote');$('vote-options').replaceChildren();for(const c of state.options){const button=el('button',null,'vote-card');button.dataset.charm=c.id;button.style.setProperty('--charm-color',c.color);button.append(cardImage('magic',c.id,'vote-art'),el('small',c.tag),el('h3',c.name),el('p',c.description),el('b',''));button.onclick=()=>command({type:'vote',charm:c.id});$('vote-options').append(button);}$('vote-panel').classList.remove('hidden','minimized');}
  for(const button of $('vote-options').children){const cid=button.dataset.charm,count=Object.values(state.votes).filter(v=>v===cid).length;button.classList.toggle('chosen',state.votes[myId]===cid);button.querySelector('b').textContent=`${count} vote${count===1?'':'s'}${state.votes[myId]===cid?' · your pick':''}`;}
  text('vote-timer',`${Math.ceil(state.voteTime)}s to choose · majority wins`);
}
function showResults() {
 const retry=state.phase==='retry';$('result-dialog').classList.toggle('score-miss',retry);
 text('result-icon','☾');text('result-eyebrow',retry?'CHOOSE HOW TO CONTINUE':'RUN COMPLETE');text('result-title',retry?`Night ${state.wave} · Below minimum`:'Your watch has ended.');
 text('result-score',fmt(state.runScore));text('result-description',retry?`You survived, but finished with ${fmt(state.score)} / ${fmt(state.target)} points. Retry with your starting setup restored${state.highscoreEligible?' and keep highscore eligibility':''}, go to the shop and permanently forfeit local and global highscores for this run, or start a fresh run with the same party.`:`${state.endReason} Night ${state.wave}: ${fmt(state.score)} / ${fmt(state.target)} points. ${state.candy} candy remaining. Start again to build a new combination.`);
 visible('continue-unranked',retry);visible('retry-new-run',retry);
 $('contributions').replaceChildren();$('rematch').disabled=!connected||state.host!==myId;text('rematch',retry?'Retry this night →':'Start a new run →');
 text('result-close',state.phase==='lost'?'Back to game over':'Take a look at the patch');
 if(state.phase==='lost'){resetControls();$('result-dialog').showModal();}else showDialog('result-dialog');
}
let rematchPending=false;
function startNewRun(){return chooseRun(state?.phase==='retry'?'retry':'rematch');}
async function chooseRun(type){
 if(rematchPending||!connected||state?.host!==myId)return;
 rematchPending=true;renderUI();
 if(!await command({type})){rematchPending=false;renderUI();}
}
function renderGameOver(){
 const lost=state?.phase==='lost',wasShown=document.body.classList.contains('game-over');
 document.body.classList.toggle('game-over',lost);visible('game-over-scene',lost);
 if(!lost){rematchPending=false;return;}
 const host=state.host===myId;
 $('game-over-new-run').disabled=!host||!connected||rematchPending;
 text('game-over-new-run',!connected?'Reconnecting…':rematchPending?'Starting a new run…':host?'Start a new run':'Waiting for the host');
 if(!wasShown){
  resetControls();for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  visible('charm-menu',false);visible('settings-menu',false);drawGameOverScene($('game-over-art'));
  $('game-over-title').focus({preventScroll:true});
 }
}
let voteKey='';
function renderPreparation(){
  const prep=(state?.phase==='dusk'||state?.phase==='saved')&&state.wave>0;
  visible('prep-lobby',!!prep);document.body.classList.toggle('preparing',!!prep);
  if(!prep){$('plant-upgrades-dialog')?.close();return;}
  shopBoard.shop=true;
  text('prep-highscores',state.highscoreEligible?'Highscores eligible':state.loadedFromSave?'Loaded run · No highscores':'Highscores forfeited for this run');
  text('prep-title',`Night ${state.wave} survived`);
  text('prep-summary',`Run total ${fmt(state.runScore)} · +${state.lastCandy} candy`);
  text('prep-eyebrow','CANDY SHOP');
  text('prep-wallet',`${state.candy} ◇ candy · ${fmt(state.seeds)} ◈ seeds`);
  text('prep-target',state.nextBoss?`Night ${state.wave+1} · Skeleton King`:state.nextZombies?`Night ${state.wave+1} · ${state.nextZombies} zombies`:`Night ${state.wave+1} · Target ${fmt(state.target)}`);
  const host=state.host===myId,guests=shopGuests(),ready=guests.filter(p=>p.ready).length;
  visible('prep-start',host);visible('prep-ready',!host);
  $('prep-start').disabled=!host||!connected||state.phase==='saved'||state.players.some(p=>p.awaitingClaim)||!shopReady()||state.players.some(p=>p.connected&&p.magicOptions?.length)||shopBoard.pending||!!shopBoard.drag;
  text('prep-start',shopReady()?'Begin next night →':'Waiting for players');
  $('prep-ready').disabled=!connected||state.phase==='saved'||!!me()?.magicOptions?.length||shopBoard.pending||!!shopBoard.drag;
  $('prep-ready').setAttribute('aria-pressed',String(!!me()?.ready));
  text('prep-ready',me()?.ready?'✓ Ready · Unready':"I'm ready ✦");
  visible('prep-ready-status',!state.practice);
  text('prep-ready-status',host?(guests.length?`${ready}/${guests.length} players ready`:'No other players connected'):me()?.ready?'Waiting for the host':"Ready up when you're done shopping");
  $('prep-ready-status').title=guests.filter(p=>!p.ready).map(p=>p.name).join(', ');
  $('buy-seeds').disabled=!connected||state.phase==='saved'||state.candy<shopPrice(state,2);
  $('buy-repair').disabled=!connected||state.phase==='saved'||!state.repairBuilding||state.candy<shopPrice(state,20);
  text('buy-seeds',`80 seeds · ${shopPrice(state,2)} ◇`);
  text('buy-repair',state.repairBuilding?`Repair building · ${shopPrice(state,20)} ◇`:'Farm repaired');$('buy-repair').title=state.repairBuilding?`Fully repair ${state.repairBuilding}, including ruins`:'All farm buildings are at full health';$('buy-repair').setAttribute('aria-label',state.repairBuilding?`Repair ${state.repairBuilding} for ${shopPrice(state,20)} candy`:'All farm buildings repaired');
  shopBoard.render();
  renderPlantUpgrades();
}
function availablePlants(){return state?[...(state.loadout||[]),...(state.lanternUnlocked&&me()?.wildcard&&!state.loadout.includes(me().wildcard)?[me().wildcard]:[])]:['cannon','corn','fence','flower'];}
function renderUI() {
  tutorial.receive(state,myId);
  const sunrise=sunriseSeconds(state);visible('sunrise-countdown',sunrise!==null);if(sunrise!==null)text('sunrise-countdown',`${sunrise} second${sunrise===1?'':'s'} to sunrise`);
  lobbyChat?.update(state,connected);
  persistence?.receive(state,connected);
  const titleScreen=!state||state.phase==='lobby'||state.phase==='dusk'&&state.wave===0;
  document.body.classList.toggle('title-screen',titleScreen);visible('title-scene',titleScreen);
  renderGameOver();
  bossHUD?.receive(state,myId,connected);
  const soundParent=state?.phase==='lost'?$('game-over-scene'):titleScreen?$('title-scene'):(state?.phase==='dusk'||state?.phase==='saved')&&state.wave>0?document.querySelector('.shop-window-controls'):$('settings-menu');
  if($('sound').parentElement!==soundParent)soundParent.prepend($('sound'));
  const night=state?.phase==='wave',grace=(state?.spawnDelay||0)>0;
  const progress=night?Math.max(0,Math.min(100,100*(1-state.time/(state.nightDuration||180)))):0;
  const progressText=grace?`Monsters in ${Math.ceil(state.spawnDelay)}s`:`${Math.ceil(state?.time||0)}s`;
  visible('night-progress',!!night);document.querySelector('.farm-phase').classList.toggle('hidden',!!night);$('night-progress').setAttribute('aria-label',`Night ${state?.wave||1} progress toward sunrise`);$('night-progress').setAttribute('aria-valuenow',String(Math.round(progress)));$('night-progress').setAttribute('aria-valuetext',progressText);$('night-progress-fill').style.width=`${progress}%`;$('night-progress-marker').style.left=`${progress}%`;text('night-progress-time',progressText);$('night-progress').classList.toggle('spawn-countdown',grace);
  document.body.classList.toggle('playing',!!active());document.body.classList.toggle('resolving',state?.phase==='resolve');nightResolve.receive(state);renderPreparation();
  visible('welcome',!state);visible('room-panel',!!state);visible('touch-controls',!!active());visible('mission',!!state&&state.phase!=='lobby');
  text('farm-health',`${Math.round(state?.farmHealth??100)}%`);farmMeter.title=`${state?.structures?.filter(b=>b.hp>0).length||4} buildings standing · ${state?.farmHealth?.toFixed(1)||100}% farm health`;text('farm-status',`${state?.structures?.filter(b=>b.hp>0).length||4} / ${state?.structures?.length||4} buildings standing · max ${state?.maxBuildings||12}`);text('seeds',state?fmt(state.seeds):'—');text('score',night?`${fmt(state.chips)} × ${state.amp}`:state?.phase==='dusk'&&state.wave>0?fmt(state.runScore):'—');text('night-target',night?`TARGET ${fmt(state.target)}`:'');visible('night-target',night);text('score-label',night?'NIGHT SCORE × AMP':state?.phase==='dusk'&&state.wave>0?'RUN TOTAL':'NIGHT SCORE × AMP');const sleep=Math.max(0,100-(state?.wake||0));text('sleep-number',`${Math.ceil(sleep)}%`);$('sleep-bar').style.width=`${sleep}%`;$('sleep-bar').style.background=sleep<30?'#e79c83':'var(--green)';renderCharms();text('score-formula',state?`${fmt(state.chips||0)} × ${state.amp||1} Amp · Target ${fmt(state.target||300)}`:'Night score × Amp');
  if(!state){text('phase-label','THE PATCH IS QUIET');text('clock','☾ Dusk is approaching');text('scene-caption','✦ YOUR LITTLE CORNER OF THE NIGHT');text('wave-title','DUSK');for(const dot of $('wave-dots').children)dot.className='';renderSelection();menus?.receive(null);return;}
  renderRoster();const p=me(),lobby=state.phase==='lobby',host=state.host===myId;const changed=lastPhase!==state.phase;
  text('code',state.code);text('player-count',state.practice?'JUST YOU':`${state.players.filter(p=>p.connected).length} / 8`);document.querySelector('.room-code-line').classList.toggle('hidden',state.practice);visible('room-invite',!state.practice);visible('begin-night',host&&(state.phase==='retry'||state.phase==='dusk'&&state.wave===0));text('begin-night',state.phase==='retry'?`Retry Night ${state.wave} →`:'Start run →');$('begin-night').disabled=!connected||state.phase==='dusk'&&state.wave>0&&!shopReady();$('restart-solo').disabled=!connected;visible('restart-solo',state.host===myId&&active());text('room-invite','Friends: open the server’s Wi-Fi address, then enter this code.');
  visible('ready',lobby);$('ready').disabled=!connected;visible('start',lobby&&host);visible('lobby-note',lobby);visible('mission',!lobby);text('ready',p?.ready?'✓ Ready! Click to unready':"I'm ready ✦");
  const present=state.players.filter(p=>p.connected);$('start').disabled=!connected||present.length<(state.practice?1:2)||!present.every(p=>p.ready);text('start','Start run →');text('lobby-note',!host?'Your host starts the run once everyone is ready.':state.practice?'A quiet place to learn. Ready up to start.':'At least 2 players. Everyone must be ready.');
  const labels={saved:'WATCH SAVED',lobby:'GATHER YOUR NIGHT CREW',dusk:'PREPARE YOUR LOADOUT',resolve:'NIGHT RESOLVE',wave:`NIGHT ${state.wave} · HOLD THE PATCH`,vote:'HARVEST · DRAW A TAROT CARD',won:'DAWN · A BEAUTIFUL LITTLE VICTORY',retry:'SUNRISE · RETRY FOR THE SCORE',lost:'THE FARMER WOKE UP'};
  text('phase-label',labels[state.phase]);text('clock',state.phase==='dusk'&&state.wave>0?'Prepare at your pace':active()?`${Math.floor(Math.ceil(state.time)/60)}:${String(Math.ceil(state.time)%60).padStart(2,'0')} ${state.phase==='dusk'?'until nightfall':state.phase==='vote'?'to choose':'until sunrise'}`:'☾ '+(state.practice?'Practice patch':'Together until morning'));
  text('wave-end',`${state.structures.length} / ${state.maxBuildings} buildings`);$('wave-dots').style.display='none';text('wave-title',state.wave?`NIGHT ${state.phase==='dusk'?state.wave+1:state.wave}`:'DUSK');[...$('wave-dots').children].forEach((dot,i)=>dot.className=i<state.wave-1||state.phase==='won'?'done':i===state.wave-1?'current':'');
  text('scene-caption',p?.ghost>0?`A LITTLE GHOST · BACK IN ${Math.ceil(p.ghost)}s`:state.phase==='lobby'?'✦ PREVIEW · YOUR FRESH PATCH AWAITS':state.notice);
  text('mission-title',state.phase==='vote'?'Choose your next magic card.':state.phase==='dusk'?(state.wave?'Arrange your magic loadout.':'Plant a little courage.'):state.phase==='won'?'You kept the dream alive.':state.phase==='lost'?'A new night awaits.':'Protect the patch.');
  text('mission-text',state.phase==='dusk'?'Choose your plant loadout before nightfall. Plant in light; Lanternpods extend it. Use Hammervine to repair buildings. Both characters use Seed Burst to hit bats and deal bonus damage to lit ghosts.':state.phase==='vote'?'The next wave is stronger. Choose a magic card, gather seeds, and defend your garden.':'Gather glowing seeds. Left click to attack. Magic buffs plants; upgrade your attack in the candy shop.');
  text('health',p?.ghost>0?`↻ ${Math.ceil(p.ghost)}s`:`${Math.max(0,Math.ceil(p?.hp||0))}/${p?.maxHp||100}`);$('health-bar').style.width=`${Math.max(0,(p?.hp||0)/(p?.maxHp||100)*100)}%`;
  const voting=state.phase==='wave'&&state.voteTime>0;document.body.classList.toggle('voting',voting);visible('vote-panel',voting);if(voting){const nextKey=`${state.code}:${state.run}:${state.voteId}`;renderVote(nextKey!==voteKey);voteKey=nextKey;}
  if(state.phase!=='retry'&&resultShown==='retry')resultShown='';
  if(['dusk','wave'].includes(state.phase)&&$('result-dialog').open){$('result-dialog').close();resultShown='';}
  if(changed){resetControls();hideCardDetails();if(state.phase==='dusk'){selected=null;selectedBuilding=null;}if(state.phase==='resolve'){clearTimeout(toastTimer);$('toast').classList.remove('show');for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();visible('charm-menu',false);visible('settings-menu',false);}if(state.phase==='lobby'){$('result-dialog').close();resultShown='';}lastPhase=state.phase;}
  if(state.phase==='retry'&&resultShown!==state.phase){resultShown=state.phase;showResults();}
  for(const id of ['continue-unranked','retry-new-run'])$(id).disabled=!host||!connected||rematchPending;
  if($('result-dialog').open){$('rematch').disabled=!host||!connected||rematchPending;text('rematch',!connected?'Reconnecting…':rematchPending?'Starting a new run…':host?(state.phase==='retry'?'Retry this night →':'Start a new run →'):'Waiting for the host');}
  renderSelection();
  menus?.receive(state);
  if(state.encounter&&night){
    text('phase-label','NIGHT 10 · SPIRIT TRIAL');text('clock','');text('night-target','DEFEAT THE KING');
    text('score-label','BOSS CHALLENGE');text('score',`${Math.ceil(state.encounter.hp)} / ${state.encounter.maxHp} HP`);
    text('health',p?.hp<=0?'DOWN':`${Math.ceil(p?.hp||0)}/${p?.maxHp||100}`);
    text('mission-title','Skeleton King');text('mission-text','');
  }
}
const plantDescriptions={cannon:'90° cannon fan. Hold and drag around it to rotate.',lantern:'Extends planting ground beyond farmhouse light.',fence:'Blocks ground enemies.',flower:'Produces moonseeds every 7 seconds. Level 3 produces 24 seeds per bloom before tarot bonuses.',corn:'Popcorn bursts.',candlepod:'Adds 60% to nearby Lanternpod and mushroom light. Inside the original farmhouse circle, also expands farm light and planting radius. Stacks up to 2.4x radius.',vine:'Grabs and damages ground enemies and bats. Cannot catch ghosts.',mushroom:'Light and poisonous spores.',grave:'Single use ground enemy kill.',hammervine:'Repairs buildings in range, including destroyed buildings, for 10 seconds.',ectofungus:'Attracts ghosts in range for 15 seconds.',aggroshroom:'Single use. An enemy that steps on it fights monsters for 60 seconds with double damage. Only monsters can hurt it. Bats cannot trigger it; affected monsters can hit bats and unlit ghosts.'};
let plantBusy=false,firstPlantShown=false;
try{firstPlantShown=localStorage.getItem('pumpkin-first-plant')==='1';}catch{}
async function plantHere(type){
  if(!active()||state.encounter||plantBusy||!connected)return;
  plantBusy=true;
  try {if(await command({type:'plant',build:type})){
    if(!firstPlantShown){firstPlantShown=true;try{localStorage.setItem('pumpkin-first-plant','1');}catch{}if(tutorial.root.classList.contains('hidden'))toast('Planted! Tap any plant card to plant where you stand.');}
  }}finally{plantBusy=false;}
}
function makeCards() {
  Object.entries(config.types).forEach(([type,spec],i)=>{
    const button=el('button',null,'build-card');button.dataset.type=type;button.append(el('span',i+1,'key'));
    button.append(plantCardImage(type),el('span',`◈ ${spec.cost}`,'cost'));
    /* Previous two-step selection, retained with the ground-placement handler:
    button.onclick=()=>{plantType=plantType===type?null:type;renderSelection();};
    */
    let touchStart=null,lastTouch=-Infinity;
    button.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};});
    button.addEventListener('pointerup',e=>{
      if(touchStart?.id!==e.pointerId)return;lastTouch=performance.now();
      if(Math.hypot(e.clientX-touchStart.x,e.clientY-touchStart.y)<12&&!button.disabled){e.preventDefault();plantHere(type);}touchStart=null;
    });
    button.addEventListener('pointercancel',()=>touchStart=null);
    button.onclick=e=>{if(e.pointerType!=='touch'&&performance.now()-lastTouch>500&&!button.disabled)plantHere(type);};
    cardMotion(button);$('build-grid').append(button);
  });
}
function setupGameWindow(){
 const frame=document.querySelector('.farm-frame'),stage=el('div',null,'game-stage');stage.id='game-stage';frame.insertBefore(stage,$('farm'));
 stage.append($('farm'),$('scene-caption'),$('connection'),$('toast'));
 const shop=el('section',null,'plant-hud');shop.id='plant-hud';shop.setAttribute('aria-label','Plant shop');shop.append(document.querySelector('.build-heading'),$('build-grid'));shop.append($('plot-actions'));stage.append(shop);
 document.querySelector('.build-heading h2').textContent='Plant your defenses';document.querySelector('.section-number')?.remove();
 const toolbar=el('div',null,'game-toolbar');toolbar.innerHTML='<span id="camera-mode">Following you</span><button id="recenter" class="hud-button" title="Center on character (Space)" aria-label="Center on character" aria-pressed="true"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="6"./><path d="M12 2v4m0 12v4M2 12h4m12 0h4"./></svg></button><button id="open-charms" class="hud-button" aria-label="Open magic cards" aria-expanded="false">&#10023; Magic <b id="charm-count">0</b></button>';
 toolbar.append($('sound'),$('fullscreen'));stage.append(toolbar,$('mission'),$('touch-controls'));$('room-panel').append($('begin-night'));$('solo-tools').classList.add('hidden');
 const charms=document.querySelector('.charms-panel');charms.id='charm-menu';charms.classList.add('hidden');charms.setAttribute('role','region');charms.setAttribute('aria-label','Your magic cards');const close=el('button','×','menu-close');close.id='close-charms';close.setAttribute('aria-label','Close magic cards');charms.prepend(close);stage.append(charms);
 for(const id of ['vote-panel','result-dialog'])stage.append($(id));
 const note=document.querySelector('.control-note');note.innerHTML='<span><kbd>WASD</kbd> move <i>·</i> Middle-drag to pan · Wheel to zoom · Left click attack · Hold right click + drag to walk <i>·</i> <kbd>Space</kbd> recenter <i>·</i> <kbd>F</kbd> full screen</span><span class="tap-hint">Tap a plant card to plant at your feet · Pinch to zoom · Hold one finger, then drag to pan · &#8982; to recenter</span>';
 document.querySelector('.page-heading')?.remove();document.querySelector('.cozy-note')?.remove();document.querySelector('footer')?.remove();
 $('recenter').onclick=()=>centerCamera(camera,motion.ready?motion:me());
 const toggleCharms=on=>{if(on){visible('settings-menu',false);$('settings-toggle').setAttribute('aria-expanded','false');}visible('charm-menu',on);if(on)renderCharms();$('open-charms').setAttribute('aria-expanded',String(on));};
 $('open-charms').onclick=()=>toggleCharms($('charm-menu').classList.contains('hidden'));$('close-charms').onclick=()=>toggleCharms(false);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')toggleCharms(false);});
}
setupGameWindow();
const tutorialToggle=el('label',null,'tutorial-toggle');tutorialToggle.innerHTML='<input id="tutorial-toggle" type="checkbox" checked> Night 1 tutorial';$('join-form').after(tutorialToggle);
const tutorial=new PlantTutorial($('game-stage'),$('tutorial-toggle'),controlStorage);
const sunriseCountdown=el('div',null,'sunrise-countdown hidden');sunriseCountdown.id='sunrise-countdown';sunriseCountdown.setAttribute('role','timer');sunriseCountdown.setAttribute('aria-label','Seconds to sunrise');$('game-stage').append(sunriseCountdown);
const titleScene=el('section',null,'title-scene');titleScene.id='title-scene';titleScene.setAttribute('aria-label','Pumpkin Watch title');
titleScene.innerHTML='<canvas id="title-art" width="960" height="640" role="img" aria-label="A pumpkin and a scarecrow standing together beside the warmly lit farmhouse under a harvest moon."></canvas><div class="title-wordmark"><small>A LITTLE COURAGE AFTER DARK</small><h1>Pumpkin<span>Watch</span></h1></div>';
$('game-stage').append(titleScene);drawTitleScene($('title-art'));
const gameOverScene=el('section',null,'game-over-scene hidden');gameOverScene.id='game-over-scene';gameOverScene.setAttribute('aria-labelledby','game-over-title');
gameOverScene.innerHTML='<canvas id="game-over-art" role="img" aria-label="The pumpkin and scarecrow slump together with X eyes. A giant Skeleton King, almost as tall as the farmhouse, raises both arms in victory beside it."></canvas><div class="game-over-content"><h1 id="game-over-title" tabindex="-1">Game<span>OVER</span></h1><button id="game-over-new-run" class="button primary">Start a new run</button><div class="game-over-links"><button id="game-over-results" class="quiet">Run results</button><button id="game-over-leave" class="quiet">Back to title</button></div></div>';
$('game-stage').append(gameOverScene);$('game-over-new-run').onclick=startNewRun;$('game-over-results').onclick=showResults;$('game-over-leave').onclick=()=>$('leave').click();
new ResizeObserver(()=>{if(state?.phase==='lost')drawGameOverScene($('game-over-art'));}).observe(gameOverScene);
const nightProgress=el('div',null,'night-progress hidden');nightProgress.id='night-progress';nightProgress.setAttribute('role','progressbar');nightProgress.setAttribute('aria-label','Night progress toward sunrise');nightProgress.setAttribute('aria-valuemin','0');nightProgress.setAttribute('aria-valuemax','100');nightProgress.innerHTML='<span class="night-progress-moon">☾</span><div class="night-progress-track"><i id="night-progress-fill"></i><span id="night-progress-marker">🎃</span><span class="night-progress-flag">☀</span></div><strong id="night-progress-time">180s</strong>';document.querySelector('.farm-top').prepend(nightProgress);
const prep=el('section',null,'prep-lobby hidden');prep.id='prep-lobby';prep.setAttribute('aria-label','Candy shop and loadouts');
prep.innerHTML='<div class="prep-content"><header class="shop-heading"><div><small id="prep-eyebrow">CANDY SHOP</small><h2 id="prep-title"></h2><p id="prep-summary"></p></div><strong id="prep-wallet"></strong><div class="shop-window-controls"><button id="shop-fullscreen" class="hud-button" aria-label="Full screen" title="Full screen">⛶</button><button id="shop-leave" class="hud-button" aria-label="Leave patch" title="Leave patch">×</button></div></header><div id="shop-board" class="deck-board"></div><footer class="shop-footer"><div class="supplies"><button id="buy-seeds" class="hud-button">80 seeds · 2 ◇</button><button id="buy-repair" class="hud-button">Repair building · 20 ◇</button></div><div class="shop-status"><small id="prep-target"></small><small id="prep-highscores"></small><small id="prep-ready-status" role="status" aria-live="polite"></small></div><button id="prep-ready" class="button primary hidden" aria-pressed="false">I’m ready ✦</button><button id="prep-start" class="button primary">Begin next night →</button></footer></div>';
$('game-stage').append(prep);
lobbyChat=offlineRuntime?{clear(){},update(){},receive(){}}:new LobbyChat({parent:$('game-stage'),shopParent:prep.querySelector('.shop-footer .supplies'),send:text=>api('chat',{text}),resetControls,focusFarm:()=>$('farm').focus({preventScroll:true})});
$('prep-start').onclick=()=>command({type:'begin-night'});$('buy-seeds').onclick=()=>command({type:'buy-item',item:'seeds'});$('buy-repair').onclick=async()=>{const building=state?.repairBuilding;if(await command({type:'buy-item',item:'repair-building'}))toast(`${building} fully repaired.`);};$('shop-leave').onclick=()=>$('leave').click();$('shop-fullscreen').onclick=toggleFullscreen;
const formula=el('div',null,'score-formula');formula.id='score-formula';$('game-stage').append(formula);
const boardOptions={getState:()=>state,getConfig:()=>config,getPlayer:me,command,descriptions:plantDescriptions,connected:()=>connected&&state?.phase!=='saved'};
$('prep-ready').onclick=()=>command({type:'ready',ready:!me()?.ready});
const shopBoard=new DeckBoard($('shop-board'),{...boardOptions,shop:true,upgradePlants:()=>{renderPlantUpgrades();showDialog('plant-upgrades-dialog');}});
const plantUpgrades=el('dialog');plantUpgrades.id='plant-upgrades-dialog';plantUpgrades.setAttribute('aria-labelledby','plant-upgrades-title');
plantUpgrades.innerHTML='<button class="dialog-close" aria-label="Close plant upgrades">×</button><div class="eyebrow">TEAM UPGRADES · LAST THIS RUN</div><h2 id="plant-upgrades-title">Grow your farm</h2><p>Expand the farm’s capacity or upgrade an owned plant type for everyone. Plant levels apply to existing and new copies, up to level 5.</p><strong id="upgrade-wallet"></strong><section id="farm-capacity-upgrade" aria-labelledby="farm-capacity-title"><div><strong id="farm-capacity-title">Farm capacity</strong><small id="farm-capacity-status" role="status" aria-live="polite"></small><small id="farm-capacity-hint"></small></div><button id="buy-plant-capacity" class="hud-button"></button></section><div id="plant-upgrade-list"></div>';
document.querySelector('.play-column').append(plantUpgrades);plantUpgrades.querySelector('button').onclick=()=>plantUpgrades.close();
$('buy-plant-capacity').onclick=async()=>{$('buy-plant-capacity').disabled=true;await command({type:'buy-plant-capacity'});plantUpgradeKey='';renderPlantUpgrades();};
const plantUpgradeEffects={vine:'+100% damage and +8% base range per level.',flower:'Level 3 produces 24 seeds per bloom; +40% per level thereafter (before tarot bonuses).',lantern:'+8% base light and planting range per level.',candlepod:'+25% base light boost and +8% base range per level.',hammervine:'+40% repair power and +8% base range per level.',ectofungus:'+8% base ghost attraction range per level.',aggroshroom:'+15 seconds of confusion per level.',grave:'+8% base trigger range per level.'};
let plantUpgradeKey='';
function renderPlantUpgrades(){
 if(!state||!config)return;
 const key=JSON.stringify([state.plantLevels,state.plantCollection,state.candy,state.shopDiscount,state.phase,state.clearedNights,state.maxPlants,state.plantCapacityUpgrades,connected]);if(key===plantUpgradeKey)return;plantUpgradeKey=key;
 text('upgrade-wallet',`${state.candy} ◇ shared candy`);$('plant-upgrade-list').replaceChildren();
 const capacity=state.maxPlants||160,expansions=state.plantCapacityUpgrades||0,limit=state.maxPlantCapacityUpgrades||5,unlocked=state.clearedNights>=10,maxed=expansions>=limit,cost=shopPrice(state,100),button=$('buy-plant-capacity');
 text('farm-capacity-status',`${capacity} max plants · ${expansions}/${limit} expansions purchased`);
 text('farm-capacity-hint',!unlocked?'Clear Night 10 to unlock +40 max plants per purchase.':maxed?'Your farm has all 200 extra plant spaces.':`Next capacity: ${capacity+40} plants. Shared by the team for this run.`);
 button.textContent=!unlocked?'Unlocks after Night 10':maxed?'Capacity maxed':`+40 max plants · ${cost} ◇`;
 button.disabled=!connected||state.phase!=='dusk'||!unlocked||maxed||state.candy<cost;
 button.setAttribute('aria-label',!unlocked?'Farm capacity unlocks after clearing Night 10':maxed?`Farm capacity fully upgraded to ${capacity} plants`:`Increase the farm's plant capacity from ${capacity} to ${capacity+40} for ${cost} candy`);
 for(const type of state.plantCollection){
  const level=state.plantLevels?.[type]||1,max=level>=(state.maxPlantLevel||5),cost=shopPrice(state,8*level);
  const row=el('div',null,'plant-upgrade-row'),description=el('div');row.dataset.plant=type;description.append(el('strong',`${config.types[type].name} · Lv ${level}`),el('small',`${plantUpgradeEffects[type]||'+65% damage and +8% base range per level.'} +35% health per level.`));
  const button=el('button',max?'Max level':`Lv ${level+1} · ${cost} ◇`,'hud-button');button.dataset.upgrade=type;button.disabled=!connected||max||state.candy<cost;button.setAttribute('aria-label',max?`${config.types[type].name} fully upgraded`:`Upgrade ${config.types[type].name} to level ${level+1} for ${cost} candy`);
  button.onclick=async()=>{button.disabled=true;await command({type:'upgrade-plant',plant:type});plantUpgradeKey='';renderPlantUpgrades();};row.append(plantCardImage(type),description,button);$('plant-upgrade-list').append(row);
 }
}
$('charms').className='deck-board';
const magicBoard=new DeckBoard($('charms'),{...boardOptions,readonly:true});
const resolvePanel=el('section',null,'night-resolve hidden');resolvePanel.id='night-resolve';resolvePanel.setAttribute('aria-label','Night Resolve');
resolvePanel.innerHTML='<div class="resolve-content"><small data-night></small><h2>Night Resolve</h2><div class="resolve-factors"><div><small>NIGHT SCORE</small><strong data-chips></strong></div><b>×</b><div><small>AMP</small><strong data-amp></strong></div></div><div class="resolve-total"><small>NIGHT TOTAL</small><strong data-total></strong></div><div class="resolve-bank"><small>RUN TOTAL</small><strong data-run></strong><span data-add></span></div><p data-next></p></div>';
$('game-stage').append(resolvePanel);const nightResolve=new NightResolve(resolvePanel,fmt,()=>effects.play('score',{priority:2}));
const unlock=el('div',null,'resolve-unlock');unlock.dataset.unlock='';unlock.hidden=true;unlock.setAttribute('role','status');const lanternUnlock=el('div',null,'resolve-unlock-card');lanternUnlock.append(plantCardImage('lantern'),el('strong','Lanternpod Unlocked!'));const feralUnlock=el('div',null,'resolve-unlock-card');feralUnlock.dataset.feralUnlock='';feralUnlock.append(cardImage('cats','feral'),el('strong','Feral Cat Unlocked!'),el('small','Free black cat · +2 Amp · Auto-equipped'));unlock.append(lanternUnlock,feralUnlock);resolvePanel.querySelector('.resolve-content').append(unlock);
const uproot=el('button','Uproot · 50% refund','hud-button');uproot.id='uproot';uproot.onclick=()=>command({type:'uproot',plot:selected});$('plot-actions').append(uproot);

const farmMeter=el('div',null,'farm-health-hud');farmMeter.innerHTML='<strong>Farm <span id="farm-health">100%</span></strong><small id="farm-status"></small>';$('game-stage').append(farmMeter);farmMeter.append(formula);
const cancelPlant=el('button','Cancel','hud-button hidden');cancelPlant.id='cancel-plant';cancelPlant.onclick=()=>{plantType=null;renderSelection();};$('plant-hud').append(cancelPlant);
const closeTarget=el('button','×','hud-button');closeTarget.id='close-target';closeTarget.setAttribute('aria-label','Close selected target');closeTarget.onclick=()=>{selected=selectedBuilding=null;renderSelection();};$('plot-actions').append(closeTarget);
const settings=el('button','⚙','hud-button');settings.id='settings-toggle';settings.setAttribute('aria-label','Settings');settings.setAttribute('aria-expanded','false');const tools=el('div',null,'settings-menu');tools.id='settings-menu';tools.classList.add('hidden');
for(const button of [...document.querySelector('.game-toolbar').children])if(['sound'].includes(button.id))tools.append(button);
document.querySelector('.farm-top').append($('mission'),farmMeter,$('open-charms'),$('fullscreen'));
tools.append($('restart-solo'));$('solo-tools').remove();$('game-stage').append(tools);document.querySelector('.farm-top').append(settings);settings.onclick=()=>{const open=tools.classList.contains('hidden');visible('settings-menu',open);settings.setAttribute('aria-expanded',String(open));};
const controlsMenu=new ControlsMenu(controls,id=>showDialog(id,{modal:true}),()=>{resetControls();if(config)renderSelection();menus?.renderControls();syncControlLabels();});
const controlsButton=el('button','Controls','hud-button');controlsButton.id='open-controls';controlsButton.onclick=()=>controlsMenu.open();tools.prepend(controlsButton);
const shopSettings=el('button','⚙','hud-button');shopSettings.id='shop-settings';shopSettings.setAttribute('aria-label','Control settings');shopSettings.title='Control settings';shopSettings.onclick=()=>controlsMenu.open();$('shop-fullscreen').before(shopSettings);
window.addEventListener('resize',resetControls);
window.addEventListener('offline',()=>{if(!offlineRuntime&&state){connected=false;resetControls();visible('connection',true);renderUI();}});
$('create').onclick=()=>join();$('practice').onclick=()=>join(true);$('join-form').onsubmit=e=>{e.preventDefault();join(false,$('room-code').value.trim().toUpperCase());};
$('name').value=store.get('pumpkin-name')||'';
document.querySelectorAll('.skin').forEach(b=>b.onclick=()=>{skin=b.dataset.skin;document.querySelectorAll('.skin').forEach(q=>{q.classList.toggle('active',q===b);q.setAttribute('aria-pressed',String(q===b));});});
$('begin-night').onclick=()=>state?.phase==='retry'?startNewRun():command({type:'begin-night'});$('restart-solo').onclick=async()=>{if(await command({type:'restart-run'}))visible('settings-menu',false);};
$('ready').onclick=()=>command({type:'ready',ready:!me()?.ready});$('start').onclick=()=>command({type:'start'});$('rematch').onclick=startNewRun;$('continue-unranked').onclick=()=>chooseRun('continue-unranked');$('retry-new-run').onclick=()=>chooseRun('rematch');
$('leave').onclick=async()=>{if(active()&&!state.practice&&!confirm('Leave this watch? Your friends can keep protecting the farm.'))return;try{await api('leave');clearRoom();}catch(e){toast(e.message);}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(state.code);toast('Room code copied. Share the server’s Wi-Fi address too.');}catch{toast(`Room code: ${state.code}`);}};
menus=new GameMenus(id=>showDialog(id,{modal:true}),store,controls);
document.querySelectorAll('.dialog-close,.dialog-close-button').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('vote-minimize').onclick=()=>{$('charm-menu').append($('vote-panel'));$('vote-panel').classList.add('embedded-vote');visible('charm-menu',false);$('open-charms').setAttribute('aria-expanded','false');};$('result-close').onclick=()=>$('result-dialog').close();
function soundLabel() { $('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'Mute music and sound effects':'Enable music and sound effects');$('sound').querySelector('span').textContent=sound?'Sound on':'Sound off'; }
$('sound').title='Toggle music and sound effects';
soundLabel();
$('sound').onclick=()=>{
 try {
  if(!nativeAudio)audio ||= new (window.AudioContext||window.webkitAudioContext)();
  music.attach(audio);const loaded=effects.attach(audio);
  sound=!sound;music.setEnabled(sound);effects.setEnabled(sound);soundLabel();
  if(!sound&&store.get('pumpkin-test-sound')===token)store.set('pumpkin-test-sound',null);
  if(sound)Promise.all([audio?.resume(),loaded]).then(()=>{if(sound)effects.play('click',{priority:1});}).catch(()=>{sound=false;music.setEnabled(false);effects.setEnabled(false);soundLabel();toast('Sound is unavailable in this browser.');});
 }catch{sound=false;music.setEnabled(false);effects.setEnabled(false);soundLabel();toast('Sound is unavailable in this browser.');}
};
// Touch pointerdown runs before Chrome grants activation; recover on the
// completed tap/click so interrupted music can use that playback permission.
document.addEventListener('keydown',()=>{music.unlock();effects.unlock();});
document.addEventListener('click',e=>{
 music.unlock();effects.unlock();
 const button=e.target.closest?.('button');
 if(button&&!button.disabled&&button.matches('.skin,.dialog-close,.dialog-close-button,#help,#copy,#settings-toggle,#open-charms,#fullscreen,#shop-fullscreen,#home-screen-help,#result-close,#vote-minimize'))effects.play('click',{priority:1});
});
document.addEventListener('visibilitychange',()=>{music.setVisible(!document.hidden);effects.setVisible(!document.hidden);});
window.addEventListener('pagehide',()=>{music.setPageActive(false);effects.setPageActive(false);});
window.addEventListener('pageshow',()=>{music.setPageActive(true);music.setVisible(!document.hidden);effects.setPageActive(true);effects.setVisible(!document.hidden);});
const gameColumn=document.querySelector('.play-column');
const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standaloneMedia=matchMedia('(display-mode: standalone)'),fullscreenMedia=matchMedia('(display-mode: fullscreen)');
const standalone=()=>navigator.standalone===true||standaloneMedia.matches||fullscreenMedia.matches&&!document.fullscreenElement;
const homeScreenHelp=el('button','Hide Safari bars','quiet hidden');homeScreenHelp.id='home-screen-help';
$('help').before(homeScreenHelp);
const homeScreenDialog=el('dialog');homeScreenDialog.id='home-screen-dialog';homeScreenDialog.setAttribute('aria-labelledby','home-screen-title');
homeScreenDialog.innerHTML='<button class="dialog-close" aria-label="Close Home Screen instructions">×</button><div class="eyebrow">MORE ROOM FOR YOUR PATCH</div><h2 id="home-screen-title">Play without Safari’s bars</h2><p>The expanded game still sits inside Safari. Open Pumpkin Watch from your Home Screen to remove the address and tab bars.</p><ol><li>In Safari, tap <strong>Share</strong> (you may need to open the <strong>More</strong> menu first).</li><li>Choose <strong>Add to Home Screen</strong>. Keep <strong>Open as Web App</strong> on if that option appears, then tap <strong>Add</strong>.</li><li>Open <strong>Pumpkin Watch</strong> from its new Home Screen icon.</li></ol><p>Add it before starting a run: the Home Screen app opens separately from your Safari session. An internet connection is still needed.</p><button class="button primary dialog-close-button">Got it</button>';
gameColumn.append(homeScreenDialog);homeScreenHelp.onclick=()=>showDialog('home-screen-dialog');
homeScreenDialog.querySelectorAll('button').forEach(button=>button.onclick=()=>homeScreenDialog.close());
let homeScreenHintShown=false;
let fullscreenBusy=false;
function syncFullscreen(){
 const expanded=document.fullscreenElement===gameColumn||gameColumn.classList.contains('fullscreen-mode');
 $('fullscreen').setAttribute('aria-pressed',String(expanded));
 $('fullscreen').setAttribute('aria-label',expanded?'Exit full screen':'Full screen');
 const shortcut=controls.label('fullscreen');
 $('fullscreen').title=(expanded?'Exit full screen':'Full screen')+(shortcut?` (${shortcut}${expanded?' or Esc':''})`:'');
 $('fullscreen').querySelector('span').textContent=expanded?'Exit full screen':'Full screen';
 document.body.classList.toggle('game-expanded',expanded);
 $('shop-fullscreen').setAttribute('aria-label',expanded?'Exit full screen':'Full screen');
 $('shop-fullscreen').title=expanded?'Exit full screen':'Full screen';
 document.body.classList.toggle('standalone-app',standalone());
 homeScreenHelp.classList.toggle('hidden',!appleMobile||standalone());
}
async function toggleFullscreen(){
 if(fullscreenBusy)return;fullscreenBusy=true;
 hideCardDetails();
 try{
  if(document.fullscreenElement===gameColumn)await document.exitFullscreen();
  else if(gameColumn.classList.contains('fullscreen-mode'))gameColumn.classList.remove('fullscreen-mode');
  else {
   try{if(!gameColumn.requestFullscreen||!document.fullscreenEnabled)throw new Error('Use panel expansion');await gameColumn.requestFullscreen();}
   catch{
    gameColumn.classList.add('fullscreen-mode');
    if(appleMobile&&!standalone()&&!homeScreenHintShown){homeScreenHintShown=true;showDialog('home-screen-dialog');}
   }
  }
 }finally{fullscreenBusy=false;syncFullscreen();if(!document.querySelector('dialog[open]'))$('farm').focus({preventScroll:true});}
}
$('fullscreen').onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',syncFullscreen);
standaloneMedia.addEventListener('change',syncFullscreen);fullscreenMedia.addEventListener('change',syncFullscreen);
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&gameColumn.classList.contains('fullscreen-mode')){gameColumn.classList.remove('fullscreen-mode');syncFullscreen();}
});
function syncControlLabels(){
 syncFullscreen();
 const center=controls.label('center');$('recenter').title=`Center on character${center?` (${center})`:''}`;
 const movement=['up','left','down','right'].map(action=>controls.label(action)||'Unassigned').join(' · ');
 document.querySelector('.control-note>span').textContent=`${movement} move`;
 $('farm').setAttribute('aria-label',`Farm. Movement: ${movement}, or use the touch joystick. Tap or click to attack. Choose Plants to build.`);
}
syncControlLabels();
$('farm').addEventListener('wheel',e=>{e.preventDefault();camera.zoom=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,camera.zoom*Math.exp(e.deltaY*.001)));},{passive:false});
$('farm').addEventListener('auxclick',e=>e.preventDefault());
window.addEventListener('keydown',e=>{if(editingControl(e.target)||document.querySelector('dialog[open]'))return;if(e.key==='Escape'){plantType=null;selected=selectedBuilding=null;renderSelection();visible('settings-menu',false);settings.setAttribute('aria-expanded','false');}});
$('farm').addEventListener('contextmenu',e=>e.preventDefault());
function farmAction(e){
  if(!active()||!connected||me()?.ghost>0||document.querySelector('dialog[open]'))return;
  const point=screenToWorld(camera,$('farm').getBoundingClientRect(),e.clientX,e.clientY);
  /* Previous select-card / ground-placement flow, retained for a possible revert.
  if(e.button===0&&plantType){
    command({type:'build',x:point.x,y:point.y,build:plantType});plantType=null;return;
  }
  */
  if(e.button===0){command({type:'attack',x:point.x,y:point.y},true);return;}
  const target={x:point.x,y:point.y};const seq=motion.setInput(0,0,target);command({type:'move',...target,seq,run:state.run});
}
bossHUD=new BossHUD($('game-stage'),()=>{const p=me();if(!p)return;const target=state.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]||{x:p.x,y:p.y-80};command({type:'attack',x:target.x,y:target.y});},()=>$('settings-toggle').click());
const rotationHint=el('div',null,'cannon-rotation hidden');rotationHint.id='cannon-rotation';rotationHint.setAttribute('aria-hidden','true');rotationHint.innerHTML='<span>↻</span><i></i>';$('game-stage').append(rotationHint);
function cannonCenter(plot){const r=$('farm').getBoundingClientRect(),scale=r.width/camera.viewWidth;return{x:r.left+r.width/2+(plot.x-camera.x)*scale,y:r.top+r.height/2+(plot.y-camera.y)*scale};}
function cannonAt(e){
 if(state?.encounter)return null;
 if(!active()||!connected||me()?.ghost>0||document.querySelector('dialog[open]'))return null;
 const scale=$('farm').getBoundingClientRect().width/camera.viewWidth;
 return state.plots.filter(p=>p.tower?.type==='cannon'&&!p.tower.dormant).map(p=>{const c=cannonCenter(p);return{p,d:Math.hypot(e.clientX-c.x,e.clientY-(c.y-10*scale))};}).filter(v=>v.d<=Math.max(18,24*scale)).sort((a,b)=>a.d-b.d)[0]?.p;
}
let queuedTurn=null,turnSending=false,lastTurnSent=0;
async function sendCannonTurn(){
 if(turnSending)return;turnSending=true;
 try{while(queuedTurn){const turn=queuedTurn;queuedTurn=null;await command({type:'rotate-cannon',...turn},true);}}finally{turnSending=false;}
}
function queueCannonTurn(){if(!cannonRotation.active)return;queuedTurn={plot:cannonRotation.plot.id,angle:cannonRotation.angle};lastTurnSent=performance.now();sendCannonTurn();}
function drawCannonRotation(now){
 const plot=cannonRotation.plot&&state?.plots.find(p=>p.id===cannonRotation.plot.id);
 if(!active()||!connected||me()?.ghost>0||!plot?.tower||plot.tower.dormant)cannonRotation.reset();
 const held=cannonRotation.hold(now);visible('cannon-rotation',held);
 if(!held)return;if(farmTouches.points.size)farmTouches.suppressTap();
 const c=cannonCenter(plot),r=$('game-stage').getBoundingClientRect();rotationHint.style.left=`${c.x-r.left}px`;rotationHint.style.top=`${c.y-r.top}px`;rotationHint.style.setProperty('--cannon-angle',`${cannonRotation.angle}rad`);
}
$('farm').addEventListener('pointerdown',e=>{
 if(![0,1,2].includes(e.button))return;e.preventDefault();$('farm').focus({preventScroll:true});
 if(e.pointerType==='touch'){
  farmTouches.down(e.pointerId,e.clientX,e.clientY);$('farm').setPointerCapture(e.pointerId);
  if(farmTouches.gesturing){cannonRotation.reset();drag=null;$('farm').classList.add('dragging');}
  else {const cannon=cannonAt(e);if(cannon)cannonRotation.down(cannon,e.pointerId,e.clientX,e.clientY,cannonCenter(cannon));}
  return;
 }
 if(e.button===1){cannonRotation.reset();drag={id:e.pointerId,x:e.clientX,y:e.clientY};camera.following=false;camera.panX=camera.x;camera.panY=camera.y;$('farm').setPointerCapture(e.pointerId);$('farm').classList.add('dragging');return;}
 if(e.button===0){const cannon=cannonAt(e);if(cannon){cannonRotation.down(cannon,e.pointerId,e.clientX,e.clientY,cannonCenter(cannon));$('farm').setPointerCapture(e.pointerId);return;}}
 if(e.button===2&&active()&&connected&&me()?.ghost<=0&&!document.querySelector('dialog[open]')){
  rightSteer={id:e.pointerId,x:e.clientX,y:e.clientY};$('farm').setPointerCapture(e.pointerId);
 }
 farmAction(e);
});
$('farm').addEventListener('pointermove',e=>{
 pointerWorld=screenToWorld(camera,$('farm').getBoundingClientRect(),e.clientX,e.clientY);
 if(rightSteer?.id===e.pointerId){
  if(!(e.buttons&2)){rightSteer=null;return;}
  rightSteer.x=e.clientX;rightSteer.y=e.clientY;return;
 }
 if(cannonRotation.pointerId===e.pointerId){
  const rotating=cannonRotation.move(e.pointerId,e.clientX,e.clientY,cannonCenter(cannonRotation.plot));
  if(rotating){if(farmTouches.points.size)farmTouches.suppressTap();if(performance.now()-lastTurnSent>=80)queueCannonTurn();return;}
 }
 if(e.pointerType==='touch'){const change=farmTouches.move(e.pointerId,e.clientX,e.clientY);if(change){$('farm').classList.add('dragging');applyCameraGesture(camera,$('farm').getBoundingClientRect(),change.before,change.after);return;}if(farmTouches.gesturing)return;}
 if(!drag||drag.id!==e.pointerId)return;panCamera(camera,$('farm').getBoundingClientRect(),e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('farm').addEventListener(event,e=>{
 if(cannonRotation.pointerId===e.pointerId){
  const tap=event==='pointerup'&&cannonRotation.tap(e.pointerId,e.clientX,e.clientY);
  if(cannonRotation.active){if(farmTouches.points.size)farmTouches.suppressTap();queueCannonTurn();}
  cannonRotation.reset();visible('cannon-rotation',false);
  if(e.pointerType!=='touch'&&tap)farmAction({clientX:e.clientX,clientY:e.clientY,button:0});
 }
 if(e.pointerType==='touch'){const tap=farmTouches.up(e.pointerId,e.clientX,e.clientY,event!=='pointerup');if(tap)farmAction({clientX:e.clientX,clientY:e.clientY,button:0});}
 if(rightSteer?.id===e.pointerId)rightSteer=null;
 if(drag?.id===e.pointerId)drag=null;
 if(!drag&&!farmTouches.gesturing)$('farm').classList.remove('dragging');
 if(event!=='lostpointercapture'&&$('farm').hasPointerCapture(e.pointerId))$('farm').releasePointerCapture(e.pointerId);
});
const stick=$('joystick');
function moveStick(e){const r=stick.getBoundingClientRect(),input=joystickInput(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2,r.width);joystick.x=input.x;joystick.y=input.y;$('joystick-knob').style.transform=`translate(calc(-50% + ${input.knobX}px),calc(-50% + ${input.knobY}px))`;}
stick.onpointerdown=e=>{if(joystick.id!==null||!active()||document.querySelector('dialog[open]'))return;e.preventDefault();joystick.id=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);};
stick.onpointermove=e=>{if(e.pointerId===joystick.id){e.preventDefault();moveStick(e);}};
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(e.pointerId!==joystick.id)return;joystick.id=null;joystick.x=joystick.y=0;$('joystick-knob').style.transform='translate(-50%,-50%)';});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey){keys.clear();return;}
 if(editingControl(e.target)||document.querySelector('dialog[open]')||e.isComposing)return;
 if(['Space','Enter'].includes(e.code)&&e.target.closest?.('button,a'))return;
 const action=controls.actionFor(e.code);if(!action)return;
 if(action==='fullscreen'){e.preventDefault();if(!e.repeat)toggleFullscreen();return;}
 if(action==='center'){if(state){e.preventDefault();centerCamera(camera,me());}return;}
 if(!active()||!connected||me()?.ghost>0)return;
 e.preventDefault();keys.add(e.code);
 if(!e.repeat&&action==='attack')command({type:'attack',x:pointerWorld.x,y:pointerWorld.y},true);
 if(!e.repeat&&action.startsWith('plant'))$('build-grid').querySelector(`[data-type="${availablePlants()[Number(action.slice(5))-1]}"]`)?.click();
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',resetControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetControls();});
document.addEventListener('focusin',e=>{if(editingControl(e.target))resetControls();});
function readInput(){
 const blocked=editingControl(document.activeElement)||!!(state?.phase==='dusk'&&state.wave>0)||!active()||!connected||me()?.ghost>0||document.hidden||!!document.querySelector('dialog[open]');
 const x=blocked?0:joystick.x||Number(controls.held('right',keys))-Number(controls.held('left',keys));
 const y=blocked?0:joystick.y||Number(controls.held('down',keys))-Number(controls.held('up',keys));
 const target=blocked||x||y?null:rightSteer?screenToWorld(camera,$('farm').getBoundingClientRect(),rightSteer.x,rightSteer.y):motion.input.target;
 motion.setInput(x,y,target);
 return rightSteer&&target?{type:'move',...target,seq:motion.seq}:{type:'input',x,y,seq:motion.seq,...(blocked?{stop:true}:{})};
}
let sentInput='',lastInputSent=0;
async function sendInput(){
 if(!active()||!connected||inputBusy)return;
 const data=readInput(),key=JSON.stringify(data),now=performance.now();
 if(now-lastInputSent<50||key===sentInput&&now-lastInputSent<200)return;
 inputBusy=true;lastInputSent=now;sentInput=key;try{if(!await command({...data,run:state.run},true,{timeout:INPUT_TIMEOUT_MS}))sentInput='';}finally{inputBusy=false;}
}
setInterval(sendInput,50);

let lastFrame=0, sentState=null, gdxStarted=false;
const previewState={code:'preview',elapsed:0,plots:Array.from({length:12},(_,id)=>{const facing=id<8?id*Math.PI/4:Math.PI/4+(id-8)*Math.PI/2,r=id<8?300:170;return {id,x:900+r*Math.cos(facing),y:700+r*Math.sin(facing),facing,tower:null};}),players:[],enemies:[],drops:[],projectiles:[],effects:[]};
const engineLoading=el('div','Waking the little pumpkins...','engine-loading');$('game-stage').append(engineLoading);
previewState.players=[{id:'preview1',name:'You',skin:'pumpkin',x:1000,y:700,hp:100,connected:true},{id:'preview2',name:'A friend',skin:'scarecrow',x:817,y:744,hp:100,connected:true}];previewState.plots.forEach((p,i)=>{const types=['cannon','lantern','cannon','fence','cannon',null,'cannon','fence','flower',null,'flower','lantern'];if(types[i])p.tower={type:types[i],level:1,hp:150,maxHp:150};});
const gdxHost=document.createElement('div');gdxHost.id='gdx-host';$('game-stage').prepend(gdxHost);
const playerNames=el('div',null,'player-names');playerNames.id='player-names';$('game-stage').append(playerNames);
let farmRect=$('farm').getBoundingClientRect();new ResizeObserver(()=>{farmRect=$('farm').getBoundingClientRect();}).observe($('game-stage'));
const engineScript=document.createElement('script');engineScript.src='./pumpkin/pumpkin.nocache.js';document.body.append(engineScript);
engineScript.onerror=()=>toast('The game engine could not load. Refresh to retry.');
function animate(t){
 nightResolve.draw(t);readInput();motion.advance(t);sendInput();
 if(t-lastFrame>=0){const canvas=$('farm'),r=farmRect;if(r.width>0&&r.height>0){

  camera.viewWidth=Math.min((r.width<600?650:1000)*camera.zoom,WORLD.width,WORLD.height*r.width/r.height);camera.viewHeight=camera.viewWidth*r.height/r.width;
  if(!camera.following)advanceCamera(camera,Math.max(0,(t-lastFrame)/1000));
  else if(motion.ready&&state&&state.phase!=='lobby'){camera.x=motion.x;camera.y=motion.y;}
  else centerCamera(camera,null);
  constrainCamera(camera);drawCannonRotation(t);tutorial.draw(camera,r);
  if(state?.encounter&&state.phase==='wave')frameArena(camera,state.encounter,r.width,r.height);
  canvas.dataset.cameraX=camera.x.toFixed(2);canvas.dataset.cameraY=camera.y.toFixed(2);canvas.dataset.viewWidth=camera.viewWidth;canvas.dataset.following=String(camera.following);
  text('camera-mode',camera.following?'Following you':'Free camera');$('recenter').setAttribute('aria-pressed',String(camera.following));
  /* Placement preview / hitbox retained for a possible revert:
  window.pumpkinFrame={x:camera.x,y:camera.y,w:camera.viewWidth,h:camera.viewHeight,selected:selected??-1,following:camera.following,localX:motion.x,localY:motion.y,predict:motion.ready&&!!active()&&connected&&!(state.phase==='dusk'&&state.wave>0),planting:!!plantType,px:pointerWorld.x,py:pointerWorld.y,valid:!!me()&&(plantType==='lantern'&&state.lanternUnlocked||(state.plantZones||[]).some(l=>Math.hypot(pointerWorld.x-l.x,pointerWorld.y-l.y)<=l.radius))&&pointerWorld.x>=40&&pointerWorld.x<=2760&&pointerWorld.y>=40&&pointerWorld.y<=2160&&Math.hypot(pointerWorld.x-me().x,pointerWorld.y-me().y)<=88&&!state.plots.some(p=>p.tower&&Math.hypot(p.x-pointerWorld.x,p.y-pointerWorld.y)<48)&&clearOfTrees(pointerWorld,20,state.trees)&&!state.structures.some(b=>Math.hypot(b.x-pointerWorld.x,b.y-pointerWorld.y)<b.radius+(plantType==='hammervine'?18:24))};
  */
  window.pumpkinFrame={x:camera.x,y:camera.y,w:camera.viewWidth,h:camera.viewHeight,selected:cannonRotation.active?cannonRotation.plot.id:-1,turnAngle:cannonRotation.active?cannonRotation.angle:null,following:camera.following&&!state?.encounter,localX:motion.x,localY:motion.y,predict:motion.ready&&!!active()&&connected,planting:false,valid:false};

  if(window.pumpkinReceive){const display=state&&state.phase!=='lobby'?state:previewState;if(display!==sentState){window.pumpkinReceive(display===state?stateJson:JSON.stringify(display),myId||'');sentState=display;}gdxStarted=true;engineLoading.remove();}
  if(!gdxStarted&&t>20000&&!window.pumpkinGdxReady)text('camera-mode','Loading game engine...');
 }lastFrame=t;}
}
persistence=new RunPersistence({api,enter,clearRoom,getState:()=>state,getPlayerId:()=>myId,toast,openDialog:showDialog,format:fmt});
new BandwidthPanel({openDialog:showDialog,getState:()=>state});
async function init(){try{if(offlineRuntime){config=await offlineRuntime.config();offlineRuntime.installUI({enter,toast});}else{const r=await fetch('./api/config');if(!r.ok)throw new Error('Could not reach the game server.');config=await r.json();}previewState.trees=config.trees;makeCards();drawMascots($('mascots'));renderUI();window.pumpkinAnimate=animate;if(token){try{
  enter(await api('resume'));
  if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&store.get('pumpkin-test-sound')===token){
    music.update(state,camera,performance.now(),connected);$('sound').click();
  }
}catch(e){if(e.status===401)clearRoom();toast(e.message);}}}catch(e){toast(`${e.message} Refresh to try again.`);$('create').disabled=$('practice').disabled=true;}}
init();
