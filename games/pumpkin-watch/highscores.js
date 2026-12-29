const LOCAL_KEY='pumpkin-highscores-v1';
export const RULES='single-run-v1';
export function validResult(row){
 return !!row&&typeof row.runId==='string'&&/^[0-9a-f-]{36}$/i.test(row.runId)&&typeof row.hostName==='string'&&row.hostName.length<=18
  &&Number.isInteger(row.teamSize)&&row.teamSize>=1&&row.teamSize<=8&&typeof row.score==='string'&&/^(0|[1-9]\d{0,4095})$/.test(row.score)
  &&Number.isInteger(row.nightsSurvived)&&row.nightsSurvived>=0&&typeof row.completedAt==='string'&&Number.isFinite(Date.parse(row.completedAt))&&row.rules===RULES;
}
export function compareResults(a,b){
 const left=BigInt(a.score),right=BigInt(b.score);
 return left===right?b.nightsSurvived-a.nightsSurvived||(Date.parse(a.completedAt)-Date.parse(b.completedAt))||a.runId.localeCompare(b.runId):left>right?-1:1;
}
export function localScores(storage){
 try{const rows=JSON.parse(storage.getItem(LOCAL_KEY)||'[]');return Array.isArray(rows)?rows.filter(validResult).sort(compareResults).slice(0,3):[];}catch{return [];}
}
export function recordLocalResult(state,storage){
 if(!['lost','saved'].includes(state?.phase)||state.highscoreEligible!==true||state.loadedFromSave!==false||!validResult(state.completedRun))return false;
 try{const rows=localScores(storage),row=state.completedRun;if(rows.some(r=>r.runId===row.runId))return false;
  const next=[...rows,row].sort(compareResults).slice(0,3);if(!next.includes(row))return false;storage.setItem(LOCAL_KEY,JSON.stringify(next));return true;
 }catch{return false;}
}

