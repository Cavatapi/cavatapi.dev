// One non-modal description beneath the hovered or tapped card.
let tip,anchor;
let clearTouchClick;
export function consumeTouchClick(){
  clearTouchClick?.();
  // Hiding/rebuilding the menu during pointerup can retarget Safari's later
  // click to a control underneath it. Consume that click, but never a new tap.
  const clear=()=>{clearTimeout(timer);document.removeEventListener('click',consume,true);
    document.removeEventListener('pointerdown',clear,true);document.removeEventListener('keydown',clear,true);
    if(clearTouchClick===clear)clearTouchClick=null;};
  const consume=e=>{if(e.detail===0)return;e.preventDefault();e.stopImmediatePropagation();clear();};
  const timer=setTimeout(clear,750);clearTouchClick=clear;
  document.addEventListener('click',consume,true);document.addEventListener('pointerdown',clear,true);document.addEventListener('keydown',clear,true);
}
// Allow a little finger movement without turning a tap into a drag.
export const CARD_TOUCH_SLOP=12;
export function hideCardDetails(){
  anchor?.removeAttribute('aria-describedby');anchor=null;
  if(tip)tip.hidden=true;
}
function show(info,card){
  if(!tip){
    tip=document.createElement('div');tip.id='card-tooltip';tip.className='card-description-menu';tip.setAttribute('role','tooltip');tip.hidden=true;
    tip.innerHTML='<strong></strong><p class="card-description-text"></p><p class="card-description-hint"></p><div class="card-description-actions"></div>';
    document.addEventListener('pointerdown',e=>{if(anchor&&!anchor.contains(e.target)&&!tip.contains(e.target))hideCardDetails();},true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')hideCardDetails();});
    // Scrolling the action list must not reposition it under the user's finger.
    document.addEventListener('scroll',e=>{if(!tip.contains(e.target))position();},true);
    document.addEventListener('fullscreenchange',hideCardDetails);
    window.addEventListener('resize',position);
    window.visualViewport?.addEventListener('resize',position);
    window.visualViewport?.addEventListener('scroll',position);
    new MutationObserver(()=>{if(anchor&&!anchor.isConnected)hideCardDetails();}).observe(document.body,{childList:true,subtree:true});
  }
  hideCardDetails();anchor=card;card.setAttribute('aria-describedby',tip.id);
  // Panel expansion (used when native fullscreen is unavailable) creates its
  // own stacking context. Keep the description inside the card's visible layer.
  (card.closest('dialog[open]')||document.fullscreenElement||card.closest('.fullscreen-mode')||document.body).append(tip);
  tip.querySelector('strong').textContent=info.name;
  tip.querySelector('.card-description-text').textContent=info.description;
  const hint=tip.querySelector('.card-description-hint');hint.textContent=info.hint||'';hint.hidden=!info.hint;
  const actions=tip.querySelector('.card-description-actions');actions.replaceChildren();
  for(const action of info.actions||[]){
    const button=document.createElement('button');button.type='button';button.textContent=action.label;
    let press=null,handled=false;
    const run=()=>{if(handled)return;handled=true;hideCardDetails();action.run();};
    button.addEventListener('pointerdown',e=>{handled=false;
      if(e.isPrimary!==false&&(e.pointerType==='touch'||e.pointerType==='pen'))press={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    button.addEventListener('pointermove',e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>CARD_TOUCH_SLOP)press=null;});
    button.addEventListener('pointercancel',()=>press=null);
    button.addEventListener('pointerup',e=>{
      if(press?.id!==e.pointerId)return;press=null;e.preventDefault();consumeTouchClick();run();
    });
    // Safari can omit the synthesized click after touch. Mouse and keyboard still use it.
    button.addEventListener('click',run);actions.append(button);
  }
  actions.hidden=!actions.children.length;
  tip.setAttribute('role',actions.hidden?'tooltip':'dialog');
  if(actions.hidden)tip.removeAttribute('aria-label');else tip.setAttribute('aria-label',info.name);
  tip.hidden=false;
  tip.scrollTop=0;
  position();
}
function position(){
  if(!anchor||tip.hidden)return;
  const r=anchor.getBoundingClientRect(),gap=8,margin=8,viewport=window.visualViewport;
  const left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight,bottom=top+height;
  if(r.bottom<=top||r.top>=bottom){hideCardDetails();return;}
  // Measure the whole description before choosing a side. Shop cards can sit
  // against the bottom edge on phones, where a below-only menu gets clipped.
  tip.style.maxWidth=`${Math.max(0,width-2*margin)}px`;
  tip.style.maxHeight=`${Math.max(0,height-2*margin)}px`;
  if(!tip.querySelector('.card-description-actions').hidden){
    // Action menus need room for every slot on short landscape screens. Let
    // them overlap the card instead of trapping the controls in a tiny strip.
    tip.style.left=`${Math.max(left+margin,Math.min(left+width-tip.offsetWidth-margin,r.left+(r.width-tip.offsetWidth)/2))}px`;
    tip.style.top=`${Math.max(top+margin,Math.min(bottom-margin-tip.offsetHeight,r.bottom+gap))}px`;
    return;
  }
  const below=Math.max(0,bottom-r.bottom-gap-margin),above=Math.max(0,r.top-top-gap-margin);
  const useAbove=tip.offsetHeight>below&&above>below,space=useAbove?above:below;
  tip.style.maxHeight=`${space}px`;
  tip.style.left=`${Math.max(left+margin,Math.min(left+width-tip.offsetWidth-margin,r.left+(r.width-tip.offsetWidth)/2))}px`;
  tip.style.top=`${useAbove?Math.max(top+margin,r.top-gap-tip.offsetHeight):r.bottom+gap}px`;
}

export function bindCardDetails(card,getInfo,{allowTouch=true}={}){
  let touch=null,handledTouch=false;
  const toggle=()=>{if(anchor===card)hideCardDetails();else show(getInfo(),card);};
  card.removeAttribute('title');
  card.addEventListener('pointerdown',e=>{
    handledTouch=false;touch=null;
    if(allowTouch&&e.isPrimary!==false&&(e.pointerType==='touch'||e.pointerType==='pen'))touch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  });
  card.addEventListener('pointermove',e=>{
    if(touch?.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>CARD_TOUCH_SLOP)touch.moved=true;
  });
  card.addEventListener('pointerup',e=>{
    if(touch?.id!==e.pointerId)return;
    const tap=!touch.moved&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<=CARD_TOUCH_SLOP&&!card.classList.contains('drag-origin');
    touch=null;handledTouch=true;
    // Handle the touch itself: Safari need not deliver a compatibility click.
    if(tap){e.preventDefault();consumeTouchClick();toggle();}
  });
  for(const event of ['pointercancel','lostpointercapture'])card.addEventListener(event,()=>{touch=null;});
  card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!matchMedia('(pointer: coarse)').matches)show(getInfo(),card);});
  card.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&anchor===card)hideCardDetails();});
  card.addEventListener('focus',()=>{if(!matchMedia('(pointer: coarse)').matches&&card.matches(':focus-visible'))show(getInfo(),card);});
  card.addEventListener('blur',()=>{if(anchor===card&&!tip.querySelector('button'))hideCardDetails();});
  card.addEventListener('click',e=>{
    if(handledTouch&&e.detail!==0){handledTouch=false;return;}
    if(e.pointerType==='touch'||e.pointerType==='pen'||matchMedia('(pointer: coarse)').matches){
      if(allowTouch)toggle();
    }else if(e.detail===0)show(getInfo(),card);
  });
}
