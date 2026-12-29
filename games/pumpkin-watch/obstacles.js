import {WORLD} from './camera.js';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function clearOfTrees(p,radius,trees=[]){
  return trees.every(t=>Math.hypot(p.x-t.x,p.y-t.y)>=radius+t.radius-1e-7);
}
// Mirrors Woods.move so authoritative collision and immediate local motion agree.
export function moveThroughTrees(p,dx,dy,radius,trees=[],steer=false,side=1){
  const length=Math.hypot(dx,dy);if(!length)return;
  const steps=Math.ceil(length/6);dx/=steps;dy/=steps;
  for(let i=0;i<steps;i++){
    const next={x:clamp(p.x+dx,WORLD.left+24,WORLD.left+WORLD.width-24),y:clamp(p.y+dy,WORLD.top+24,WORLD.top+WORLD.height-24)};
    if(!clearOfTrees(next,radius,trees)){
      if(steer){
        let found=false;
        for(let turn=1;turn<=6&&!found;turn++)for(const sign of [side,-side]){
          const a=sign*turn*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
          next.x=clamp(p.x+dx*c-dy*s,WORLD.left+24,WORLD.left+WORLD.width-24);next.y=clamp(p.y+dx*s+dy*c,WORLD.top+24,WORLD.top+WORLD.height-24);
          if(clearOfTrees(next,radius,trees)){found=true;break;}
        }
        if(!found)break;
      }else{
        for(const t of trees){const x=next.x-t.x,y=next.y-t.y,d=Math.hypot(x,y),r=radius+t.radius;if(d<r&&d>1e-9){next.x=t.x+x/d*r;next.y=t.y+y/d*r;}}
        if(!clearOfTrees(next,radius,trees))break;
      }
    }
    p.x=next.x;p.y=next.y;
  }
}
