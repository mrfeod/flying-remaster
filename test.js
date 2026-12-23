const assert=require('node:assert/strict')
const simulate=require('./physics')
const vacuum=simulate([1,8,5,3,10,9.78,0],0)
const land=vacuum.at(-1)
assert.ok(Math.abs(land.t-(3+Math.sqrt(9+16*9.78))/9.78)<1e-10)
assert.ok(Math.abs(land.x-5*land.t)<1e-10)
assert.ok(vacuum.every(p=>Math.abs(p.E-vacuum[0].E)<1e-8))
for(let i=0;i<3;i++){
  const fall=simulate([2,16,0,0,.1,1,10],i)
  const end=fall.at(-1)
  assert.ok(Math.abs(end.v+Math.sqrt(.2/([.47,.5,.82][i]*40*Math.PI)))<1e-8)
  assert.ok(Math.abs(end.s-16)<1e-8)
  for(const y of [0,16])for(const v of [-10,0,10]){
    const pts=simulate([2,y,10,v,.1,100,10],i)
    assert.equal(pts.at(-1).y,0)
    assert.ok(pts.every((p,j)=>Number.isFinite(p.s)&&(!j||p.E<=pts[j-1].E+1e-7)))
  }
}

const {perspective,gridSVG,bodySVG}=require('./render')
const front=perspective(800,600,1,5,24,0,0)
assert.deepEqual(front.view(1,5.3),[0,-.3+(5.3-5),-24])
assert.deepEqual(front.project([0,0,-24]),[400,300])
assert.equal(front.line([1,1,1],[2,2,2]),'')
assert.match(front.line([1,1,1],[2,2,-1]),/^M[-.0-9,]+L[-.0-9,]+$/)
const state={x:5,y:3,u:2,v:-4}
for(const yaw of [-90,-45,0,45,90])for(const pitch of [-90,-15,0,30,90]){
  const camera=perspective(520,600,5,3,6,yaw,pitch)
  const grid=gridSVG(camera,7,10,1,24,state,'m')
  assert.doesNotMatch(grid,/NaN|Infinity/)
  for(const i of [0,1,2]){
    const body=bodySVG(camera,state,.3,i)
    assert.match(body,/<(path|circle)/)
    assert.doesNotMatch(body,/NaN|Infinity/)
  }
}

// Test the actual serialized SVG, including rounding to hundredths of a pixel.
const {simplifiedPath,trailSVG}=require('./render')
assert.equal(simplifiedPath([[0,0],[0,10],[0,0]]),'M0,0L0,10L0,0')
assert.equal(trailSVG(front,vacuum,vacuum[0]),'')
const crossing=[{x:0,y:0,t:0},{x:1,y:2,t:1},{x:2,y:0,t:2}]
const edge=perspective(800,600,1,0,1,0,-90)
assert.equal(trailSVG(edge,crossing,crossing.at(-1)).split('M').length,3)

function distanceToSegment([x,y],[ax,ay],[bx,by]){
  const dx=bx-ax,dy=by-ay
  const s=((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)
  const t=Math.min(1,Math.max(0,s))
  return Math.hypot(x-ax-t*dx,y-ay-t*dy)
}
const longFlight=simulate([1,16,10,10,10,1,0],0)
for(const [yaw,pitch,distance] of [[0,0,360],[65,-25,190],[-40,20,240],[0,0,90]]){
  const camera=perspective(1280,720,105,30,distance,yaw,pitch)
  const path=trailSVG(camera,longFlight,longFlight.at(-1))
  const line=path.slice(1).split('L').map(s=>s.split(',').map(Number))
  assert.ok(line.length<longFlight.length/10)
  for(const {x,y} of longFlight){
    const point=camera.project(camera.view(x,y))
    assert.ok(line.some((b,i)=>i>0&&distanceToSegment(point,line[i-1],b)<.41))
  }
}
