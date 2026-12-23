'use strict'
const $=s=>document.querySelector(s)
const scene=$('#scene'),shape=$('#shape'),chart=$('#chart'),panes=$('#panes'),plots=$('#plots')
let en=false,mode=0,following=false,t=0,last=0,frame,points,end,peak
let yaw=0,pitch=0,zoom=1
const tr=(ru,eng)=>en?eng:ru
const params=[
 ['Радиус R','Radius R',1,.01,2,.01,'м','m'],
 ['Высота y₀','Height y₀',8,0,16,1,'м','m'],
 ['Скорость vₓ₀','Velocity vₓ₀',5,0,10,1,'м/с','m/s'],
 ['Скорость vᵧ₀','Velocity vᵧ₀',0,-10,10,1,'м/с','m/s'],
 ['Масса m','Mass m',10,.1,100,.1,'кг','kg'],
 ['Ускорение g','Gravity g',9.78,1,100,.01,'м/с²','m/s²'],
 ['Плотность ρ','Density ρ',1.29,0,10,.01,'кг/м³','kg/m³']
]
const ranges=params.map(([ru,eng,v,min,max,step])=>{
  const row=document.createElement('div')
  row.className='row'
  row.innerHTML='<label><span></span><input type="number"></label><input type="range">'
  $('#fields').append(row)
  const [num,range]=row.querySelectorAll('input')
  for(const input of [range,num]) Object.assign(input,{min,max,step,value:v})
  function sync(){
    num.value=range.value
    range.style.setProperty('--p',100*(range.value-min)/(max-min)+'%')
  }
  sync()
  range.oninput=()=>{sync();reset()}
  num.onchange=()=>{if(num.value)range.value=num.value;sync();reset()}
  num.onkeydown=e=>{if(e.key==='Enter')num.blur()}
  return range
})
function options(el,items){
  const i=el.selectedIndex
  el.replaceChildren(...items.map(name=>new Option(name)))
  el.selectedIndex=Math.max(0,i)
}
function language(english){
  en=english
  document.documentElement.lang=en?'en':'ru'
  $('#langs').querySelectorAll('button').forEach((b,i)=>{
    b.classList.toggle('active',Boolean(i)===en)
    b.onclick=()=>language(Boolean(i))
  })
  $('#graphs span').textContent=tr('Графики','Graphs')
  $('#help').textContent=tr('Справка','Help')
  $('#close').title=tr('Закрыть график','Close graph')
  $('#back').title=tr('Вернуться к полёту','Return to flight')
  for(const handle of document.querySelectorAll('.handle'))handle.title=tr('Перетащите к краю рабочей области или нажмите для обмена местами','Drag to a workspace edge or click to swap')
  helpText()
  $('h2').textContent=tr('Параметры','Parameters')
  $('#view').textContent=tr('Сбросить вид','Reset view')
  $('#follow').textContent=tr('Следить','Follow')
  options(shape,tr(['Сфера','Конус','Цилиндр'],['Sphere','Cone','Cylinder']))
  options(chart,tr(['Энергия от времени','Энергия от пути','X от времени','Y от времени'],['Energy vs time','Energy vs distance','X vs time','Y vs time']))
  ranges.forEach((range,i)=>{
    const [a,b,,,,,ru,eng]=params[i]
    const name=tr(a,b)+', '+tr(ru,eng)
    range.parentNode.querySelector('span').textContent=name
    range.setAttribute('aria-label',name)
  })
  draw()
}
function reset(){
  cancelAnimationFrame(frame)
  mode=t=0
  points=simulate(ranges.map(r=>+r.value),shape.selectedIndex)
  end=points.at(-1)
  peak=points.reduce((y,p)=>Math.max(y,p.y),0)
  draw()
}
function tick(now){
  t=Math.min(end.t,t+Math.max(0,now-last)/1000)
  last=now
  if(t>=end.t)mode=3
  else frame=requestAnimationFrame(tick)
  draw()
}
function play(){
  mode=1
  last=performance.now()
  frame=requestAnimationFrame(tick)
  draw()
}
shape.onchange=reset
$('#start').onclick=()=>{
  if(mode===1||mode===2)return reset()
  t=0
  play()
}
$('#pause').onclick=()=>{
  if(mode===2)return play()
  cancelAnimationFrame(frame)
  mode=2
  draw()
}
$('#follow').onclick=()=>{
  following=!following
  $('#follow').classList.toggle('active',following)
  draw()
}
$('#view').onclick=()=>{
  yaw=pitch=0
  zoom=1

  draw()
}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
scene.onpointerdown=e=>{if(e.button===0&&!e.ctrlKey)scene.setPointerCapture(e.pointerId)}
scene.onpointermove=e=>{
  if(!scene.hasPointerCapture(e.pointerId))return
  yaw=clamp(yaw+e.movementX,-90,90)
  pitch=clamp(pitch-e.movementY,-90,90)
  draw()
}
scene.onwheel=e=>{
  hideMenu()
  e.preventDefault()
  zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.5,4)
  draw()
}

