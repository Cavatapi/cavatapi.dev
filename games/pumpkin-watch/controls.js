export const CONTROL_STORAGE_KEY='pumpkin-controls-v1';
export const CONTROL_ACTIONS=[
 {id:'up',label:'Move up / Jump',keys:['KeyW','ArrowUp']},
 {id:'down',label:'Move down',keys:['KeyS','ArrowDown']},
 {id:'left',label:'Move left',keys:['KeyA','ArrowLeft']},
 {id:'right',label:'Move right',keys:['KeyD','ArrowRight']},
 {id:'attack',label:'Attack toward cursor',keys:['KeyE']},
 {id:'center',label:'Center camera',keys:['Space']},
 {id:'fullscreen',label:'Fullscreen',keys:['KeyF']},
 ...['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'].map((key,i)=>({id:`plant${i+1}`,label:`Plant slot ${i+1}`,keys:[key]}))
];
export const KEY_OPTIONS=[...Array.from({length:26},(_,i)=>`Key${String.fromCharCode(65+i)}`),...Array.from({length:10},(_,i)=>`Digit${i}`),
 'ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','Backspace','Minus','Equal','BracketLeft','BracketRight','Backslash','Semicolon','Quote','Comma','Period','Slash','Backquote',
 ...Array.from({length:10},(_,i)=>`Numpad${i}`),'NumpadAdd','NumpadSubtract','NumpadMultiply','NumpadDivide','NumpadDecimal'];
const keyNames={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Space',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'./',Backquote:'`',NumpadAdd:'Num +',NumpadSubtract:'Num −',NumpadMultiply:'Num ×',NumpadDivide:'Num /',NumpadDecimal:'Num .'};
export const keyLabel=code=>keyNames[code]||code?.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ')||'';
export const defaults=()=>({joystickSize:88,bindings:Object.fromEntries(CONTROL_ACTIONS.map(a=>[a.id,[...a.keys]]))});
export function normalizeControls(value){
 const result=defaults();
 if(value&&Number.isFinite(value.joystickSize))result.joystickSize=Math.max(72,Math.min(176,Math.round(value.joystickSize/8)*8));
 const used=new Set();
 for(const action of CONTROL_ACTIONS){
  const saved=value?.bindings?.[action.id];
  result.bindings[action.id]=action.keys.map((fallback,i)=>{
   const key=Array.isArray(saved)&&(saved[i]===''||KEY_OPTIONS.includes(saved[i]))?saved[i]:fallback;
   if(!key||used.has(key))return '';used.add(key);return key;
  });
 }
 return result;
}
export class ControlPreferences{
 constructor(storage){this.storage=storage;let saved;try{saved=JSON.parse(storage?.getItem(CONTROL_STORAGE_KEY));}catch{}this.value=normalizeControls(saved);}
 save(){try{if(!this.storage)return false;this.storage.setItem(CONTROL_STORAGE_KEY,JSON.stringify(this.value));return true;}catch{return false;}}
 setSize(size){this.value.joystickSize=normalizeControls({joystickSize:size}).joystickSize;return this.save();}
 bind(action,index,code){
  const keys=this.value.bindings[action];
  if(!keys||index<0||index>=keys.length||!Number.isInteger(index)||code!==''&&!KEY_OPTIONS.includes(code))return {error:'Choose an available key.'};
  if(code)for(const other of CONTROL_ACTIONS)for(const [slot,key] of this.value.bindings[other.id].entries()){
   if(key===code&&(other.id!==action||slot!==index))return {error:`${keyLabel(code)} is already assigned to ${other.label.toLowerCase()}.`};
  }
  keys[index]=code;return {saved:this.save()};
 }
 reset(){this.value=defaults();return this.save();}
 actionFor(code){return CONTROL_ACTIONS.find(a=>code&&this.value.bindings[a.id].includes(code))?.id;}
 held(action,keys){return this.value.bindings[action]?.some(key=>key&&keys.has(key));}
 label(action){return this.value.bindings[action]?.filter(Boolean).map(keyLabel).join(' / ')||'';}
}
export function joystickInput(dx,dy,diameter){
 const distance=Math.hypot(dx,dy),limit=diameter*28/88,scale=distance>limit?limit/distance:1,dead=distance<diameter*8/88;
 return {x:dead?0:dx*scale/limit,y:dead?0:dy*scale/limit,knobX:dx*scale,knobY:dy*scale};
}
export const editingControl=target=>!!target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
