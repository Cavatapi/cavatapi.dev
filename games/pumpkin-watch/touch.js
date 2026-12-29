import { constrainCamera, screenToWorld, MIN_ZOOM, MAX_ZOOM } from './camera.js';

// Only farm touches enter this tracker; a joystick finger never joins a camera gesture.
export const HOLD_TO_PAN_MS=300;
export class FarmTouches {
  constructor(){this.reset();}
  reset(){this.points=new Map();this.gesturing=false;this.suppressed=false;}
  suppressTap(){this.suppressed=true;}
  pair(){
    if(this.points.size<2)return null;
    const [a,b]=[...this.points.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  down(id,x,y,now=performance.now()){this.points.set(id,{x,y,startX:x,startY:y,started:now,panning:false});if(this.points.size>1){for(const point of this.points.values())point.panning=false;this.gesturing=true;this.suppressed=true;}}
  move(id,x,y,now=performance.now()){
    const point=this.points.get(id);if(!point)return null;
    const before=this.pair(),previous={x:point.x,y:point.y,distance:1};point.x=x;point.y=y;
    if(Math.hypot(x-point.startX,y-point.startY)>12)this.suppressed=true;
    const after=this.pair();if(before&&after)return {before,after};
    // A remaining pinch finger stays suppressed until all fingers have lifted.
    if(this.gesturing&&!point.panning)return null;
    if(now-point.started>=HOLD_TO_PAN_MS&&Math.hypot(x-point.startX,y-point.startY)>8){
      point.panning=true;this.gesturing=true;this.suppressed=true;
      return {before:previous,after:{x,y,distance:1}};
    }
    return null;
  }
  up(id,x,y,canceled=false,now=performance.now()){
    const point=this.points.get(id);if(!point)return false;
    const tap=!canceled&&!this.suppressed&&!this.gesturing&&now-point.started<HOLD_TO_PAN_MS&&Math.hypot(x-point.startX,y-point.startY)<=12;
    this.points.delete(id);if(!this.points.size)this.reset();return tap;
  }
}

export function applyCameraGesture(camera,rect,before,after){
  // Keep the world point under the fingers anchored while changing zoom and midpoint.
  const anchor=screenToWorld(camera,rect,before.x,before.y);
  const oldZoom=camera.zoom;
  camera.zoom=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,oldZoom*before.distance/after.distance));
  camera.viewWidth*=camera.zoom/oldZoom;camera.viewHeight*=camera.zoom/oldZoom;
  const scale=camera.viewWidth/rect.width;
  camera.x=anchor.x-(after.x-rect.left-rect.width/2)*scale;
  camera.y=anchor.y-(after.y-rect.top-rect.height/2)*scale;
  constrainCamera(camera);camera.panX=camera.x;camera.panY=camera.y;camera.following=false;
}