function current(){
  let i=0,j=points.length-1
  if(t>=end.t)return end
  while(j-i>1){
    const mid=(i+j)>>1
    if(points[mid].t<=t)i=mid
    else j=mid
  }
  const a=points[i],b=points[j],p={}
  for(const key in a)p[key]=a[key]+(b[key]-a[key])*(t-a.t)/(b.t-a.t)
  return p
}
const readouts=['t','x','y','u','v'].map(key=>{
  const box=document.createElement('div')
  const label=document.createElement('small'),value=document.createTextNode('')
  box.append(label,value)
  $('footer').append(box)
  return {key,label,value}
})
let lastMode,lastLanguage
function updateControls(p,m,s){
  if(lastLanguage!==en){
    const labels=[tr('Время','Time')+', '+s,'X, '+m,'Y, '+m,'vₓ, '+m+'/'+s,'vᵧ, '+m+'/'+s]
    readouts.forEach(({label},i)=>label.textContent=labels[i])
  }
  if(lastMode!==mode||lastLanguage!==en){
    $('#state').textContent=tr(['Готово к старту','Полёт','На паузе','Полёт завершён'],['Ready','In flight','Paused','Landed'])[mode]
    $('#start').textContent=mode===1||mode===2?tr('■  Стоп','■  Stop'):tr('▶  Старт','▶  Start')
    $('#pause').disabled=!mode||mode===3
    $('#pause').textContent=mode===2?tr('Дальше','Resume'):tr('Ⅱ  Пауза','Ⅱ  Pause')
    lastMode=mode
    lastLanguage=en
  }
  for(const {key,value} of readouts){
    const text=format(p[key])
    if(value.data!==text)value.data=text
  }
}
function draw(){
  const p=current(),m=tr('м','m'),s=tr('с','s')
  updateControls(p,m,s)
  if(!plots.hidden)graph(p)
  if(scene.hidden)return
  const w=scene.clientWidth,h=scene.clientHeight
  if(!w||!h)return

  const ymax=Math.max(p.y,p.v<0&&points[0].v>0?peak:points[0].y)
  const step=p.x<19&&ymax<19?1:5
  const W=(Math.floor(p.x/step)+2)*step,H=(Math.floor(ymax/step)+2)*step
  const cx=following?p.x:(p.x+2)/2,cy=following?p.y:(ymax+2)/2
  // FlyingMain.cpp stores scale as an int. Only manual zoom changes
  // the camera distance independently of the model and lettering.
  const scale=Math.trunc(Math.max(3*ymax,1.7*p.x))
  const base=scale<=15?18:scale
  const radius=base/80
  const distance=base/zoom
  const camera=perspective(w,h,cx,cy,distance,yaw,pitch)
  const svg=$('#drawing')
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  svg.setAttribute('aria-label',$('#title').textContent)
  const gridKey=[w,h,cx,cy,distance,yaw,pitch,W,H,step,base,p.x>80,m].join('/')
  const grid=$('#grid')
  if(grid.dataset.key!==gridKey){
    grid.innerHTML=gridSVG(camera,W,H,step,base,p,m)
    grid.dataset.key=gridKey
  }
  $('#trail').setAttribute('d',trailSVG(camera,points,p))
  $('#object').innerHTML=bodySVG(camera,p,radius,shape.selectedIndex)
}
function format(n){return n.toFixed(2).replace('.',en?'.':',')}

