import {moveThroughTrees} from './obstacles.js';
import {moveBoneMaze} from './bone-maze.js';
// Local movement is rendered immediately. Server acknowledgements map simulation time
// onto the input's local timeline, so packet latency does not become movement latency.
export class LocalMotion {
  constructor(){this.reset();}
  reset(){this.boneClock=undefined;this.x=900;this.y=700;this.vy=0;this.grounded=false;this.jumpHeld=false;this.ready=false;this.history=[];this.seq=0;this.input={x:0,y:0,target:null};this.errorX=0;this.errorY=0;this.last=0;this.ghost=0;this.code=null;this.run=-1;this.elapsed=-1;}
  setInput(x,y,target,now=performance.now()){
    const old=this.input;
    if(x===old.x&&y===old.y&&JSON.stringify(target)===JSON.stringify(old.target))return this.seq;
    this.advance(now);
    this.input={x,y,target};this.seq++;
    this.history.push({seq:this.seq,at:now,...this.input});
    if(this.history.length>256)this.history.shift();
    return this.seq;
  }
  static confine(position,arena){
    if(!arena)return;
    position.x=Math.max(arena.left+arena.radius,Math.min(arena.left+arena.width-arena.radius,position.x));
    position.y=Math.max(arena.top+arena.radius,Math.min(arena.top+arena.height-arena.radius,position.y));
  }
  static move(position,input,seconds,trees=[],speed=120,arena=null){
    let {x,y,target}=input;
    if(arena?.gravity){
      if(target&&x===0&&y===0){x=Math.max(-1,Math.min(1,(target.x-position.x)/20));y=target.y-position.y;}
      LocalMotion.gravityMove(position,x,y<-.25,seconds,speed,arena);return;
    }
    if(target&&x===0&&y===0){x=target.x-position.x;y=target.y-position.y;if(Math.hypot(x,y)<5){x=y=0;}}
    const len=Math.hypot(x,y);
    if(arena?.inverted){x=-x;y=-y;}
    if(arena?.maze?.kind==='bones'){
      const step=len?Math.min(speed*seconds,target?len:Infinity):0;
      const clock=position.boneClock??arena.maze.clock;
      moveBoneMaze(position,len?x/len*step:0,len?y/len*step:0,arena.radius,clock,seconds,arena);
      position.boneClock=clock+seconds;return;
    }
    if(!len)return;
    const step=Math.min(speed*seconds,target?len:Infinity);
    if(arena){LocalMotion.arenaMove(position,x/len*step,y/len*step,arena);}
    else moveThroughTrees(position,x/len*step,y/len*step,16,trees,!!target);
  }
  static arenaMove(position,dx,dy,arena){
    if(arena.maze?.kind==='bones'){
      moveBoneMaze(position,dx,dy,arena.radius,position.boneClock??arena.maze.clock,0,arena);return;
    }
    const walls=arena.maze?.walls||[],r=arena.radius,eps=.00001,steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/4));dx/=steps;dy/=steps;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const blocked=(x,y)=>walls.some(w=>Math.hypot(x-clamp(x,w.x,w.x+w.w),y-clamp(y,w.y,w.y+w.h))<r-eps);
    if(blocked(position.x,position.y)){
      const xs=[position.x],ys=[position.y];for(const w of walls){xs.push(w.x-r,w.x+w.w+r);ys.push(w.y-r,w.y+w.h+r);}
      let best=Infinity,bx=position.x,by=position.y;
      for(const x of xs)for(const y of ys){const distance=Math.hypot(x-position.x,y-position.y);
        if(distance>=best||x<arena.left+r||x>arena.left+arena.width-r||y<arena.top+r||y>arena.top+arena.height-r||blocked(x,y))continue;
        best=distance;bx=x;by=y;
      }position.x=bx;position.y=by;
    }
    for(let i=0;i<steps;i++){
      const oldY=position.y;position.x+=dx;position.y+=dy;
      for(let pass=0;pass<4;pass++)for(const w of walls){
        const nx=position.x-clamp(position.x,w.x,w.x+w.w),ny=position.y-clamp(position.y,w.y,w.y+w.h),distance=Math.hypot(nx,ny);
        if(distance>eps&&distance<r){const push=(r-distance)/distance;position.x+=nx*push;position.y+=ny*push;}
      }
      if(dy>0)for(const p of arena.gravity?.platforms||[]){
        if(position.x>=p.x&&position.x<=p.x+p.w&&oldY<=p.y+eps)position.y=Math.min(position.y,p.y);
      }
      LocalMotion.confine(position,arena);
    }
    // Share the same rare overlap recovery used before movement, without another move.
    if((dx||dy)&&blocked(position.x,position.y))LocalMotion.arenaMove(position,0,0,arena);
  }
  static gravityMove(position,x,jump,seconds,speed,arena){
    const g=arena.gravity,steps=Math.max(1,Math.ceil(seconds/.008)),dt=seconds/steps;
    position.vy=position.vy||0;
    if(jump&&!position.jumpHeld&&position.grounded){position.vy=-g.jump;position.grounded=false;}
    position.jumpHeld=jump;
    for(let i=0;i<steps;i++){
      position.x+=Math.max(-1,Math.min(1,x))*speed*dt;LocalMotion.confine(position,arena);
      const oldY=position.y;let next=oldY+position.vy*dt+g.acceleration*dt*dt/2;position.vy+=g.acceleration*dt;position.grounded=false;
      if(position.vy>=0){
        let floor=arena.top+arena.height-arena.radius;
        for(const p of g.platforms)if(position.x>=p.x&&position.x<=p.x+p.w&&oldY<=p.y+.00001)floor=Math.min(floor,p.y);
        if(next>=floor){next=floor;position.vy=0;position.grounded=true;}
      }
      if(next<arena.top+arena.radius){next=arena.top+arena.radius;position.vy=Math.max(0,position.vy);}
      position.y=next;
    }
  }
  advance(now){
    if(!this.last){this.last=now;return;}if(now<=this.last)return;
    const dt=Math.min(.1,Math.max(0,(now-this.last)/1000));this.last=now;
    if(!this.ready||this.ghost>0||this.arena?.stage==='sinking')return;
    LocalMotion.move(this,this.input,dt,this.trees,this.speed,this.arena);
    const blend=1-Math.exp(-dt*6),dx=this.errorX*blend,dy=this.errorY*blend;
    if(this.arena)LocalMotion.arenaMove(this,dx,dy,this.arena);else{this.x+=dx;this.y+=dy;}this.errorX-=dx;this.errorY-=dy;
    LocalMotion.confine(this,this.arena);
  }
  receive(state,player,now=performance.now()){
    if(!player)return;
    const run=state.run||0,newRun=this.code!==state.code||this.run!==run;
    if(this.code===state.code&&run<this.run)return;
    if(!newRun&&state.elapsed<this.elapsed)return;
    const changedArena=!!this.arena!==!!state.encounter||this.arena?.mazeId!==state.encounter?.mazeId||!!this.arena?.maze!==!!state.encounter?.maze||!!this.arena?.gravity!==!!state.encounter?.gravity;
    this.arena=state.encounter||null;this.trees=state.trees||[];this.speed=this.arena?.souls.find(s=>s.id===player.id)?.speed||player.moveSpeed||120;
    const body=this.arena?.souls.find(s=>s.id===player.id)||{};
    if(changedArena){this.ready=false;this.history=[];this.input={x:0,y:0,target:null};}
    if(state.phase&&state.phase!=='wave'){
      this.x=player.x;this.y=player.y;this.errorX=this.errorY=0;this.history=[];this.input={x:0,y:0,target:null};
      this.seq=newRun?(player.inputSeq||0):Math.max(this.seq,player.inputSeq||0);this.ready=true;this.last=now;
      this.ghost=player.ghost||0;this.code=state.code;this.run=run;this.elapsed=state.elapsed;return;
    }
    if(!this.ready||newRun||player.ghost>0||this.ghost>0){
      this.x=player.x;this.y=player.y;this.errorX=this.errorY=0;this.ready=true;this.last=now;
      this.boneClock=this.arena?.maze?.clock;
      this.vy=body.vy||0;this.grounded=!!body.grounded;this.jumpHeld=!!body.jumpHeld;
      if(newRun){this.history=[];this.input={x:0,y:0,target:null};this.seq=player.inputSeq||0;}
    }else{
      this.advance(now);
      const acknowledged=this.history.find(h=>h.seq===player.inputSeq);
      if(acknowledged){
        let at=acknowledged.at+(state.elapsed-player.inputSince)*1000;
        const projected={x:player.x,y:player.y,boneClock:this.arena?.maze?.clock,vy:body.vy||0,grounded:!!body.grounded,jumpHeld:!!body.jumpHeld};let input=acknowledged;
        for(const h of this.history){if(h.seq<=acknowledged.seq)continue;if(h.at>at)LocalMotion.move(projected,input,(h.at-at)/1000,this.trees,this.speed,this.arena);at=Math.max(at,h.at);input=h;}
        LocalMotion.move(projected,input,Math.max(0,(now-at)/1000),this.trees,this.speed,this.arena);
        if(this.arena?.maze?.kind==='bones')this.boneClock=projected.boneClock;
        this.errorX=projected.x-this.x;this.errorY=projected.y-this.y;
        if(this.arena?.gravity){this.vy=projected.vy;this.grounded=projected.grounded;this.jumpHeld=projected.jumpHeld;}
        if(this.arena?.maze){
          // A delayed turn can put prediction around a different side of a corner.
          // Blending that correction into a wall pins the player there indefinitely.
          const probe={x:this.x,y:this.y,boneClock:this.boneClock};LocalMotion.arenaMove(probe,this.errorX,this.errorY,this.arena);
          if(Math.hypot(probe.x-projected.x,probe.y-projected.y)>.1){this.x=projected.x;this.y=projected.y;this.errorX=this.errorY=0;}
        }
      }else if(this.input.x===0&&this.input.y===0&&!this.input.target){this.errorX=player.x-this.x;this.errorY=player.y-this.y;this.boneClock=this.arena?.maze?.clock;}
      if(Math.hypot(this.errorX,this.errorY)>180){this.x=player.x;this.y=player.y;this.errorX=this.errorY=0;}
    }
    this.ghost=player.ghost||0;this.code=state.code;this.run=run;this.elapsed=state.elapsed;
  }
}
