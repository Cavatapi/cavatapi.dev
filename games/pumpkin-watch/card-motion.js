// Semi-implicit spring integration in small steps keeps a dropped frame from
// turning a playful wobble into an unstable simulation.
export class CardSpring {
  constructor(){this.x=0;this.y=0;this.roll=0;this.scale=1;this.vx=0;this.vy=0;this.vr=0;this.vs=0;this.tx=0;this.ty=0;this.tr=0;this.ts=1;}
  step(dt){
    let remaining=Math.min(.1,Math.max(0,dt));
    while(remaining>0){const h=Math.min(remaining,1/120);remaining-=h;
      for(const [key,velocity,target] of [['x','vx','tx'],['y','vy','ty'],['roll','vr','tr'],['scale','vs','ts']]){
        this[velocity]+=(180*(this[target]-this[key])-12*this[velocity])*h;this[key]+=this[velocity]*h;
      }
    }
    return Math.abs(this.x-this.tx)+Math.abs(this.y-this.ty)+Math.abs(this.roll-this.tr)+Math.abs(this.scale-this.ts)*100+Math.abs(this.vx)+Math.abs(this.vy)+Math.abs(this.vr)+Math.abs(this.vs)>.02;
  }
  transform(){return `perspective(650px) rotateX(${this.x}deg) rotateY(${this.y}deg) rotateZ(${this.roll}deg) scale(${this.scale})`;}
}

export function cardMotion(element,{drag=false}={}){
  const spring=new CardSpring(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const hoverTilt=24;
  let frame=0,last=0,bounds=null,hover=false,focus=false,dragPoint=null;
  const tick=now=>{
    frame=0;if(!element.isConnected)return;
    if(drag&&dragPoint&&now-dragPoint.time>50){const decay=Math.exp(-Math.min(.1,(now-last)/1000)*15);spring.tx*=decay;spring.ty*=decay;spring.tr*=decay;}
    const moving=spring.step((now-last)/1000);last=now;
    element.style.transform=spring.transform();
    if(moving)frame=requestAnimationFrame(tick);else if(!hover&&!focus&&!drag)element.style.removeProperty('transform');
  };
  const wake=()=>{if(reduce.matches){element.style.removeProperty('transform');return;}if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}};
  const reset=()=>{spring.tx=spring.ty=spring.tr=0;spring.ts=focus?1.06:1;wake();};
  if(!drag){
    element.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||element.disabled)return;hover=true;bounds=element.getBoundingClientRect();spring.ts=1.09;spring.vr+=14;wake();});
    element.addEventListener('pointermove',e=>{if(!hover||!bounds)return;spring.ty=Math.max(-1,Math.min(1,(e.clientX-bounds.left)/bounds.width*2-1))*hoverTilt;spring.tx=-Math.max(-1,Math.min(1,(e.clientY-bounds.top)/bounds.height*2-1))*hoverTilt;wake();});
    element.addEventListener('pointerleave',()=>{hover=false;reset();});
    element.addEventListener('focus',()=>{focus=true;spring.ts=1.06;wake();});
    element.addEventListener('blur',()=>{focus=false;if(!hover)reset();});
    element.addEventListener('pointerdown',()=>{spring.ts=1.03;spring.vr-=22;wake();});
    element.addEventListener('pointerup',()=>{spring.ts=hover?1.09:focus?1.06:1;wake();});
    element.addEventListener('pointercancel',reset);
  }
  return {
    bump(){spring.roll=-5;spring.vr=60;wake();},
    move(x,y){
      const now=performance.now();element.style.left=`${x}px`;element.style.top=`${y}px`;
      if(dragPoint){const dt=Math.max(8,now-dragPoint.time);spring.tr=Math.max(-13,Math.min(13,(x-dragPoint.x)/dt*5));spring.ty=spring.tr*.8;spring.tx=Math.max(-10,Math.min(10,-(y-dragPoint.y)/dt*4));}
      spring.ts=1.14;dragPoint={x,y,time:now};wake();
    },
    destroy(){cancelAnimationFrame(frame);element.style.removeProperty('transform');}
  };
}