let chartCache
function graph(p=current()){
  const svg=$('#plot'),w=svg.clientWidth,h=svg.clientHeight
  if(w<=88||h<=78)return
  const index=chart.selectedIndex
  if(!chartCache||chartCache.points!==points||chartCache.index!==index||
     chartCache.w!==w||chartCache.h!==h||chartCache.en!==en){
    chartCache=prepareChart(svg,w,h,index)
  }
  const {X,values}=chartCache
  const u=X(p)
  $('#visiblePart').setAttribute('width',u)
  $('#cursor').setAttribute('d','M'+u+' 32V'+(h-46))
  for(const {key,node} of values){
    const text=format(p[key])
    if(node.data!==text)node.data=text
  }
}

function prepareChart(svg,w,h,index){
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  svg.setAttribute('aria-label',chart.value)
  const energy=index<2
  const keys=energy?['K','U','E']:[index===2?'x':'y']
  const colors=energy?['#0000ff','#00ce00','#ff0000']:['#00b800']
  const x=index===1?'s':'t',maxX=end[x]||1
  const maxY=(energy?points[0].E:index===2?end.x:peak)||1
  const width=w-88,height=h-78
  const unit=tr('м','m')
  const axes=$('#plotAxes')
  const text=(x,y,value)=>'<text x="'+x+'" y="'+y+'">'+value+'</text>'
  let lines='',labels=text(65,17,energy?tr('Энергия, Дж','Energy, J'):keys[0].toUpperCase()+', '+unit)
  labels+=text(w/2,h-4,index===1?tr('Путь, м','Distance, m'):tr('Время, с','Time, s'))
  const count=width<220?2:4
  for(let i=0;i<=count;i++){
    const u=65+width*i/count,v=32+height*(1-i/count)
    lines+='M'+u+' 32V'+(h-46)+'M65 '+v+'H'+(w-23)
    labels+=text(u,h-27,format(maxX*i/count))+text(31,v+4,format(maxY*i/count))
  }
  axes.innerHTML='<path stroke="#ccc" d="'+lines+'"/>'+labels
  const X=q=>decimal(65+width*q[x]/maxX)
  const Y=(q,k)=>decimal(h-46-height*q[k]/maxY)
  const curves=$('#curves')
  $('#visiblePart').setAttribute('height',h)
  for(let i=keys.length;i<3;i++)curves.children[i].removeAttribute('d')
  const names=tr(['Кинетическая','Потенциальная','Полная'],['Kinetic','Potential','Total'])
  const legend=$('#legend')
  legend.replaceChildren()
  const values=keys.map((key,i)=>{
    const path='M'+points.map(q=>X(q)+','+Y(q,key)).join(' ')
    curves.children[i].setAttribute('d',path)
    curves.children[i].setAttribute('stroke',colors[i])
    const span=document.createElement('span'),node=document.createTextNode('')
    span.style.color=(!energy||key==='U')?'#078407':colors[i]
    span.append((energy?names[i]:key.toUpperCase())+' ',node,' '+(energy?tr('Дж','J'):unit))
    if(i)legend.append(' · ')
    legend.append(span)
    return {key,node}
  })
  return {points,index,w,h,en,X,values}
}
function addGraphCaptions(copy,width,height){
  const legend=Array.from($('#legend').querySelectorAll('span'))
  const total=height+40+legend.length*22
  copy.setAttribute('viewBox','0 -32 '+width+' '+total)
  copy.setAttribute('width',width)
  copy.setAttribute('height',total)
  copy.insertAdjacentHTML('afterbegin','<rect y="-32" width="'+width+'" height="'+total+'" fill="white"/>')
  function caption(value,y,color){
    const label=document.createElementNS(copy.namespaceURI,'text')
    label.setAttribute('x',10)
    label.setAttribute('y',y)
    label.setAttribute('fill',color)
    label.setAttribute('font-family','sans-serif')
    label.setAttribute('font-size','14')
    label.textContent=value
    copy.append(label)
  }
  caption(chart.value,-10,'black')
  legend.forEach((span,i)=>caption(span.textContent,height+18+i*22,span.style.color))
}
function snapshot(source){
  const copy=source.cloneNode(true)
  const {width,height}=source.viewBox.baseVal
  const isGraph=source.id==='plot'
  const name=isGraph?chart.value:shape.value
  if(isGraph){
    addGraphCaptions(copy,width,height)
  }else{
    copy.setAttribute('width',width)
    copy.setAttribute('height',height)
    copy.insertAdjacentHTML('afterbegin','<rect width="100%" height="100%" fill="#e6e6e6"/>')
    copy.querySelector('#grid').removeAttribute('data-key')
  }
  const xml=new XMLSerializer().serializeToString(copy)
  return {name,svg:new Blob([xml],{type:'image/svg+xml'})}
}

