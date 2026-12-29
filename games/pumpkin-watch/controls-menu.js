import {CONTROL_ACTIONS,KEY_OPTIONS,keyLabel} from './controls.js';

export class ControlsMenu{
 constructor(preferences,openDialog,onChange){
  this.preferences=preferences;this.onChange=onChange;
  const dialog=document.createElement('dialog');this.dialog=dialog;dialog.id='controls-settings';dialog.className='game-menu';dialog.setAttribute('aria-labelledby','controls-settings-title');
  dialog.innerHTML='<button class="dialog-close" aria-label="Close control settings">×</button><h2 id="controls-settings-title">Control settings</h2><div class="joystick-setting"><label for="joystick-size">Joystick size <output id="joystick-size-value" for="joystick-size"></output></label><input id="joystick-size" type="range" min="72" max="176" step="8"><div class="joystick-preview" aria-hidden="true"><span></span></div></div><h3>Key bindings</h3><div class="key-bindings"></div><p class="controls-status" role="status" aria-live="polite"></p><div class="controls-actions"><button class="button secondary" id="reset-controls">Reset defaults</button><button class="button primary dialog-close-button">Done</button></div>';
  const rows=dialog.querySelector('.key-bindings');
  for(const action of CONTROL_ACTIONS){
   const row=document.createElement('div');row.className='key-binding';const label=document.createElement('span');label.textContent=action.label;row.append(label);
   action.keys.forEach((_,index)=>{
    const select=document.createElement('select');select.dataset.action=action.id;select.dataset.slot=index;select.setAttribute('aria-label',`${action.label}${index?' alternate key':' key'}`);
    for(const code of ['',...KEY_OPTIONS]){const option=document.createElement('option');option.value=code;option.textContent=code?keyLabel(code):'Unassigned';select.append(option);}
    select.onchange=()=>{const result=preferences.bind(action.id,index,select.value);this.sync();if(result.error)this.status(result.error);else this.changed(result.saved);};row.append(select);
   });rows.append(row);
  }
  dialog.querySelector('#joystick-size').oninput=e=>{const saved=preferences.setSize(Number(e.target.value));this.sync();this.changed(saved);};
  dialog.querySelector('#reset-controls').onclick=()=>{const saved=preferences.reset();this.sync();this.changed(saved);};
  dialog.querySelectorAll('.dialog-close,.dialog-close-button').forEach(b=>b.onclick=()=>dialog.close());
  document.body.append(dialog);this.sync();this.open=()=>{this.sync();this.status('');openDialog(dialog.id);};
 }
 sync(){
  const size=this.preferences.value.joystickSize;document.documentElement.style.setProperty('--joystick-size',`${size}px`);
  this.dialog.querySelector('#joystick-size').value=size;this.dialog.querySelector('#joystick-size-value').textContent=`${size}px`;
  for(const select of this.dialog.querySelectorAll('select'))select.value=this.preferences.value.bindings[select.dataset.action][Number(select.dataset.slot)];
 }
 status(message){this.dialog.querySelector('.controls-status').textContent=message;}
 changed(saved){this.onChange();this.status(saved?'Saved on this device.':'Applied for this session. Browser storage is unavailable.');}
}
