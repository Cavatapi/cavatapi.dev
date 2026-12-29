// BigInt interpolation keeps late-run scores exact, including the final frame.
export function countScore(from, to, progress) {
  const p=Math.max(0,Math.min(1,progress)),step=BigInt(Math.round((1-(1-p)**3)*1000000));
  return BigInt(from)+(BigInt(to)-BigInt(from))*step/1000000n;
}

export class NightResolve {
  constructor(root,format,onTally=()=>{}){this.root=root;this.format=format;this.onTally=onTally;this.key='';this.tallied=new Set();}
  receive(state,now=performance.now()){
    this.root.classList.toggle('hidden',state?.phase!=='resolve');
    if(state?.phase!=='resolve'){this.key='';return;}
    const key=`${state.code}:${state.run}:${state.wave}`;
    const age=state.resolveDuration-state.resolveRemaining;
    if(this.key!==key){this.key=key;this.age=age;this.received=now;this.tallied=new Set([1.7,4.7].filter(start=>start<age));}
    else {this.age=Math.max(this.age+(now-this.received)/1000,age);this.received=now;}
    this.state=state;
    const unlock=this.root.querySelector('[data-unlock]');
    if(unlock)unlock.hidden=state.wave!==1||!!state.endReason||state.retryPending;
  }
  draw(now){
    if(!this.key)return;
    const s=this.state,t=Math.min(s.resolveDuration,this.age+(now-this.received)/1000),root=this.root;
    for(const start of [1.7,4.7])if(t>=start&&!this.tallied.has(start)){this.tallied.add(start);if(t-start<.25)this.onTally();}
    root.dataset.stage=t<1.5?'factors':t<4?'multiply':t<7?'bank':'done';
    root.querySelector('[data-night]').textContent=`NIGHT ${s.wave} · NIGHT RESOLVE`;
    root.querySelector('[data-chips]').textContent=this.format(s.chips);
    root.querySelector('[data-amp]').textContent=s.amp;
    root.querySelector('[data-total]').textContent=this.format(countScore(0,s.score,(t-1.7)/1.8));
    const run=BigInt(s.runScore)+BigInt(s.score);
    root.querySelector('[data-run]').textContent=this.format(countScore(s.runScore,run,(t-4.7)/2));
    root.querySelector('[data-add]').textContent=`+ ${this.format(s.score)}`;
    root.querySelector('[data-next]').textContent=t<7?'':s.endReason?'Run complete':s.retryPending?`Below target · Retry Night ${s.wave}`:'Opening the candy shop…';
  }
}
