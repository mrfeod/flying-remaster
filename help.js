// Original paragraphs and inline figures from help.chm, followed by the translation.
const helpSections=[
  [
    "Физико-математическое описание процесса",
    "Пусть тело массой @1 выпущено с некоторой начальной скоростью @2, составляющей угол @3 с горизонтом. В среде с ненулевой плотностью на него будет действовать сила сопротивления, направление которой в каждой точке траектории противоположно вектору скорости, а величина прямо пропорциональна квадрату скорости, т.е. @4.",
    "@5, где @6 – аэродинамический коэффициент тела, @7 – плотность среды, @8 – радиус тела.",
    "Форма",
    "@6",
    "@9",
    "0,47",
    "@10",
    "0,50",
    "@11",
    "0,82",
    "@12 Зафиксируем тело в произвольной точке траектории (см. рисунок), изобразим силы, действующие на него, и запишем уравнение движения:",
    "@13 или @14.",
    "Спроектировав векторы @15 и @16 на координатные оси @17 и @18, получим систему дифференциальных уравнений второго порядка:",
    "@19",
    "Для решения системы воспользуемся Классическим методом Рунге-Кутты 4 порядка:",
    "@20, @21",
    "Тогда приближенные значения в последующих точках вычисляются по итерационным формулам:",
    "@22, @23.",
    "Вычисление нового значения проходит в четыре стадии:",
    "@24,<br>@25;",
    "@26,<br>@27;",
    "@28,<br>@29;",
    "@30,<br>@31."
  ],
  [
    "Physical and mathematical description of the process",
    "Let a body of mass @1 be launched with initial velocity @2 at an angle @3 to the horizontal. In a medium of nonzero density, the drag force at each point of the trajectory acts opposite to the velocity vector. Its magnitude is directly proportional to the square of the speed, i.e. @4.",
    "@5, where @6 is the drag coefficient of the body, @7 is the density of the medium and @8 is the radius of the body.",
    "Shape",
    "@6",
    "@9",
    "0.47",
    "@10",
    "0.50",
    "@11",
    "0.82",
    "@12 Consider the body at an arbitrary point on its trajectory (see figure), draw the forces acting on it and write the equation of motion:",
    "@13 or @14.",
    "Projecting vectors @15 and @16 onto the coordinate axes @17 and @18 gives a system of second-order differential equations:",
    "@19",
    "To solve the system, we use the classical fourth-order Runge–Kutta method:",
    "@20, @21",
    "The approximate values at subsequent points are then calculated using the iterative formulas:",
    "@22, @23.",
    "Each new value is calculated in four stages:",
    "@24,<br>@25;",
    "@26,<br>@27;",
    "@28,<br>@29;",
    "@30,<br>@31."
  ]
]

