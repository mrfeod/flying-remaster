'use strict'
// Camera-space vectors, with the eye at zero looking down the negative Z axis.
const addScaled=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function normalize(a){
  const length=Math.hypot(...a)||1
  return a.map(x=>x/length)
}
const decimal=x=>Math.round(x*100)/100
const pair=([x,y])=>decimal(x)+','+decimal(y)
const near=.1

function perspective(w,h,cx,cy,distance,yaw,pitch){
  const rad=Math.PI/180, a=yaw*rad
  const b=Math.cos(a-Math.PI)*pitch*rad, c=Math.sin(a-Math.PI)*pitch*rad
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
  // Flying's original model-view order: translate, Ry, Rx, Rz, center.
  function rotate(x,y,z){
    const u=cc*x-sc*y,v=sc*x+cc*y,q=sb*v+cb*z
    return [ca*u+sa*q,cb*v-sb*z,ca*q-sa*u]
  }
  function view(x,y,z=0){
    const q=rotate(x-cx,y-cy,z)
    q[1]-=.3
    q[2]-=distance
    return q
  }
  const focal=h/(2*Math.tan(Math.PI/12))
  const project=([x,y,z])=>[w/2-focal*x/z,h/2+focal*y/z]
  function line(a,b){
    if(a[2]>-near&&b[2]>-near)return ''
    if(a[2]>-near)a=clip(a,b)
    if(b[2]>-near)b=clip(b,a)
    return 'M'+pair(project(a))+'L'+pair(project(b))
  }
  return {rotate,view,project,line,focal,w,h}
}

function clip(a,b){
  const t=(-near-a[2])/(b[2]-a[2])
  return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),-near]
}

// Iterative Douglas–Peucker in screen space. Compare against finite segments
// so a vertical throw that doubles back keeps its highest point.
function simplifiedPath(vertices){
  if(vertices.length<2)return ''
  const stack=[vertices.length-1]
  let first=0,path='M'+pair(vertices[0])
  while(stack.length){
    const last=stack.at(-1)
    const [x,y]=vertices[first]
    const dx=vertices[last][0]-x,dy=vertices[last][1]-y
    const length2=dx*dx+dy*dy
    let worst=.4*.4,split=0
    for(let i=first+1;i<last;i++){
      const u=vertices[i][0]-x,v=vertices[i][1]-y
      const k=length2?Math.max(0,Math.min(1,(u*dx+v*dy)/length2)):0
      const ex=u-k*dx,ey=v-k*dy
      const error=ex*ex+ey*ey
      if(error>worst){worst=error;split=i}
    }
    if(split)stack.push(split)
    else{
      first=stack.pop()
      path+='L'+pair(vertices[first])
    }
  }
  return path
}

// Clip before simplifying. Never connect runs separated by the near plane.
function trailSVG(camera,points,p){
  if(!p.t)return ''
  const {view,project}=camera
  const run=[]
  let path='',prev
  for(let i=0;;i++){
    const q=i<points.length&&points[i].t<p.t?points[i]:p
    const next=view(q.x,q.y)
    if(next[2]<=-near){
      if(prev&&prev[2]>-near)run.push(project(clip(prev,next)))
      run.push(project(next))
    }else if(run.length){
      run.push(project(clip(next,prev)))
      path+=simplifiedPath(run)
      run.length=0
    }
    if(q===p)break
    prev=next
  }
  return path+simplifiedPath(run)
}

function gridSVG(camera,W,H,step,base,p,m){
  const {view,project,line}=camera
  const unit=step===1?1:base/60, extra=step===1?1:3
  let grid='',labels=''
  // Use the projected local XY basis for text, preserving the axis tilt.
  function label(text,x,y){
    const s=unit/100
    const a=view(x,y),b=view(x+s,y),d=view(x,y-s)
    if(Math.max(a[2],b[2],d[2])>-near)return
    const [u,v]=project(a),[bx,by]=project(b),[dx,dy]=project(d)
    const det=(bx-u)*(dy-v)-(by-v)*(dx-u)
    if(Math.abs(det)<.002)return
    const matrix=[bx-u,by-v,dx-u,dy-v,u,v].map(n=>n.toFixed(5)).join(' ')
    labels+='<text transform="matrix('+matrix+')">'+text+'</text>'
  }
  const tick=i=>step===1?String(i).padStart(2,'\u00a0'):String(i)
  for(let i=step;i<=W;i+=step){
    grid+=line(view(i,0),view(i,H))
    if(p.x<=80||i%2)label(tick(i),i-(step===1 ? .5:.4*unit),step===1?-.6:-unit)
  }
  for(let i=step;i<=H;i+=step){
    grid+=line(view(0,i),view(W,i))
    if(p.x<=80||i%2)label(tick(i),-unit,i-(step===1 ? .2:0))
  }
  label('X, '+m,W+extra,step===1?-.6:-unit)
  label('Y, '+m,-1.5*unit,H+extra)
  const axes=line(view(-1,0),view(W+extra,0))+line(view(0,-1),view(0,H+extra))
  return '<path stroke="black" d="'+grid+'"/><path stroke="black" stroke-width="3" d="'+axes+'"/>'+
    '<g font-family="Arial,sans-serif" font-size="54" font-weight="bold">'+labels+'</g>'
}

