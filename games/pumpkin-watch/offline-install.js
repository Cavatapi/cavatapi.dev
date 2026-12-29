export function installOfflineUI({toast}){
  const panel=document.createElement('section');panel.className='offline-download';panel.setAttribute('aria-label','Offline download');
  const title=document.createElement('h3');title.textContent='Take the patch with you';
  const note=document.createElement('p');note.textContent='On iPhone: Share → Add to Home Screen, then open that icon and download here. Keep the app open until it says Ready. Includes artwork and music.';
  const button=document.createElement('button');button.className='button secondary';button.id='download-offline';button.textContent='Download for offline play';
  const status=document.createElement('p');status.id='offline-download-status';status.setAttribute('role','status');
  const backup=document.createElement('button');backup.className='quiet';backup.textContent='Export device backup';backup.id='offline-export';
  const restore=document.createElement('button');restore.className='quiet';restore.textContent='Import device backup';restore.id='offline-import';
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
  panel.append(title,note,button,status,backup,restore,file);document.getElementById('welcome').append(panel);
  const keys=['pumpkin-offline-checkpoint','pumpkin-highscores-v1'];
  backup.onclick=()=>{
    try{
      const entries={};for(const key of keys){const value=localStorage.getItem(key);if(value!==null)entries[key]=JSON.parse(value);}
      const url=URL.createObjectURL(new Blob([JSON.stringify({format:'PumpkinWatchDevice',version:1,entries})],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='pumpkin-watch-device-backup.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch{toast('Your device backup could not be exported. Use Save & Quit in the shop to export the run.');}
  };
  restore.onclick=()=>{file.value='';file.click();};
  file.onchange=async()=>{
    try{
      const upload=file.files?.[0];if(!upload)return;if(upload.size>600*1024)throw new Error('This backup is too large.');
      const data=JSON.parse(await upload.text());if(data.format!=='PumpkinWatchDevice'||data.version!==1||!data.entries)throw new Error('Choose a Pumpkin Watch device backup.');
      const {offlineRuntime}=await import('./offline-runtime.js');
      const {validResult}=await import('./highscores.js');
      const changes=[];
      for(const [key,value] of Object.entries(data.entries)){
        if(key===keys[0]){const check=await offlineRuntime.request('inspect-save',value);if(!value.state.practice||value.state.players.length!==1)throw new Error('Choose a solo device backup.');if(check.migrationRequired)throw new Error('Load this checkpoint through Load saved run to migrate it first.');changes.push([key,value]);}
        else if(key===keys[1]){
          if(!Array.isArray(value)||value.length>3||!value.every(validResult))throw new Error('Invalid highscores in this backup.');changes.push([key,value]);
        }else throw new Error('This backup contains unsupported data.');
      }
      if(!confirm('Replace this device’s saved shop and local scores with this backup?'))return;
      const previous=changes.map(([key])=>[key,localStorage.getItem(key)]);
      try{for(const [key,value] of changes)localStorage.setItem(key,JSON.stringify(value));}
      catch(error){for(const [key,value] of previous){if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}throw error;}
      toast('Backup imported. Reopen the game to continue from the saved shop.');
    }catch(e){toast(e.message||'The device backup could not be imported.');}
  };
  if(!('serviceWorker' in navigator)||!isSecureContext){button.disabled=true;status.textContent='Offline download needs HTTPS (or localhost for testing).';return;}
  navigator.serviceWorker.addEventListener('message',({data})=>{
    if(data.type==='offline-progress')status.textContent=`Downloading ${data.done} / ${data.total} files… Keep this app open.`;
  });
  async function check(){
    const registration=await navigator.serviceWorker.getRegistration(new URL('./',import.meta.url));
    if(!registration?.active)return;
    const channel=new MessageChannel();channel.port1.onmessage=({data})=>{if(data.ready)status.textContent='Ready for offline play. You can turn on airplane mode.';};registration.active.postMessage({type:'status'},[channel.port2]);
  }
  button.onclick=async()=>{
    button.disabled=true;status.textContent='Starting download… Keep this app open.';
    try{
      const registration=await navigator.serviceWorker.register(new URL('./sw.js',import.meta.url),{scope:new URL('./',import.meta.url).pathname});
      await registration.update();
      const worker=registration.installing;
      if(worker)await new Promise((resolve,reject)=>{
        const changed=()=>{if(worker.state==='installed'||worker.state==='activated')resolve();else if(worker.state==='redundant')reject(new Error('Download failed. Check your connection and available storage, then try again.'));};
        worker.addEventListener('statechange',changed);changed();
      });
      if(registration.waiting)status.textContent='Update downloaded. Close all Pumpkin Watch windows and reopen to use it.';
      else {await navigator.serviceWorker.ready;await check();}
    }catch(e){status.textContent=e.message||'Download failed. Stay online and try again.';}
    finally{button.disabled=false;}
  };
  check().catch(()=>{});
}
