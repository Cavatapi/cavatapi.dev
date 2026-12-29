// Keep the substeps and contact rules aligned with MovingBoneMaze on the server.
const EPS=.00001;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function boneSegments(arena,time){
  const m=arena.maze,result=[],height=arena.height,wrap=y=>(y%height+height)%height;
  for(const c of m.columns)for(let slot=1;slot<m.slots;slot++){
    const y=arena.top+wrap(c.offset+c.vy*time+slot*m.pitch)+2;
    for(let copy=-1;copy<=0;copy++){
      const top=y+copy*height;
      if(top+m.segmentHeight>=arena.top&&top<=arena.top+height)result.push({x:c.x-m.thickness/2,y:top,w:m.thickness,h:m.segmentHeight,vy:c.vy});
    }
  }
  return result;
}
const touches=(s,x,y,r)=>x>=s.x-r-EPS&&x<=s.x+s.w+r+EPS&&y>=s.y-r-EPS&&y<=s.y+s.h+r+EPS;
export function moveBoneMaze(p,dx,dy,r,start,seconds,arena){
  const steps=Math.max(1,Math.ceil(Math.max(seconds/.008,Math.max(Math.abs(dx),Math.abs(dy))/3))),dt=seconds/steps;
  dx/=steps;dy/=steps;let hit=false;
  for(let i=0;i<steps;i++){
    const before=boneSegments(arena,start+i*dt),oldX=p.x,oldY=p.y;let carry=0;
    p.x=clamp(p.x+dx,arena.left+r,arena.left+arena.width-r);
    for(const s of before)if(touches(s,p.x,p.y,r)){
      if(oldX<=s.x-r+EPS&&dx>0)p.x=Math.min(p.x,s.x-r);
      else if(oldX>=s.x+s.w+r-EPS&&dx<0)p.x=Math.max(p.x,s.x+s.w+r);
    }
    p.y=clamp(p.y+dy,arena.top+r,arena.top+arena.height-r);
    for(const s of before)if(p.x>s.x-r+EPS&&p.x<s.x+s.w+r-EPS&&touches(s,p.x,p.y,r)){
      if(oldY<=s.y-r+EPS&&dy>0)p.y=Math.min(p.y,s.y-r);
      else if(oldY>=s.y+s.h+r-EPS&&dy<0)p.y=Math.max(p.y,s.y+s.h+r);
      else if(oldY>s.y-r&&oldY<s.y+s.h+r)p.y=oldY;
    }
    for(const s of before)if(touches(s,p.x,p.y,r)){carry=s.vy;break;}
    if(!carry)for(const s of boneSegments(arena,start+(i+1)*dt))if(touches(s,p.x,p.y,r)){carry=s.vy;break;}
    if(carry){
      hit=true;p.y+=carry*dt;
      if(p.y<arena.top+r-EPS)p.y=arena.top+arena.height-r;
      else if(p.y>arena.top+arena.height-r+EPS)p.y=arena.top+r;
    }
  }
  return {hit,crushed:false};
}