// Numbers correspond to the inline objects in help.chm.
function helpObjects(english){
  const drag=english?'drag':'сопр'
  const parts={}
  const id=x=>'<mi>'+x+'</mi>'
  const op=x=>'<mo>'+x+'</mo>'
  const num=x=>'<mn>'+x+'</mn>'
  const row=x=>'<mrow>'+x+'</mrow>'
  const sub=(x,y)=>'<msub>'+x+row(y)+'</msub>'
  const pow=(x,y)=>'<msup>'+row(x)+row(y)+'</msup>'
  const sq=x=>pow(x,num(2))
  const frac=(x,y)=>'<mfrac>'+row(x)+row(y)+'</mfrac>'
  const vec=x=>'<mover accent="true">'+id(x)+op('→')+'</mover>'
  const par=x=>op('(')+x+op(')')
  const eq=op('='),minus=op('−'),plus=op('+'),dot=op('·')
  const m=id('m'),v=id('v'),f=id('f'),g=id('g'),n=id('n')
  const force=(vector=false)=>sub(vector?vec('F'):id('F'),'<mtext>'+drag+'</mtext>')
  const gravity=m+vec('g')
  const velocity=a=>sub(v,id(a))
  const vn=(a,next=false)=>'<msubsup>'+v+id(a)+row(n+(next?plus+num(1):''))+'</msubsup>'
  const k=(a,i)=>sub(id('k'),id(a)+num(i))
  const math=(i,x)=>parts[i]='<math>'+x+'</math>'
  math(1,m)
  math(2,sub(vec('v'),num(0)))
  math(3,id('α'))
  math(4,force()+eq+f+dot+sq(v))
  math(5,f+eq+frac(num(1),num(2))+id('d')+id('ρ')+id('π')+sq(id('R')))
  math(6,id('d'))
  math(7,id('ρ'))
  math(8,id('R'))
  const outlines=['<circle cx="79" cy="16" r="13"/>','<path d="M65 16 92 3V29Z"/>','<rect x="56" y="4" width="46" height="24"/>']
  outlines.forEach((shape,i)=>{
    const name=(english?['Sphere','Cone','Cylinder']:['сфера','конус','цилиндр'])[i]
    parts[9+i]='<span class="shapeKey">'+name+'<svg aria-hidden="true" viewBox="0 0 108 32" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 16H40M32 12L40 16 32 20"/>'+shape+'</svg></span>'
  })
  parts[12]=forceDiagram(english)
  math(13,vec('F')+eq+m+vec('a'))
  math(14,gravity+plus+force(true)+eq+m+vec('a'))
  math(15,gravity)
  math(16,force(true))
  math(17,id('O')+id('x'))
  math(18,id('O')+id('y'))
  const d='<mi mathvariant="normal">d</mi>',dt=d+id('t')
  const dragPerMass=frac(f,m)
  const equations=[]
  for(const [j,a] of ['x','y'].entries()){
    const axis=id(a),va=velocity(a)
    const weight=j?minus+m+g:''
    const trig='<mi>'+(j?'sin':'cos')+'</mi>'+par(id('α'))
    const projection=sub(id('F'),'<mtext>'+drag+'</mtext>'+axis)
    const terms=[m+frac(sq(d)+axis,d+sq(id('t'))),
      (j?m+sub(g,axis)+plus:'')+projection,
      weight+minus+force()+dot+trig,
      weight+minus+f+dot+sq(v)+dot+trig,
      weight+minus+f+dot+v+dot+va,
      weight+minus+f+v+frac(d+axis,dt)]
    equations.push('<mtr><mtd>'+terms.slice(0,3).join(eq)+'</mtd></mtr>',
      '<mtr><mtd>'+eq+terms.slice(3).join(eq)+op(j?'.':';')+'</mtd></mtr>')
    const acceleration=j?minus+g+minus:minus
    math(20+j,va+op('′')+eq+acceleration+dragPerMass+v+va)
    math(22+j,vn(a,true)+eq+vn(a)+plus+frac(num(1),num(6))+
      par(k(a,1)+plus+num(2)+k(a,2)+plus+num(2)+k(a,3)+plus+k(a,4)))
    for(let stage=1;stage<=4;stage++){
      function component(axis){
        if(stage===1)return vn(axis)
        const delta=k(axis,stage-1)
        return par(vn(axis)+plus+(stage===4?delta:frac(delta,num(2))))
      }
      const speed='<msqrt>'+sq(component('x'))+plus+sq(component('y'))+'</msqrt>'
      math(24+2*(stage-1)+j,k(a,stage)+eq+id('h')+dot+
        par(acceleration+dragPerMass+dot+speed+dot+component(a)))
    }
  }
  math(19,op('{')+'<mtable columnalign="left">'+equations.join('')+'</mtable>')
  return parts
}

function forceDiagram(english){
  const title=english?'Velocity components and forces':'Проекции скорости и действующие силы'
  return `<svg class="forces" role="img" aria-label="${title}" viewBox="0 0 280 280">
    <defs><marker id="arrow" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 4 0 8Z"/></marker></defs>
    <g fill="none" stroke="currentColor" stroke-width="1.5" marker-end="url(#arrow)">
      <path d="M12 248H270"/><path d="M42 269V10"/>
      <path d="M42 198L70 139"/><path d="M28 248V198" marker-start="url(#arrow)"/>
      <path d="M148 98H252"/><path d="M148 98V28"/><path d="M148 98L252 28"/>
      <path d="M148 98V160"/><path d="M148 98L99 131"/>
    </g>
    <g stroke="currentColor" fill="none">
      <path d="M12 198H82M42 198h20a20 20 0 0 0-11-18M176 98a28 28 0 0 0-5-16"/>
      <path d="M148 28H252V98" stroke-dasharray="3 3" stroke="#888"/>
    </g>
    <circle cx="42" cy="198" r="3"/><circle cx="148" cy="98" r="3"/>
    <g stroke="currentColor" stroke-width="1" marker-end="url(#arrow)">
      <path d="M51 124h10"/><path d="M244 10h10"/><path d="M202 104h10"/>
      <path d="M124 55h10"/><path d="M168 143h10"/><path d="M50 104h11"/>
    </g>
    <g font-family="Georgia,serif" font-style="italic" font-size="16">
      <text x="260" y="268">x</text><text x="25" y="18">y</text>
      <text x="51" y="135">v<tspan dy="4" font-size="12">0</tspan></text><text x="64" y="191">α₀</text><text x="6" y="226">y₀</text>
      <text x="244" y="21">v</text><text x="179" y="91">α</text>
      <text x="202" y="115">v<tspan dy="4" font-size="12">x</tspan></text><text x="124" y="66">v<tspan dy="4" font-size="12">y</tspan></text>
      <text x="155" y="154">mg</text><text x="50" y="115">F<tspan dy="4" font-size="12">${english?'drag':'сопр'}</tspan></text>
    </g>
  </svg>`
}
