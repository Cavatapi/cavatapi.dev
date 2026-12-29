// Loaded by both editions; the hosted multiplayer transport remains unchanged.
const enabled=globalThis.PUMPKIN_OFFLINE===true;
const CHECKPOINT='pumpkin-offline-checkpoint';
class OfflineRuntime {
  constructor(){
    this.worker=new Worker(new URL('./offline-worker.js',import.meta.url));
    this.pending=new Map();this.sequence=0;this.listener=null;
    this.worker.onmessage=({data})=>{
      if(data.type==='fatal'){globalThis.dispatchEvent(new CustomEvent('pumpkin-offline-error',{detail:data.error}));return;}
      if(data.type==='state'){this.listener?.(data.state);return;}
      if(data.type==='checkpoint'){
        try{localStorage.setItem(CHECKPOINT,JSON.stringify(data.save));document.getElementById('offline-continue')?.removeAttribute('hidden');}
        catch{if(!this.storageFailed)globalThis.dispatchEvent(new CustomEvent('pumpkin-offline-error',{detail:'Your device could not store the shop checkpoint. Use Save & Quit to export your progress.'}));this.storageFailed=true;}return;
      }
      const pending=this.pending.get(data.id);if(!pending)return;this.pending.delete(data.id);clearTimeout(pending.timer);
      if(data.error)pending.reject(new Error(data.error));else pending.resolve(data.result);
    };
    this.worker.onerror=()=>{for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(new Error('The local game engine stopped. Reopen the game to try again.'));}this.pending.clear();};
    document.addEventListener('visibilitychange',()=>this.worker.postMessage({type:'pause',paused:document.hidden}));
    // A page reload returns to the last shop rather than a vanished online session.
    try{sessionStorage.removeItem('pumpkin-token');}catch{}
  }
  call(type,extra={}){return new Promise((resolve,reject)=>{
    const id=++this.sequence,timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('The local game engine took too long. Reopen the game to try again.'));},30000);
    this.pending.set(id,{resolve,reject,timer});this.worker.postMessage({id,type,...extra});
  });}
  config(){return this.call('config');}
  async request(path,data={}){
    const result=await this.call('request',{path,data});
    if(path==='create'||path==='save'||path==='action'&&['restart-solo','restart-run','rematch'].includes(data.type)){
      try{localStorage.removeItem(CHECKPOINT);}catch{}
      document.getElementById('offline-continue')?.setAttribute('hidden','');
    }
    if(path==='save'||path==='leave')this.listener=null;
    return result;
  }
  subscribe(listener){this.listener=listener;this.worker.postMessage({type:'publish'});return {close:()=>{if(this.listener===listener)this.listener=null;}};}
  installUI({enter,toast}){
    const $=id=>document.getElementById(id);
    document.body.classList.add('offline-edition');
    globalThis.addEventListener('pumpkin-offline-error',event=>toast(event.detail));
    $('create').hidden=true;$('join-form').hidden=true;
    document.querySelector('.divider').hidden=true;
    document.querySelector('.edition').textContent='OFFLINE SOLO EDITION';
    document.querySelector('.roster-heading > span').textContent='YOUR WATCH';
    document.querySelector('#welcome .panel-eyebrow span').textContent='PLAY ON YOUR DEVICE';
    document.querySelector('#welcome > p').textContent='Keep watch anywhere. No connection needed after downloading.';
    document.querySelector('.solo-note').textContent='Progress is kept at completed shops. Save & Quit exports a portable save.';
    const resume=document.createElement('button');resume.id='offline-continue';resume.className='button secondary';resume.textContent='Continue from last shop';
    const saved=()=>{try{return JSON.parse(localStorage.getItem(CHECKPOINT)||'null');}catch{return null;}};
    resume.hidden=!saved();$('practice').after(resume);
    resume.onclick=async()=>{resume.disabled=true;try{const checkpoint=saved();if(!checkpoint)throw new Error('No shop checkpoint is available.');enter(await this.request('load',checkpoint));toast('Continued from your last saved shop. Loaded runs do not earn highscores.');}catch(e){toast(e.message);}finally{resume.disabled=false;}};
    const info=document.createElement('p');info.className='solo-note';info.textContent='Changing websites? Export a .pumpkin save in the shop, then load it on the new site. Home Screen apps and Safari may keep separate saves.';resume.after(info);
    // Remove promises of online scores in this edition only.
    $('save-dialog').querySelector('p').textContent='Export your progress as a .pumpkin file to continue later or move to another website. Fresh runs can earn local highscores.';
    import('./offline-install.js').then(({installOfflineUI})=>installOfflineUI({toast})).catch(e=>toast(e.message));
  }
}
export const offlineRuntime=enabled?new OfflineRuntime():null;