const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
export class RunPersistence {
 constructor({api,enter,clearRoom,getState,getPlayerId,toast,openDialog,format}){
  Object.assign(this,{api,enter,clearRoom,getState,getPlayerId,toast,openDialog,format});this.saving=false;this.loading=false;this.lastResult='';this.cache=null;this.fetchedAt=0;this.scope='global';this.category='solo';
  const $=id=>document.getElementById(id);this.$=$;
  const highscoreButton=node('button','Highscores','quiet');highscoreButton.id='highscores';$('help').before(highscoreButton);
  const loadButton=node('button','Load saved run','button secondary');loadButton.id='load-run';$('create').after(loadButton);
  const picker=node('input');picker.type='file';picker.accept='.pumpkin,.txt,application/json';picker.id='save-file';picker.hidden=true;document.body.append(picker);
  loadButton.onclick=()=>{picker.value='';picker.click();};picker.onchange=()=>this.load(picker.files?.[0]);
  const saveButton=node('button','Save & Quit','hud-button');saveButton.id='save-quit';document.querySelector('.shop-footer .supplies').append(saveButton);
  const status=node('small');status.id='save-status';status.setAttribute('role','status');document.querySelector('.shop-status').append(status);
  this.dialog('save-dialog','Save and quit?','<p>Your progress will be saved so you can continue later. If this is a fresh run, your current score will be recorded for local highscores.</p><p>Loading this save disables all further highscores for the continued run. Keep the exported file to move your progress to another website.</p><p id="save-error" role="status"></p><div class="save-actions"><button id="save-cancel" class="button secondary">Cancel</button><button id="save-confirm" class="button primary">Save & Quit</button></div>');
  saveButton.onclick=()=>{this.$('save-error').textContent='';this.openDialog('save-dialog');};$('save-cancel').onclick=()=>$('save-dialog').close();$('save-confirm').onclick=()=>this.save();
  this.dialog('migrate-save-dialog','Update this saved run?','<p id="migrate-save-description"></p><p>Your progress, cards and upgrades will be kept. Your original file stays unchanged. Use Save &amp; Quit later to download an updated save.</p><p>Loaded runs cannot earn local highscores.</p><div class="save-actions"><button id="migrate-save-cancel" class="button secondary" autofocus>Cancel</button><button id="migrate-save-confirm" class="button primary">Migrate &amp; Load</button></div>');
  $('migrate-save-cancel').onclick=()=>$('migrate-save-dialog').close();$('migrate-save-confirm').onclick=()=>$('migrate-save-dialog').close('migrate');
  this.dialog('saved-slots-dialog','Rejoin your saved crew','<p>Choose the character you played. Their cards and upgrades will be restored.</p><div id="saved-slots"></div>');
  this.dialog('highscores-dialog','The longest watches','<p>Fresh runs only. Scores are recorded when the farmhouse falls or you Save & Quit. Loaded runs never earn highscores.</p><div class="highscore-tabs" id="highscore-scopes"></div><div class="highscore-tabs" id="highscore-categories"></div><p id="highscore-status" role="status"></p><div id="highscore-list"></div>');
  for(const [value,label] of [['global','Global'],['local','Local top 3']])this.tab('highscore-scopes',value,label,()=>{this.scope=value;this.renderScores();});
  for(const [value,label] of [['solo','Solo · Top 10'],['duos','Duos · Top 10'],['parties','Parties · Top 10']])this.tab('highscore-categories',value,label,()=>{this.category=value;this.renderScores();});
  if(window.PUMPKIN_OFFLINE){this.scope='local';$('highscore-scopes').hidden=true;}
  highscoreButton.onclick=()=>this.showScores();
  const resultNote=node('p');resultNote.id='result-highscores';$('result-description').after(resultNote);
 }
 dialog(id,title,html){
  const dialog=node('dialog',null,'persistence-dialog');dialog.id=id;dialog.setAttribute('aria-labelledby',`${id}-title`);
  const close=node('button','×','dialog-close');close.setAttribute('aria-label',`Close ${title}`);close.onclick=()=>dialog.close();
  const heading=node('h2',title);heading.id=`${id}-title`;const content=node('div');content.innerHTML=html;dialog.append(close,heading,content);
  document.querySelector('.play-column').append(dialog);return dialog;
 }
 tab(parent,value,label,action){const b=node('button',label,'hud-button');b.dataset.value=value;b.onclick=action;this.$(parent).append(b);}
 receive(state,connected){
  this.$('load-run').disabled=this.loading;
  const host=state?.host===this.getPlayerId(),shop=state?.phase==='dusk'&&state.wave>0,paused=state?.phase==='saved';
  this.$('save-quit').classList.toggle('hidden',!host);this.$('save-quit').disabled=this.saving||!connected||!host||!shop&&!paused||state?.players.some(p=>p.magicOptions?.length);
  this.$('save-quit').textContent=paused?'Download & Quit':'Save & Quit';
  this.$('save-quit').title=state?.players.some(p=>p.magicOptions?.length)?'Choose a card from every open tarot pack before saving.':'Download this run and end the session for the crew.';
  const waiting=state?.players.filter(p=>p.awaitingClaim)||[];
  this.$('save-status').textContent=paused?'This run is saved. Download the file before leaving.':state?.loadedFromSave?
   `Loaded run · Highscores disabled${waiting.length?` · Room ${state.code}: waiting for ${waiting.map(p=>p.name).join(', ')}`:''}`:'';
  this.record(state);
  if(paused&&!host&&!this.saving){this.api('leave').catch(()=>{});this.clearRoom();this.toast('The host saved and quit. This session has ended.');return;}
  this.$('result-highscores').textContent=state?.phase==='lost'?(state.highscoreEligible?'Fresh run recorded in your local bests if it qualifies. Scores stay on this device.':'Highscores disabled: this run was loaded from a save.'):'';
 }
 record(state){
  const key=state?.completedRun?.runId;
  if(key&&key!==this.lastResult){this.lastResult=key;try{recordLocalResult(state,localStorage);}catch{}this.cache=null;}
 }
 async save(){
  if(this.saving)return;this.saving=true;this.$('save-confirm').disabled=true;this.$('save-cancel').disabled=true;
  let file;
  try{
   const response=await this.api('save');file=response.save;
   this.record({phase:'saved',highscoreEligible:!!response.completedRun,loadedFromSave:false,completedRun:response.completedRun});
   const blob=new Blob([JSON.stringify(file)],{type:'application/json'}),url=URL.createObjectURL(blob),link=node('a');
   link.href=url;link.download=`pumpkin-watch-night-${file.state.wave}.pumpkin`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   await this.api('leave').catch(()=>{});this.clearRoom();this.toast('Save downloaded. Keep the .pumpkin file to continue later.');
  }catch(e){this.$('save-error').textContent=`${e.message}${e.status===401?'':' If your room is still available, retry Save & Quit.'}`;}
  finally{this.saving=false;this.$('save-confirm').disabled=false;this.$('save-cancel').disabled=false;}
 }
 async load(file){
  if(!file||this.loading)return;if(this.getState()){this.toast('Leave your current patch before loading a save.');return;}
  this.loading=true;this.$('load-run').disabled=true;
  try{if(file.size>512*1024)throw new Error('Save files must be smaller than 512 KB.');
   let data;try{data=JSON.parse(await file.text());}catch{throw new Error('That file is not a valid Pumpkin Watch save.');}
   const compatibility=await this.api('inspect-save',data);
   if(compatibility.migrationRequired){
    if(!await this.confirmMigration(compatibility))return;
    data=await this.api('migrate-save',data);
   }
   this.enter(await this.api('load',data));this.toast('Run restored. Local highscores are disabled for this run.');
  }catch(e){this.toast(e.message);}finally{this.loading=false;this.$('load-run').disabled=false;}
 }
 confirmMigration({version,currentVersion}){
  const dialog=this.$('migrate-save-dialog');dialog.returnValue='';
  this.$('migrate-save-description').textContent=`This save uses an older format (v${version}). Migrate it to the current format (v${currentVersion}) and continue your run?`;
  return new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='migrate'),{once:true});this.openDialog(dialog.id);});
 }
 chooseSlot(code,slots){
  const root=this.$('saved-slots');root.replaceChildren();
  for(const slot of slots){const b=node('button',`${slot.name} · ${slot.skin==='scarecrow'?'Scarecrow':'Pumpkin'}`,'button secondary');
   b.onclick=async()=>{for(const button of root.children)button.disabled=true;try{const result=await this.api('join',{code,slot:slot.id});this.$('saved-slots-dialog').close();this.enter(result);}catch(e){this.toast(e.message);}finally{for(const button of root.children)button.disabled=false;}};root.append(b);
  }this.openDialog('saved-slots-dialog');
 }
 async showScores(){
  this.openDialog('highscores-dialog');this.renderScores();if(window.PUMPKIN_OFFLINE||this.cache&&Date.now()-this.fetchedAt<30000||this.fetching)return;
  this.fetching=true;this.$('highscore-status').textContent=this.scope==='global'?'Loading global highscores…':this.$('highscore-status').textContent;
  try{const r=await fetch('./api/highscores',{signal:AbortSignal.timeout(6000)});if(!r.ok)throw new Error();this.cache=await r.json();this.fetchedAt=Date.now();}
  catch{this.cache={available:false,configured:true,boards:{}};}finally{this.fetching=false;this.renderScores();}
 }
 renderScores(){
  const $=this.$,local=this.scope==='local';
  for(const b of $('highscore-scopes').children)b.setAttribute('aria-pressed',String(b.dataset.value===this.scope));
  for(const b of $('highscore-categories').children)b.setAttribute('aria-pressed',String(b.dataset.value===this.category));
  $('highscore-categories').hidden=local;
  $('highscore-status').textContent=local?'Your best three fresh runs on this browser. Clearing browser data removes these records.':
   !this.cache?'Loading global highscores…':!this.cache.configured?'Global highscores are not configured on this server yet.':!this.cache.available?'Global storage is temporarily unavailable. Cached results are shown; updates will retry.':this.cache.pending?'Recent results are being saved…':'Scores update when you open this tab. Parties have 3–8 players.';
  let rows=[];if(local){try{rows=localScores(localStorage);}catch{}}else rows=(this.cache?.boards?.[this.category]||[]).filter(validResult);
  const root=$('highscore-list');root.replaceChildren();if(!rows.length){root.append(node('p',local?'No local highscores yet.':'No scores to display yet.','highscore-empty'));return;}
  const table=node('table');table.className='highscore-table';const caption=node('caption',local?'Local top 3':`${this.category[0].toUpperCase()+this.category.slice(1)} highscores`);table.append(caption);
  const head=node('thead'),headers=node('tr');for(const title of (window.PUMPKIN_OFFLINE?['Rank / Player','Score','Nights']:['Rank / Host','Team','Score','Nights'])){const th=node('th',title);th.scope='col';headers.append(th);}head.append(headers);table.append(head);
  const body=node('tbody');rows.forEach((r,i)=>{const tr=node('tr'),name=node('td');name.append(node('strong',`${i+1}. ${r.hostName}`),node('small',new Date(r.completedAt).toLocaleDateString()));
   const score=node('td',this.format(r.score));score.title=r.score;tr.append(name);if(!window.PUMPKIN_OFFLINE)tr.append(node('td',r.teamSize));tr.append(score,node('td',r.nightsSurvived));body.append(tr);});table.append(body);root.append(table);
 }
}
