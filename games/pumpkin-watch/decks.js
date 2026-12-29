import {shopPrice} from './shop-price.js';
import {cardImage,plantCardImage,upgradeCardImage} from './card-art.js';
import {cardMotion} from './card-motion.js';
import {bindCardDetails,hideCardDetails,consumeTouchClick,CARD_TOUCH_SLOP} from './card-details.js';
const upgrades=[
  {id:'candycorn',name:'Candycorn',field:'attackLevel',offset:1,effect:'+45% attack damage per level'},
  {id:'hotchocolate',name:'Hot Chocolate',field:'attackSpeedLevel',effect:'+15% attack speed per level'},
  {id:'overalls',name:'Overalls',field:'healthLevel',effect:'+25 max health per level'},
  {id:'boots',name:'Boots',field:'speedLevel',effect:'+10% base movement speed per level'},
  {id:'magnet',name:'Magnet',field:'magnetLevel',effect:'+60 moonseed attraction range per level'}
];
const node=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text!=null)n.textContent=text;return n;};
const copies=counts=>Object.entries(counts||{}).flatMap(([id,n])=>Array(n).fill(id));

/** A bounded deck board: one tile per available type, with counts for duplicate copies. */
export class DeckBoard {
  constructor(root,{getState,getConfig,getPlayer,command,descriptions,connected,shop=false,readonly=false,upgradePlants}){
    Object.assign(this,{root,getState,getConfig,getPlayer,command,descriptions,connected,shop,readonly,upgradePlants});
    this.key='';this.drag=null;this.selected=null;this.pending=false;
    this.root.addEventListener('keydown',e=>{if(e.key==='Escape'){this.selected=null;this.cancel();}});
  }
  state(){return this.getState();}
  plantSlots(){return this.state().plantSlots||4;}
  active(kind){const s=this.state();return kind==='plants'?[...Array.from({length:this.plantSlots()},(_,i)=>s.loadout[i]||null),s.lanternUnlocked?this.getPlayer()?.wildcard:null]:kind==='magic'?[...(this.getPlayer()?.magicCards||[''])]:[...(s.cardSlots?.cats||copies(s.cats))];}
  owned(kind){const s=this.state();return kind==='plants'?Object.fromEntries((s.plantCollection||[]).filter(id=>id!=='lantern'||s.lanternUnlocked).map(id=>[id,1])):kind==='magic'?this.getPlayer()?.magicCollection:s.catCollection;}
  info(kind,id){const c=this.getConfig();return kind==='plants'?{...c.types[id],description:this.descriptions[id],icon:'♧'}:(kind==='magic'?c.charms:c.cats).find(c=>c.id===id);}
  editable(kind,index){const s=this.state();return !this.readonly&&this.connected()&&s.phase==='dusk'&&s.wave>0&&(kind!=='plants'||index!==this.plantSlots()||s.lanternUnlocked);}
  card(kind,id,count=0,owned=false){
    const c=this.info(kind,id),card=node('button','deck-card illustrated-card');card.type='button';card.dataset.card=id;card.dataset.kind=kind;card.title=`${c.name} · ${c.description}`;card.setAttribute('aria-label',`${c.name}${count>1?`, ${count} available`:''}. ${c.description}`);
    card.append(kind==='plants'?plantCardImage(id):cardImage(kind,id));
    card.append(node('span','card-name',c.name));if(count>1)card.append(node('b','card-count',`×${count}`));
    const motion=cardMotion(card);if(this.landing===id)motion.bump();
    bindCardDetails(card,()=>({...c,hint:card.dataset.hint||'Drag to equip or store. Space picks up an owned card for keyboard movement.'}),{allowTouch:kind!=='plants'||!owned});return card;
  }
  render(){
    if(this.drag||this.pending||this.pointerActive)return;
    const s=this.state(),p=this.getPlayer();if(!s)return;
    const key=JSON.stringify([s.code,s.run,s.phase,s.loadout,s.plantSlots,s.cardSlots,p?.magicCards,p?.magicCollection,p?.magicOptions,p?.tarotSlots,s.players?.map(p=>[p.id,p.name,p.magicCards,p.magicCollection]),s.cats,s.catCollection,s.plantCollection,s.plantOffers,s.catOffers,s.candy,s.shopDiscount,s.lanternUnlocked,s.host,p?.wildcard,p?.attackLevel,p?.attackSpeedLevel,p?.healthLevel,p?.speedLevel,p?.magnetLevel,p?.prestigedUpgrades,this.connected()]);
    if(key===this.key)return;this.key=key;this.selected=null;this.root.replaceChildren();this.root.classList.toggle('shop-board',this.shop);
    const layout=node('div',this.shop?'shop-layout':'loadout-layout'),loadout=node('section','loadout-panel');layout.append(loadout);this.root.append(layout);
    const heading=node('div','panel-heading');heading.append(node('h2','','Active loadout'),node('small','','Your tarot · effects for tonight'));loadout.append(heading);
    const decks=node('div','deck-columns');loadout.append(decks);
    for(const [kind,title,max] of [['plants','Plants',this.plantSlots()+1],['magic','Your tarot',p?.tarotSlots||1],['cats','Black Cats',5]]){
      const section=node('section',`deck-section deck-${kind}`);section.dataset.deck=kind;decks.append(section);
      const active=this.active(kind),owned=this.owned(kind),header=node('div','deck-heading');header.append(node('h3','',title),node('small','',kind==='plants'?'Plants + your wildcard':`${active.filter(Boolean).length}/${max} · ${kind==='magic'?'one night':'equipped'}`));section.append(header);
      if(kind==='plants'&&this.shop&&this.upgradePlants){const upgrade=node('button','shop-action plant-upgrades','Upgrade plants');upgrade.id='plant-upgrades';upgrade.onclick=this.upgradePlants;header.append(upgrade);}
      if(kind==='magic'&&this.shop){const slot=node('button','shop-action buy-tarot-slot',max>=3?'3 slots unlocked':`+ Slot · ${shopPrice(s,40)} ◇`);slot.disabled=max>=3||s.candy<shopPrice(s,40)||!this.connected();slot.setAttribute('aria-label',`Buy your next tarot slot for ${shopPrice(s,40)} candy, maximum three`);slot.onclick=()=>this.purchase({type:'buy-tarot-slot'});header.append(slot);}
      const trays=node('div','deck-trays'),slots=node('div','deck-slots');slots.style.setProperty('--slots',max);trays.append(slots);section.append(trays);
      for(let index=0;index<max;index++){
        const id=active[index],slot=node('div','deck-slot');slot.dataset.kind=kind;slot.dataset.slot=index;slot.setAttribute('aria-label',kind==='plants'&&index===this.plantSlots()?'Your wildcard':`${title} slot ${index+1}`);
        if(kind==='plants'&&index===this.plantSlots())slot.classList.add('wildcard-slot');
        const editable=this.editable(kind,index);slot.classList.toggle('locked-slot',!editable);
        if(id){const card=this.card(kind,id,0,true);slot.append(card);if(editable)this.source(card,{kind,id,index,from:'active'});else card.dataset.hint='Equipped for your watch.';}
        else {const empty=node('button','empty-slot',kind==='plants'&&index===this.plantSlots()&&!s.lanternUnlocked?'Night 2':'+');empty.type='button';empty.disabled=!editable;empty.setAttribute('aria-label',slot.getAttribute('aria-label'));slot.append(empty);}
        slot.append(node('span','slot-number',kind==='plants'&&index===this.plantSlots()?'W':index+1));
        if(editable)this.target(slot,{kind,index,to:'active'});slots.append(slot);
      }
      const reserve=node('div','deck-reserve'),available=node('div','deck-available');available.dataset.kind=kind;available.setAttribute('aria-label',`Available ${title}`);reserve.append(node('small','available-label','AVAILABLE'),available);trays.append(reserve);
      if(this.editable(kind,0)||kind==='plants'&&this.editable(kind,this.plantSlots()))this.target(reserve,{kind,to:'available'});
      let count=0;
      for(const [id,n] of Object.entries(owned||{})){
        const remaining=kind==='plants'?(active.includes(id)?0:n):n-active.filter(v=>v===id).length;if(remaining<=0)continue;
        const card=this.card(kind,id,remaining,true);
        if(this.editable(kind,0)||kind==='plants'&&this.editable(kind,this.plantSlots()))this.source(card,{kind,id,from:'available'});
        available.append(card);count++;
      }
      if(!count)available.append(node('span','empty-deck','Drop here to unequip'));
      if(kind==='magic'&&(s.players||[]).length>1){
        const team=node('div','team-tarot');team.append(node('h3','','Your tarot'));
        for(const teammate of s.players.filter(q=>q.id!==p?.id)){
          const row=node('div','team-tarot-player');row.dataset.player=teammate.id;row.append(node('strong','',teammate.name));
          const cards=node('div','team-tarot-cards');row.append(cards);
          for(const [id,n] of Object.entries(teammate.magicCollection||{})){
            const equipped=(teammate.magicCards||[]).filter(c=>c===id).length,card=this.card('magic',id,n);
            card.dataset.hint=`${teammate.name} · ${equipped} equipped / ${n} owned. Equipped effects benefit everyone.`;
            card.setAttribute('aria-label',`${teammate.name}: ${card.getAttribute('aria-label')}. ${equipped} equipped.`);
            card.append(node('b','team-tarot-status',equipped?`✓ ${equipped}`:'Stored'));cards.append(card);
          }
          if(!cards.children.length)cards.append(node('small','','No tarot purchased'));team.append(row);
        }
        section.append(team);
      }
    }
    if(this.shop){
      const section=node('section','deck-section deck-upgrades'),header=node('div','deck-heading');
      header.append(node('h3','','Player upgrades'),node('small','','Yours · lasts the run'));section.append(header);decks.append(section);
      const slots=node('div','deck-slots player-upgrade-slots');section.append(slots);
      for(const spec of upgrades){
        const level=(p?.[spec.field]||0)-(spec.offset||0),prestiged=p?.prestigedUpgrades?.includes(spec.id),cap=prestiged?8:4,slot=node('div','deck-slot');slot.dataset.upgradeSlot=spec.id;
        slot.setAttribute('aria-label',`${spec.name} upgrade slot`);
        const card=node('button','deck-card illustrated-card');card.type='button';
        card.setAttribute('aria-label',`${spec.name}${prestiged?' · Prestiged':''}. Level ${level} of ${cap}. ${spec.effect}`);
        card.classList.toggle('prestiged-upgrade',!!prestiged);
        card.append(upgradeCardImage(spec.id),node('b','upgrade-level',`${prestiged?'★ ':''}${level}/${cap}`));
        card.classList.toggle('unowned-upgrade',level===0);
        bindCardDetails(card,()=>({name:spec.name,description:`${spec.effect}. ${prestiged?'Prestiged. ':''}Level ${level} of ${cap}.`,hint:'Drag the matching shop card here to upgrade or prestige. Effects apply automatically for this run.'}));
        cardMotion(card);slot.append(card);slots.append(slot);
        this.target(slot,{kind:'upgrades',id:spec.id,to:'upgrade'});
      }
    }
    if(this.shop){
      const market=node('section','shop-panel'),header=node('div','panel-heading');header.append(node('h2','',s.shopDiscount?'Shop · 50% off':'Shop'),node('small','','Tap to read · drag to buy'));market.append(header);
      const buyZone=node('div','shop-buy-zone','Drop here to buy / open');buyZone.setAttribute('aria-label','Drop a shop card here to buy or open it');this.target(buyZone,{kind:'purchase',to:'purchase'});market.append(buyZone);
      const offers=node('div','shop-offer-groups');market.append(offers);
      for(const kind of ['cats','plants','magic'])this.offers(offers,kind);
      const upgradeHeading=node('div','panel-heading upgrade-heading');upgradeHeading.append(node('h3','','Player upgrades'),node('small','','Yours for this run'));market.append(upgradeHeading);
      const items=node('div','player-upgrades');market.append(items);
      for(const spec of upgrades){
        const level=(p?.[spec.field]||0)-(spec.offset||0),prestiged=p?.prestigedUpgrades?.includes(spec.id),cap=prestiged?8:4,prestige=level===4&&!prestiged,maxed=level>=8;
        const cost=shopPrice(s,prestige?100:level<4?3*(level+1):40+10*(level-4));
        const card=node('button','deck-card illustrated-card upgrade-card');card.type='button';card.dataset.upgrade=spec.id;card.dataset.prestige=String(prestige);card.classList.toggle('prestiged-upgrade',!!prestiged);
        card.append(upgradeCardImage(spec.id),node('span','card-name',prestige?'★ Prestige':spec.name),node('b','card-price',maxed?'Maxed':`${cost} ◇`),node('span','upgrade-level',`${prestiged?'★ ':''}${level}/${cap}`));
        const description=`${spec.effect}. Lasts this run. ${prestiged?'Prestiged. ':''}Level ${level} of ${cap}.`;
        const hint=maxed?'Fully upgraded.':prestige?`Drag to its upgrade slot or the buy area to prestige for ${cost} candy. Keep all bonuses and unlock four extra levels, starting at ${shopPrice(s,40)} candy.`:`Drag to its player-upgrade slot or the buy area to purchase for ${cost} candy.${prestiged?' The next level costs 10 more before shop discounts.':' Prestige unlocks at level 4.'}`;
        card.title=`${spec.name} · ${description}`;card.setAttribute('aria-label',`${card.title} ${hint}`);card.setAttribute('aria-disabled',String(maxed||s.candy<cost||!this.connected()));bindCardDetails(card,()=>({name:spec.name,description,hint}));cardMotion(card);
        this.source(card,{kind:'upgrades',id:spec.id,from:'upgrade',payload:{type:prestige?'prestige-upgrade':'buy-upgrade',item:spec.id}});
        card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.code==='Space')&&card.getAttribute('aria-disabled')!=='true'){e.preventDefault();this.purchase(card.deckSource.payload);}});
        items.append(card);
      }
      layout.append(market);
    }
    this.landing=null;
  }
  async purchase(payload){
    if(this.pending)return;this.pending=true;
    try{await this.command(payload);}finally{this.pending=false;this.key='';this.render();}
  }
  offers(parent,kind){
    const s=this.state(),section=node('section',`shop-stock stock-${kind}`),header=node('div','stock-heading');header.append(node('h3','',kind==='cats'?'Black Cats':kind==='plants'?'Plants':'Tarot pack'));section.append(header);parent.append(section);
    const offers=node('div','deck-offers');offers.dataset.offers=kind;section.append(offers);
    const ids=kind==='plants'?s.plantOffers:kind==='cats'?s.catOffers:(this.getPlayer()?.magicOptions||[]).map(c=>c.id);
    if(kind!=='magic'){
      const reroll=node('button','shop-action reroll',`↻ ${shopPrice(s,2)} ◇`);reroll.disabled=s.candy<shopPrice(s,2)||!this.connected();reroll.setAttribute('aria-label',`Reroll ${kind} for ${shopPrice(s,2)} candy`);reroll.onclick=()=>this.purchase({type:'reroll-shop',category:kind});header.append(reroll);
    }
    for(const id of ids){
      const c=this.info(kind,id),cost=shopPrice(s,kind==='plants'?4:kind==='cats'?c.cost:0),card=this.card(kind,id);
      card.append(node('b','card-price',cost?`${cost} ◇`:'Choose'));card.setAttribute('aria-disabled',String(!this.connected()||s.candy<cost));
      card.dataset.hint=cost?`Drag to a matching slot, available row, or the buy area to purchase for ${cost} candy.`:'Drag to your tarot slot or available row to keep this card.';
      this.source(card,{kind,id,from:'offer'});offers.append(card);
    }
    if(kind==='magic'){
      offers.classList.toggle('pack-choices',!!ids.length);
      if(!ids.length){const pack=node('button','shop-action magic-pack');pack.append(cardImage('magic',null),node('span','',`Open · ${shopPrice(s,4)} ◇`));pack.setAttribute('aria-disabled',String(s.candy<shopPrice(s,4)||!this.connected()));bindCardDetails(pack,()=>({name:'Tarot pack',description:'Reveal three tarot cards and keep one. Equipped tarot benefits your watch for one night.',hint:`Drag to your tarot area or the buy area to open for ${shopPrice(s,4)} candy.`}));pack.setAttribute('aria-label',`Tarot pack. Tap to read; drag to open for ${shopPrice(s,4)} candy.`);this.source(pack,{kind:'magic',from:'pack',payload:{type:'buy-pack'}});cardMotion(pack);offers.append(pack);}
      section.append(node('small','stock-note',ids.length?'Drag 1 of 3 · yours':'Tap to read · drag to open'));
    }else if(kind==='plants'){
      const maxed=this.plantSlots()>=(s.maxPlantSlots||Object.keys(this.getConfig().types).length),slot=node('button','shop-action buy-plant-slot',maxed?'Slots maxed':`+ Plant slot · ${shopPrice(s,20)} ◇`);slot.disabled=maxed||s.candy<shopPrice(s,20)||!this.connected();slot.onclick=()=>this.purchase({type:'buy-plant-slot'});section.append(slot);
    }else section.append(node('small','stock-note','Lasts the run'));
  }
  source(card,source){
    if(source.from==='active')card.dataset.hint='Drag to Available to unequip and leave this slot empty. On a keyboard, press Delete or Backspace.';
    card.dataset.draggable='true';card.deckSource=source;let start=null,suppress=false;
    for(const image of card.querySelectorAll('img'))image.draggable=false;
    card.addEventListener('dragstart',e=>e.preventDefault());
    card.addEventListener('contextmenu',e=>e.preventDefault());
    const begin=(id,x,y,nativeTouch,slop)=>{
      suppress=false;if(this.pending||card.getAttribute('aria-disabled')==='true')return false;
      this.pointerActive=true;start={id,x,y,nativeTouch,slop};return true;
    };
    const move=(x,y)=>{
      if(!this.drag&&Math.hypot(x-start.x,y-start.y)>start.slop){
        hideCardDetails();const art=source.from==='pack'?card.querySelector('.card-art'):null,ghost=(art||card).cloneNode(true);if(art)ghost.className='card-ghost tarot-pack-ghost';else ghost.classList.add('card-ghost');const r=(art||card).getBoundingClientRect();ghost.style.width=`${r.width}px`;ghost.style.height=`${r.height}px`;
        // Canvas pixels are not cloned by cloneNode.
        const canvas=card.querySelector('canvas');if(canvas)ghost.querySelector('canvas').getContext('2d').drawImage(canvas,0,0);
        ghost.style.transform='';(card.closest('dialog[open]')||document.fullscreenElement||card.closest('.fullscreen-mode')||document.body).append(ghost);this.drag={source,ghost,card,motion:cardMotion(ghost,{drag:true}),x,y};card.classList.add('drag-origin');this.scrollDrag();
      }
      if(this.drag){this.drag.x=x;this.drag.y=y;this.drag.motion.move(x,y);this.highlight(x,y);}
    };
    const finish=(x,y)=>{
      const nativeTouch=start.nativeTouch;start=null;this.pointerActive=false;
      if(this.drag){suppress=true;if(nativeTouch)consumeTouchClick();const target=this.hit(x,y);this.cancel();if(target)this.drop(source,target);}
    };
    const abort=()=>{start=null;this.pointerActive=false;this.cancel();};
    // Track the original finger without depending on WebKit pointer capture.
    // Prevent native scrolling/image gestures before they steal the card drag;
    // compatibility pointer cancellation must not cancel this touch sequence.
    card.addEventListener('touchstart',e=>{
      if(e.touches.length!==1){abort();return;}
      const t=e.changedTouches[0];if(begin(t.identifier,t.clientX,t.clientY,true,CARD_TOUCH_SLOP))e.preventDefault();
    },{passive:false});
    card.addEventListener('touchmove',e=>{
      if(!start?.nativeTouch)return;if(e.touches.length!==1){abort();return;}
      const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(!t)return;
      e.preventDefault();move(t.clientX,t.clientY);
    },{passive:false});
    card.addEventListener('touchend',e=>{
      if(!start?.nativeTouch)return;const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(!t)return;
      e.preventDefault();finish(t.clientX,t.clientY);
    },{passive:false});
    card.addEventListener('touchcancel',()=>{if(start?.nativeTouch)abort();});
    card.addEventListener('pointerdown',e=>{
      if((e.pointerType==='touch'&&'ontouchstart' in window)||e.button!==0)return;
      if(begin(e.pointerId,e.clientX,e.clientY,false,e.pointerType==='mouse'?5:CARD_TOUCH_SLOP))card.setPointerCapture(e.pointerId);
    });
    card.addEventListener('pointermove',e=>{
      if(!start||start.nativeTouch||start.id!==e.pointerId)return;
      move(e.clientX,e.clientY);if(this.drag)e.preventDefault();
    });
    card.addEventListener('pointerup',e=>{
      if(!start||start.nativeTouch||start.id!==e.pointerId)return;finish(e.clientX,e.clientY);
    });
    for(const event of ['pointercancel','lostpointercapture'])card.addEventListener(event,()=>{if(!start?.nativeTouch)abort();});
    card.addEventListener('click',e=>{
      if(suppress||this.pending){suppress=false;e.preventDefault();e.stopImmediatePropagation();}
    },true);
    card.addEventListener('keydown',e=>{
      if(source.from==='active'&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();this.selected=null;this.drop(source,{kind:source.kind,to:'available'});return;}
      if(e.code!=='Space'||!['active','available'].includes(source.from))return;e.preventDefault();
      if(this.selected){const target=card.closest('[data-drop]');if(target){const prior=this.selected;this.selected=null;this.drop(prior,target.dropTarget);return;}}
      this.root.querySelectorAll('.card-picked').forEach(n=>n.classList.remove('card-picked'));this.selected=source;card.classList.add('card-picked');
    });
  }
  target(element,target){element.dataset.drop='true';element.dropTarget=target;element.addEventListener('click',e=>{if(!this.selected||e.target.closest('[data-draggable]'))return;const source=this.selected;this.selected=null;this.drop(source,target);});}
  hit(x,y){const n=document.elementFromPoint(x,y)?.closest('[data-drop]');return n&&this.root.contains(n)?n.dropTarget:null;}
  highlight(x,y){this.root.querySelectorAll('.drop-hover').forEach(n=>n.classList.remove('drop-hover'));const n=document.elementFromPoint(x,y)?.closest('[data-drop]');if(n&&this.root.contains(n)&&(n.dropTarget.kind===this.drag.source.kind&&(!n.dropTarget.id||n.dropTarget.id===this.drag.source.id)||n.dropTarget.kind==='purchase'&&['offer','upgrade','pack'].includes(this.drag.source.from)))n.classList.add('drop-hover');}
  scrollDrag(){
    let last=performance.now();
    const step=now=>{
      if(!this.drag)return;
      const {x,y}=this.drag,r=this.root.getBoundingClientRect(),edge=Math.min(40,r.height/4),dt=Math.min(.05,(now-last)/1000);last=now;
      if(x>=r.left&&x<=r.right&&this.root.scrollHeight>this.root.clientHeight){
        const speed=y<r.top+edge?-Math.min(1,(r.top+edge-y)/edge):y>r.bottom-edge?Math.min(1,(y-r.bottom+edge)/edge):0;
        if(speed){this.root.scrollTop+=speed*360*dt;this.highlight(x,y);}
      }
      this.scrollFrame=requestAnimationFrame(step);
    };
    this.scrollFrame=requestAnimationFrame(step);
  }
  cancel(){cancelAnimationFrame(this.scrollFrame);if(this.drag){this.drag.motion.destroy();this.drag.ghost.remove();this.drag.card.classList.remove('drag-origin');this.drag=null;}this.root.querySelectorAll('.drop-hover').forEach(n=>n.classList.remove('drop-hover'));}
  async drop(source,target){
    if(!this.pending&&this.shop&&this.connected()&&this.state().phase==='dusk'){
      if(source.payload&&(target.to==='purchase'||source.from==='pack'&&target.kind==='magic'||source.from==='upgrade'&&target.kind==='upgrades'&&target.id===source.id)){await this.purchase(source.payload);return;}
      if(source.from==='offer'&&target.to==='purchase'){await this.purchase(source.kind==='plants'?{type:'buy-plant',plant:source.id}:source.kind==='cats'?{type:'buy-cat',card:source.id}:{type:'pick-magic',card:source.id});return;}
    }
    if(source.from==='upgrade'||this.pending||source.kind!==target.kind||!this.editable(target.kind,target.index??0)&&!(target.to==='available'&&target.kind==='plants'&&this.editable('plants',this.plantSlots())))return;
    const {kind,id}=source,active=this.active(kind),s=this.state();
    if(kind==='plants'&&target.to==='active'&&target.index===this.plantSlots()&&(s.loadout.includes(id)||!s.lanternUnlocked))return;
    if(source.from==='active'&&!this.editable(kind,source.index))return;
    this.pending=true;this.root.classList.add('deck-pending');
    try {
      if(source.from==='offer'){
        const buy=kind==='plants'?{type:'buy-plant',plant:id}:kind==='cats'?{type:'buy-cat',card:id}:{type:'pick-magic',card:id};
        if(!await this.command(buy))return;
        // Buying into the available row stores the card, even if the server auto-equipped it.
      }
      if(kind==='plants'){
        if(target.to==='available'){
          if(source.from!=='active')return;
          if(source.index===this.plantSlots()){await this.command({type:'wildcard',plant:''});return;}
          const plants=active.slice(0,this.plantSlots());plants[source.index]='';
          await this.command({type:'loadout',plants:plants.map(id=>id||'')});return;
        }
        if(target.index===this.plantSlots()){await this.command({type:'wildcard',plant:id});return;}
        const plants=active.slice(0,this.plantSlots()),previous=plants.indexOf(id);
        if(previous>=0)[plants[previous],plants[target.index]]=[plants[target.index],plants[previous]];else plants[target.index]=id;
        await this.command({type:'loadout',plants:plants.map(id=>id||'')});
      }else {
        if(target.to==='active'){
          if(source.from==='active'){const index=source.index;[active[index],active[target.index]]=[active[target.index],active[index]];}
          else active[target.index]=id;
        }else if(source.from==='active')active[source.index]='';
        await this.command({type:'set-deck',category:kind,cards:active.map(id=>id||'')});
      }
    }finally{this.landing=id;this.pending=false;this.key='';this.root.classList.remove('deck-pending');this.render();}
  }
}
