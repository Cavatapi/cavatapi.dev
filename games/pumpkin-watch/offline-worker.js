// Simulation stays off the rendering thread. No fetch, SSE or server is involved.
importScripts('./simulation.js');
let paused=false,ticks=0,lastCheckpoint='',checkpointDue=true;
function publish(){const state=JSON.parse(snapshot());if(state)postMessage({type:'state',state});}
function checkpoint(){
  if(!checkpointDue)return;
  const result=JSON.parse(request('checkpoint','{}'));
  if(!result.error&&result.save){const json=JSON.stringify(result.save);if(json!==lastCheckpoint){lastCheckpoint=json;postMessage({type:'checkpoint',save:result.save});}checkpointDue=false;}
}
onmessage=({data})=>{
  if(data.type==='pause'){paused=data.paused;return;}
  if(data.type==='publish'){publish();return;}
  try{
    let result;
    if(data.type==='config')result=JSON.parse(config());
    else if(data.type==='request'){
      result=JSON.parse(request(data.path,JSON.stringify(data.data)));
      if(result.error)throw new Error(result.error);
      if(data.path==='create'||data.path==='load'){lastCheckpoint='';checkpointDue=true;}
      if(data.path==='action')checkpointDue=true;
    }else throw new Error('Unknown local game request.');
    postMessage({id:data.id,result});
    if(data.path==='action'||data.path==='load'||data.path==='create'){publish();checkpoint();}
  }catch(e){postMessage({id:data.id,error:e.message||'The local game could not complete that action.'});}
};
setInterval(()=>{
  if(paused)return;
  try{tick();if(++ticks%2===0)publish();if(ticks%20===0){checkpointDue=true;checkpoint();}}
  catch(e){paused=true;postMessage({type:'fatal',error:e.message||'The local game stopped.'});}
},50);
