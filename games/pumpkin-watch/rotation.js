import {HOLD_TO_PAN_MS} from './touch.js';

// A cannon claims a single pointer only after the same hold used by map panning.
export class CannonRotation {
  constructor(){this.reset();}
  reset(){this.pointerId=null;this.plot=null;this.active=false;this.bearing=null;}
  down(plot,id,x,y,center,now=performance.now()){
    this.reset();this.plot=plot;this.pointerId=id;this.x=x;this.y=y;this.started=now;this.angle=plot.facing;
    if(Math.hypot(x-center.x,y-center.y)>=12)this.bearing=Math.atan2(y-center.y,x-center.x);
  }
  hold(now=performance.now()){
    if(this.plot&&now-this.started>=HOLD_TO_PAN_MS)this.active=true;
    return this.active;
  }
  move(id,x,y,center,now=performance.now()){
    if(id!==this.pointerId)return false;
    if(!this.hold(now)){if(Math.hypot(x-this.x,y-this.y)>12)this.reset();return false;}
    if(Math.hypot(x-center.x,y-center.y)<12){this.bearing=null;return true;}
    const bearing=Math.atan2(y-center.y,x-center.x);
    if(this.bearing!==null){const delta=bearing-this.bearing;this.angle=Math.atan2(Math.sin(this.angle+Math.atan2(Math.sin(delta),Math.cos(delta))),Math.cos(this.angle+Math.atan2(Math.sin(delta),Math.cos(delta))));}
    this.bearing=bearing;return true;
  }
  tap(id,x,y,now=performance.now()){
    return id===this.pointerId&&!this.active&&now-this.started<HOLD_TO_PAN_MS&&Math.hypot(x-this.x,y-this.y)<=12;
  }
}