// Rasterize only the captured SVG, and only for PNG or the clipboard.
async function rasterize(svg){
  const url=URL.createObjectURL(svg)
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    const scale=Math.min(2,4096/Math.max(image.width,image.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.round(image.width*scale)
    canvas.height=Math.round(image.height*scale)
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(),'image/png'))
  }finally{
    URL.revokeObjectURL(url)
  }
}
function download(blob,name){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}

const menu=$('#imageMenu'),items=[...menu.querySelectorAll('button')]
let captured,menuOwner,noticeTimer
function notice(message){
  const el=$('#notice')
  el.textContent=message
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>el.textContent='',3500)
}
function hideMenu(restore=false){
  if(menu.hidden)return
  menu.hidden=true
  captured=null
  if(restore)menuOwner.focus({preventScroll:true})
}
function openMenu(owner,source,x,y){
  menuOwner=owner
  captured=snapshot(source)
  items[0].textContent=tr('Сохранить как SVG','Save as SVG')
  items[1].textContent=tr('Сохранить как PNG','Save as PNG')
  items[2].textContent=tr('Копировать изображение','Copy image')
  menu.setAttribute('aria-label',captured.name)
  menu.hidden=false
  menu.style.left=clamp(x,4,innerWidth-menu.offsetWidth-4)+'px'
  menu.style.top=clamp(y,4,innerHeight-menu.offsetHeight-4)+'px'
  items[0].focus({preventScroll:true})
}
for(const [owner,source] of [[scene,$('#drawing')],[$('.plotArea'),$('#plot')]]){
  owner.oncontextmenu=e=>{
    e.preventDefault()
    openMenu(owner,source,e.clientX,e.clientY)
  }
  owner.onkeydown=e=>{
    if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){
      e.preventDefault()
      const rect=owner.getBoundingClientRect()
      openMenu(owner,source,rect.left+rect.width/2,rect.top+rect.height/2)
    }
  }
}
menu.onclick=async e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action||!captured)return
  const {name,svg}=captured
  hideMenu(true)
  try{
    if(action==='svg')download(svg,name+'.svg')
    else if(action==='png')download(await rasterize(svg),name+'.png')
    else{
      if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error('Clipboard unavailable')
      await navigator.clipboard.write([new ClipboardItem({'image/png':rasterize(svg)})])
      notice(tr('Изображение скопировано','Image copied'))
    }
  }catch{
    notice(action==='copy'?tr('Не удалось скопировать. Сохраните PNG.','Could not copy. Save as PNG instead.'):
      tr('Не удалось сохранить изображение','Could not save image'))
  }
}
menu.onkeydown=e=>{
  if(e.key==='Escape'){
    e.stopPropagation()
    hideMenu(true)
  }else if(e.key==='Tab')hideMenu(true)
  else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
    e.preventDefault()
    const i=items.indexOf(document.activeElement)
    const next=e.key==='Home'?0:e.key==='End'?items.length-1:i+(e.key==='ArrowUp'?-1:1)
    items[(next+items.length)%items.length].focus()
  }
}
document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))hideMenu()},true)
for(const event of ['blur','resize','scroll'])window.addEventListener(event,()=>hideMenu())
const helpCache=new Map()
function helpText(){
  $('#title').textContent=scene.hidden?tr('Справка','Help'):tr('Полёт тела в среде с сопротивлением','Projectile motion with drag')
  if(!scene.hidden)return
  const article=$('article')
  if(!helpCache.has(en))helpCache.set(en,buildHelp())
  const nodes=helpCache.get(en)
  if(article.firstChild!==nodes[0])article.replaceChildren(...nodes)
}
function buildHelp(){
  const article=document.createElement('article')
  article.innerHTML=tr(
    '<p>Программа представляет собой виртуальную лабораторию, в которой смоделирован полет тела в среде с сопротивлением. Изменяя размеры и форму тела, его начальное положение и скорость, а так же плотность среды и ускорение свободного падения можно пронаблюдать траекторию полета тела в условиях не только близких к земным, но и при таких, которые сложно или опасно воссоздавать в реальных условиях.</p>',
    '<p>This virtual laboratory models projectile motion in a medium with drag. Change the size and shape of the object, its starting height and velocity, the density of the medium and gravitational acceleration to explore both Earth-like conditions and situations that would be difficult or dangerous to reproduce in real life.</p>')
  const rows=helpSections[Number(en)]
  const table=[3,5,7,9].map(i=>'<tr><td>'+rows[i]+'</td><td>'+rows[i+1]+'</td></tr>').join('')
  const parts=helpObjects(en)
  const paragraphs=items=>items.map(value=>{
    const block=/^@(19|2[02468]|30)\b/.test(value)
    return '<p'+(block?' class="equations"':'')+'>'+value+'</p>'
  }).join('')
  const body='<h3>'+rows[0]+'</h3>'+paragraphs(rows.slice(1,3))+
    '<table>'+table+'</table>'+paragraphs(rows.slice(11))
  article.insertAdjacentHTML('beforeend',body.replace(/@(\d+)/g,(_,n)=>parts[n]))
  article.insertAdjacentHTML('beforeend',`
    <div class="originalProject">
      <h3>${tr('Скачать оригинальный проект 2012 года','Download the original 2012 project')}</h3>
      <a href="Flying.iso" download>Flying.iso</a> · ${tr('15,1 МБ','15.1 MB')}
    </div>`)
  return [...article.childNodes]
}
function toggleHelp(){
  scene.hidden=!scene.hidden
  $('article').hidden=$('#back').hidden=!scene.hidden
  $('#help').classList.toggle('active',scene.hidden)
  helpText()
  draw()
}
let arranged=false
function showGraph(show,index=chart.selectedIndex){
  if(!arranged)panes.classList.toggle('vertical',panes.clientWidth<680)
  panes.classList.toggle('split',show)
  $('#graphs').classList.toggle('active',show)
  plots.hidden=!show
  chart.selectedIndex=index
  draw()
}
$('#close').onclick=()=>showGraph(false)
$('#graphs').onclick=()=>showGraph(plots.hidden)
$('#help').onclick=$('#back').onclick=toggleHelp
chart.onchange=()=>graph()
window.onkeydown=e=>{
  if(/^F[15678]$/.test(e.key)){
    hideMenu()
    e.preventDefault()
    if(e.key==='F1')toggleHelp()
    else showGraph(true,+e.key.slice(1)-5)
  }
  if(e.key==='Escape'&&scene.hidden)toggleHelp()
}
const target=$('#target')
for(const handle of document.querySelectorAll('.handle')){
  const isGraph=handle.closest('section')===plots
  let start,vertical,first
  handle.onpointerdown=e=>{
    if(e.button!==0)return
    handle.setPointerCapture(e.pointerId)
    start=[e.clientX,e.clientY]
  }
  handle.onpointermove=e=>{
    if(!handle.hasPointerCapture(e.pointerId)||!start)return
    if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<6)return
    const box=panes.getBoundingClientRect()
    const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5
    vertical=Math.abs(y)>Math.abs(x)
    first=(vertical?y:x)<0
    target.hidden=false
    Object.assign(target.style,{left:vertical||first?'0':'50%',top:!vertical||first?'0':'50%',
      width:vertical?'100%':'50%',height:vertical?'50%':'100%'})
  }
  handle.onpointerup=()=>{
    if(!start)return
    if(target.hidden)panes.classList.toggle('reverse')
    else{
      panes.classList.toggle('vertical',vertical)
      panes.classList.toggle('reverse',isGraph===first)
    }
    arranged=true
    target.hidden=true
    start=null
  }
  handle.onlostpointercapture=()=>{target.hidden=true;start=null}
  handle.onclick=e=>{if(e.detail===0)panes.classList.toggle('reverse')}
}
shape.add(new Option(''))
reset()
language(false)
const observer=new ResizeObserver(draw)
observer.observe(scene)
observer.observe($('.plotArea'))
