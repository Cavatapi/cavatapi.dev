export class LobbyChat {
  constructor({parent,shopParent,send,resetControls,focusFarm}) {
    this.parent=parent;this.shopParent=shopParent;this.send=send;this.lastId=0;this.unread=0;
    this.root=document.createElement('section');this.root.className='lobby-chat hidden';
    this.root.innerHTML='<button class="hud-button chat-toggle" aria-expanded="false" aria-controls="chat-panel">Chat <span class="chat-unread"></span></button><div id="chat-panel" class="chat-panel hidden"><header><strong>Lobby chat</strong><button class="hud-button chat-close" aria-label="Close chat">×</button></header><div class="chat-history" role="log" aria-label="Lobby messages" aria-live="polite"></div><form><label class="hidden" for="chat-input">Message</label><input id="chat-input" maxlength="250" autocomplete="off" placeholder="Message your lobby…" aria-label="Message your lobby"><button class="hud-button" type="submit">Send</button></form><small class="chat-status" role="status"></small></div>';
    parent.append(this.root);
    const plants=parent.querySelector('#plant-hud');
    const fit=()=>this.root.style.setProperty('--chat-panel-space',`${Math.max(100,parent.clientHeight-(plants?.offsetHeight||0)-72)}px`);
    const resize=new ResizeObserver(fit);resize.observe(parent);if(plants)resize.observe(plants);fit();
    this.panel=this.root.querySelector('.chat-panel');this.input=this.root.querySelector('input');this.log=this.root.querySelector('.chat-history');this.status=this.root.querySelector('.chat-status');
    this.fitShop=()=>{
      if(this.root.parentElement!==this.shopParent||this.panel.classList.contains('hidden'))return;
      // The iPhone keyboard shrinks the visual viewport, not the fixed shop.
      const viewport=window.visualViewport,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight;
      this.panel.style.maxWidth=`${Math.max(0,width-16)}px`;this.panel.style.maxHeight=`${Math.max(0,Math.min(300,height-16))}px`;
      const r=this.root.querySelector('.chat-toggle').getBoundingClientRect(),w=this.panel.offsetWidth,h=this.panel.offsetHeight;
      this.panel.style.left=`${Math.max(left+8,Math.min(r.right-w,left+width-w-8))}px`;
      this.panel.style.top=`${Math.max(top+8,Math.min(r.top-h-8,top+height-h-8))}px`;
    };
    new ResizeObserver(this.fitShop).observe(this.panel);
    window.addEventListener('resize',this.fitShop);window.visualViewport?.addEventListener('resize',this.fitShop);window.visualViewport?.addEventListener('scroll',this.fitShop);
    this.root.querySelector('.chat-toggle').onclick=()=>this.toggle(this.panel.classList.contains('hidden'));
    const returnFocus=()=>{if(this.root.parentElement===this.shopParent)this.root.querySelector('.chat-toggle').focus({preventScroll:true});else focusFarm();};
    this.root.querySelector('.chat-close').onclick=()=>{this.toggle(false);returnFocus();};
    this.input.addEventListener('focus',resetControls);
    this.root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.toggle(false);returnFocus();}});
    this.root.querySelector('form').onsubmit=async e=>{
      e.preventDefault();const value=this.input.value.trim();if(!value||this.sending)return;
      this.sending=true;this.update();this.status.textContent='';
      try{await this.send(value);if(this.input.value.trim()===value)this.input.value='';}
      catch(error){this.status.textContent=error.message;}
      finally{this.sending=false;this.update();}
    };
  }
  toggle(open){this.panel.classList.toggle('hidden',!open);this.root.querySelector('.chat-toggle').setAttribute('aria-expanded',String(open));if(open){this.unread=0;this.log.scrollTop=this.log.scrollHeight;this.fitShop();this.input.focus({preventScroll:true});}this.badge();}
  badge(){this.root.querySelector('.chat-unread').textContent=this.unread?`(${this.unread})`:'';}
  receive(message,notify=true){
    if(!Number.isSafeInteger(message.id)||message.id<=this.lastId)return;
    this.lastId=message.id;
    const row=document.createElement('p'),name=document.createElement('strong'),text=document.createElement('span');name.textContent=`${message.name}: `;text.textContent=message.text;row.append(name,text);this.log.append(row);
    while(this.log.children.length>50)this.log.firstElementChild.remove();
    if(this.panel.classList.contains('hidden')){if(notify)this.unread=Math.min(50,this.unread+1);}else this.log.scrollTop=this.log.scrollHeight;
    this.badge();
  }
  update(state=this.state,connected=this.connected){
    this.state=state;this.connected=connected;
    const inShop=(state?.phase==='dusk'||state?.phase==='saved')&&state.wave>0;
    const parent=inShop&&this.shopParent?this.shopParent:this.parent;
    if(this.root.parentElement!==parent){this.input.blur();this.toggle(false);for(const property of ['left','top','max-width','max-height'])this.panel.style.removeProperty(property);parent.append(this.root);}
    this.root.classList.toggle('hidden',!state);this.input.disabled=!connected||this.sending;this.root.querySelector('[type=submit]').disabled=!connected||this.sending;
  }
  clear(){this.log.replaceChildren();this.lastId=this.unread=0;this.input.value='';this.status.textContent='';this.toggle(false);this.update(null,false);}
}