// Lighting is fixed in world coordinates. Evaluate it on the actual surface normals.
function bodySVG(camera,p,r,shape){
  const {rotate,view,project,focal,w,h}=camera
  const center=view(p.x,p.y,r)
  if(center[2]>=-near)return ''
  const [x,y]=project(center),size=-focal*r/center[2]
  if(x < -3*size||x>w+3*size||y < -3*size||y>h+3*size)return ''
  const light=normalize(rotate(200,500,150))
  const eye=normalize(center.map(x=>-x))
  const halfway=normalize(addScaled(light,eye,1))
  if(shape===0){
    const highlight=halfway[2]>0 ? .18:0
    const fx=.5+halfway[0]*.44,fy=.5-halfway[1]*.44
    const stops=[[0,'#abe853'],[.23,'#91dc15'],[.65,'#659f00'],[1,'#508100']]
    const shading=stops.map(([offset,color])=>'<stop offset="'+offset+'" stop-color="'+color+'"/>').join('')
    return `<defs><radialGradient id="ball" cx="${fx}" cy="${fy}" r=".77">
      ${shading}</radialGradient><radialGradient id="shine" cx="${fx}" cy="${fy}" r=".21">
      <stop stop-color="white" stop-opacity="${highlight}"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </radialGradient></defs><g transform="translate(${x} ${y})"><circle r="${size}" fill="url(#ball)"/>
      <circle r="${size}" fill="url(#shine)"/></g>`
  }
  const cone=shape===1, angle=Math.atan2(p.v,p.u)
  const axis=rotate(Math.cos(angle),Math.sin(angle),0)
  const across=rotate(-Math.sin(angle),Math.cos(angle),0),up=rotate(0,0,1)
  const bottom=addScaled(center,axis,-r*(cone?2.5/6:1.25))
  const top=addScaled(bottom,axis,2.5*r)
  const color=cone?[0,150,255]:[255,0,80]
  function shade(normal){
    const diffuse=.23+.57*Math.max(0,dot(normal,light))
    const shine=.17*Math.pow(Math.max(0,dot(normal,halfway)),36)
    return 'rgb('+color.map(c=>Math.round(255*Math.min(1,diffuse*(c/255)**2.2+shine)**(1/2.2))).join(',')+')'
  }
  function outline(vertices,normal){
    if(dot(vertices[0],normal)>=0)return ''
    const path=[]
    let a=vertices.at(-1)
    for(const b of vertices){
      if((a[2]>-near)!==(b[2]>-near))path.push(pair(project(clip(a,b))))
      if(b[2]<=-near)path.push(pair(project(b)))
      a=b
    }
    if(path.length<3)return ''
    return 'M'+path.join('L')+'Z'
  }
  function painted(path,fill,seam=false){
    if(!path)return ''
    return '<path d="'+path+'" fill="'+fill+'"'+
      (seam?' stroke="'+fill+'" stroke-width="1" stroke-linejoin="round"':'')+'/>'
  }
  const n=96,lower=[],upper=[]
  function radial(i){
    const a=i*2*Math.PI/n
    return addScaled(across.map(x=>x*Math.cos(a)),up,Math.sin(a))
  }
  for(let i=0;i<n;i++){
    const normal=radial(i)
    lower.push(addScaled(bottom,normal,r))
    if(!cone)upper.push(addScaled(top,normal,r))
  }
  // A cylinder has parallel generators. Merge the visible faces and shade
  // across the projected axis with a single continuous gradient.
  let sides='',surface=''
  const samples=[]
  const dx=axis[0]*center[2]-axis[2]*center[0]
  const dy=axis[1]*center[2]-axis[2]*center[1]
  const length=Math.hypot(dx,dy)||1
  const ux=dy/length,uy=dx/length
  for(let i=0;i<n;i++){
    const j=(i+1)%n,normal=radial(i+.5)
    if(cone){
      const slope=normalize(addScaled(normal,axis,.4))
      sides+=painted(outline([lower[i],lower[j],top],slope),shade(slope),true)
    }else{
      const path=outline([lower[i],lower[j],upper[j],upper[i]],normal)
      if(!path)continue
      surface+=path
      const [u,v]=project(addScaled(center,normal,r))
      samples.push({pos:(u-x)*ux+(v-y)*uy,color:shade(normal)})
    }
  }
  if(surface){
    samples.sort((a,b)=>a.pos-b.pos)
    const start=samples[0].pos,end=samples.at(-1).pos
    const stops=samples.map(s=>'<stop offset="'+((s.pos-start)/(end-start||1))+'" stop-color="'+s.color+'"/>').join('')
    sides=`<defs><linearGradient id="side" gradientUnits="userSpaceOnUse"
      x1="${x+start*ux}" y1="${y+start*uy}" x2="${x+end*ux}" y2="${y+end*uy}">${stops}</linearGradient></defs>`+
      painted(surface,'url(#side)')
  }
  const back=axis.map(x=>-x)
  return sides+painted(outline(lower,back),shade(back))+
    (cone?'':painted(outline(upper,axis),shade(axis)))
}

if(typeof module!=='undefined')module.exports={perspective,gridSVG,bodySVG,trailSVG,simplifiedPath}
