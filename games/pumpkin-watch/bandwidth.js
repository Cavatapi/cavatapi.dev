export function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return '—';
  if (value < 1000) return `${value} B`;
  const units=['KB','MB','GB','TB'];let unit=-1;
  do { value/=1000;unit++; } while(value>=1000&&unit<units.length-1);
  return `${value.toFixed(2)} ${units[unit]}`;
}

const node=(tag,text)=>{const element=document.createElement(tag);if(text!=null)element.textContent=text;return element;};
export class BandwidthPanel {
  constructor({openDialog,getState}) {
    this.getState=getState;
    const dialog=node('dialog');dialog.id='bandwidth-dialog';dialog.className='persistence-dialog bandwidth-dialog';
    dialog.setAttribute('aria-labelledby','bandwidth-title');
    const close=node('button','×');close.className='dialog-close';close.setAttribute('aria-label','Close data usage');close.onclick=()=>dialog.close();
    const title=node('h2','Data usage');title.id='bandwidth-title';
    const note=node('p','Server response bodies after compression, including music, artwork and game downloads. Headers, TLS and network retransmissions are excluded; this is not a Render bill.');
    this.status=node('p');this.status.id='bandwidth-status';this.status.setAttribute('role','status');
    this.list=node('div');this.list.id='bandwidth-runs';
    const refresh=node('button','Refresh');refresh.className='hud-button';refresh.onclick=()=>this.refresh();
    dialog.append(close,title,note,this.status,refresh,this.list);document.querySelector('.play-column').append(dialog);this.dialog=dialog;
    for(const [id,parent,style] of [
      ['data-usage',document.querySelector('#help').parentElement,'quiet'],
      ['game-data-usage',document.querySelector('#settings-menu'),'hud-button'],
      ['shop-data-usage',document.querySelector('.shop-footer .supplies'),'hud-button'],
      ['result-data-usage',document.querySelector('#result-description').parentElement,'hud-button']
    ]) {
      const button=node('button','Data usage');button.id=id;button.className=style;
      button.onclick=()=>{openDialog(dialog.id);this.refresh();};parent.append(button);
    }
    this.timer=setInterval(()=>{if(dialog.open&&!document.hidden)this.refresh();},5000);
  }
  async refresh() {
    if(window.PUMPKIN_OFFLINE){this.status.textContent='Gameplay runs on this device: 0 bytes of live game updates. Downloading or updating the offline game uses data. Your browser manages its stored files.';this.list.replaceChildren();return;}
    if(this.loading)return;this.loading=true;
    try {
      const response=await fetch('./api/bandwidth',{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!response.ok)throw new Error();
      this.render(await response.json());
    } catch {this.status.textContent='Data usage could not be refreshed. Try again when connected.';}
    finally {this.loading=false;}
  }
  render(data) {
    const pending=data.pending.total;
    this.status.textContent=`Updated ${new Date().toLocaleTimeString()}. ${data.persistent&&data.storageAvailable?'History is saved on this server.':'History is currently available in server memory.'}${!data.storageAvailable?' Saving history is temporarily unavailable.':''}${pending?` ${formatBytes(pending)} of page/lobby loading will be assigned to your next run.`:''}`;
    this.list.replaceChildren();
    if(!data.runs.length){this.list.append(node('p','No runs measured yet. Start a run to include this page’s loading data.'));return;}
    for(const run of data.runs) {
      const card=node('section');card.className='bandwidth-run';card.dataset.runId=run.runId;
      const current=run.runId===this.getState()?.runId;
      card.append(node('h3',`${current?'Current run':'Run'} · Night ${run.night} · ${run.phase}`),node('small',`${new Date(run.startedAt).toLocaleString()} · Room ${run.code}`));
      const table=node('table');table.className='bandwidth-table';
      const caption=node('caption','Transferred response data');table.append(caption);
      const head=node('thead'),headers=node('tr');
      for(const label of ['Data','This browser','Whole room']){const th=node('th',label);th.scope='col';headers.append(th);}head.append(headers);table.append(head);
      const body=node('tbody');
      for(const [key,label] of [['updates','Live updates'],['assets','Assets & music'],['api','API & diagnostics'],['total','Total']]) {
        const row=node('tr');row.dataset.kind=key;const heading=node('th',label);heading.scope='row';
        row.append(heading,node('td',formatBytes(run.browser[key])),node('td',formatBytes(run.room[key])));body.append(row);
      }
      table.append(body);card.append(table,node('small','Totals continue while the run’s connections or downloads remain open. Reconnects and repeated downloads are included.'));
      this.list.append(card);
    }
  }
}
