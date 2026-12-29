const DESKTOP_CONTROLS=[
 ['Move','WASD / Arrow keys'],['Walk toward the cursor','Hold right click + move the mouse'],['Attack','Left click'],
 ['Plant at your feet','Click a plant card / its numbered key'],['Rotate a cannon','Hold it, then drag around it'],
 ['Zoom','Mouse wheel'],['Pan camera','Middle mouse + drag'],['Follow your character','Space / Center button'],
 ['Fullscreen','F / Fullscreen button'],['Card description','Hover over a shop card'],['Buy / equip cards','Drag to a matching slot or row']
];
const MOBILE_CONTROLS=[
 ['Move','Drag the joystick'],['Attack','Tap the farm'],['Plant at your feet','Tap a plant card'],
 ['Rotate a cannon','Hold it, then drag around it'],['Zoom','Pinch with two fingers'],
 ['Pan camera','Hold one finger, then drag'],['Follow your character','Tap the Center button'],
 ['Card description','Tap a shop card; tap again or elsewhere to hide'],['Buy / equip cards','Drag to a matching slot or row']
];

export class GameMenus {
 constructor(openDialog,store,controls){
  this.openDialog=openDialog;this.store=store;this.controls=controls;this.thanked=new Set();this.previous=null;
  this.touch=matchMedia('(pointer: coarse)');
  document.getElementById('help').onclick=()=>{this.renderControls();openDialog('help-dialog');};
  document.getElementById('changelog').onclick=()=>openDialog('changelog-dialog');
  document.getElementById('credits').onclick=()=>openDialog('credits-dialog');
  document.getElementById('keep-run-going').onclick=()=>document.getElementById('thank-you-dialog').close();
  this.touch.addEventListener('change',()=>this.renderControls());this.renderControls();
  const details=document.createElement('details');details.className='how-details';details.id='how-details';
  details.innerHTML='<summary>Details</summary><p>Plants guard your farm. Monsters try to destroy it.</p><h3>Plants</h3><dl>'+[
   ['Moonflower','Grows moonseeds.'],['Pumpkin Cannon','Fires a wide fan; rotate to aim.'],['Popcorn','Fires in every direction.'],
   ['Bramble','Blocks and hurts ground monsters.'],['Stranglevine','Roots ground monsters and bats.'],['Spore Mushroom','Poisons nearby monsters; lights ghosts.'],
   ['Lanternpod','Expands light and planting space.'],['Candlepod','Boosts nearby light.'],['Hammervine','Briefly repairs buildings.'],
   ['Ectofungus','Lures ghosts.'],['Aggro-shroom','Turns a monster against its friends.'],['Gravetomb','Defeats one ground monster.']
  ].map(([name,description])=>`<div><dt>${name}</dt><dd>${description}</dd></div>`).join('')+'</dl><h3>Monsters</h3><dl>'+[
   ['Skeletons','Walk toward your farm; armor makes them tougher.'],['Bats','Fly over obstacles; vines can catch them.'],
   ['Ghosts','Pass through obstacles. Fight them in light with Seed Burst, popcorn or spores.'],['Zombies','Hunt plants and crush them as they rise. Invulnerable until fully above ground.'],
   ['Skeleton King','Dodge bones and collect maze moonseeds.']
  ].map(([name,description])=>`<div><dt>${name}</dt><dd>${description}</dd></div>`).join('')+'</dl>';
  document.getElementById('control-list').after(details);
 }
 renderControls(){
  const mobile=this.touch.matches,root=document.getElementById('control-list');root.replaceChildren();
  document.getElementById('controls-device').textContent=mobile?'Mobile controls':'Desktop controls';
  const bindings=this.controls;
  const custom=bindings?{'Move':['up','left','down','right'].map(a=>bindings.label(a)||'Unassigned').join(' · '),'Attack':`Left click${bindings.label('attack')?` / ${bindings.label('attack')}`:''}`,'Plant at your feet':'Click a plant card / its assigned key','Follow your character':`${bindings.label('center')?bindings.label('center')+' / ':''}Center button`,'Fullscreen':`${bindings.label('fullscreen')?bindings.label('fullscreen')+' / ':''}Fullscreen button`}:{};
  for(const [action,input] of mobile?MOBILE_CONTROLS:DESKTOP_CONTROLS.map(([action,input])=>[action,custom[action]||input])){
   const row=document.createElement('div'),label=document.createElement('dt'),value=document.createElement('dd');
   label.textContent=action;value.textContent=input;row.append(label,value);root.append(row);
  }
 }
 receive(state){
  const previous=this.previous;this.previous=state;
  const dialog=document.getElementById('thank-you-dialog');
  if(state?.phase!=='dusk'){if(dialog.open)dialog.close();return;}
  const justCleared=previous?.runId===state.runId&&previous.phase==='resolve'&&!previous.endReason&&!previous.retryPending;
  if(state.wave!==10||state.clearedNights!==10||state.loadedFromSave&&!justCleared)return;
  const key=`pumpkin-thank-you:${state.runId}`;
  if(this.thanked.has(key)||this.store.get(key))return;
  this.thanked.add(key);this.store.set(key,'1');this.openDialog('thank-you-dialog');
 }
}
