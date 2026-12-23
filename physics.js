// SI units. State vector: x, y, vx, vy, distance along the trajectory.
function simulate([r,y,vx,vy,m,g,rho],shape) {
  const k = [0.47,0.5,0.82][shape]*rho*Math.PI*r*r/(2*m)
  function derivative([x,y,u,v]) {
    const speed=Math.sqrt(u*u+v*v)
    return [u,v,-k*speed*u,-g-k*speed*v,speed]
  }
  const add=(a,b,h)=>a.map((v,i)=>v+h*b[i])
  function step(a,h) {
    const b=derivative(a), c=derivative(add(a,b,h/2))
    const d=derivative(add(a,c,h/2)), e=derivative(add(a,d,h))
    return a.map((v,i)=>v+h*(b[i]+2*c[i]+2*d[i]+e[i])/6)
  }
  let t=0,a=[0,y,vx,vy,0]
  function sample([x,y,u,v,s],t) {
    const K=m*(u*u+v*v)/2, U=m*g*y
    return {x,y,u,v,s,t,K,U,E:K+U}
  }
  const points=[sample(a,t)]
  if(y===0 && vy<=0) return points
  for(;;) {
    // Resolve fast drag transients. Once at terminal velocity, motion is linear.
    const speed=Math.hypot(a[2],a[3])
    const settled=k && a[3]<0 && Math.abs(a[2])<1e-10 && Math.abs(g+k*speed*a[3])<1e-10
    if(settled) {
      points.push(sample([a[0],0,0,a[3],a[4]+a[1]],t-a[1]/a[3]))
      break
    }
    let h=Math.min(1/120,0.05/(k*speed+Math.sqrt(k*g)))
    let next=step(a,h)
    if(next[1]<=0) {
      let lo=0
      for(let j=0;j<40;j++) {
        const mid=(lo+h)/2
        if(step(a,mid)[1]>0) lo=mid
        else h=mid
      }
      next=step(a,h)
      next[1]=0
    }
    t+=h
    a=next
    points.push(sample(a,t))
    if(!a[1]) break
  }
  return points
}
if(typeof module!=='undefined') module.exports=simulate
