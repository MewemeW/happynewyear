export function random(seed){
  return ()=> (seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
}
export function layer(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}
export function glow(ctx,x,y,r,color,alpha=1) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(.35,color+'66')
  g.addColorStop(1,color+'00')
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha*=alpha
  ctx.fillStyle=g
  ctx.fillRect(x-r,y-r,r*2,r*2)
  ctx.restore()
}
export function spark(c,x,y,s,color) {
  c.fillStyle=color
  c.fillRect(x-s,y,2*s+1,1)
  c.fillRect(x,y-s,1,2*s+1)
  if(s>=3)c.fillRect(x-1,y-1,3,3)
  c.fillStyle='#fffce2'
  c.fillRect(x,y,1,1)
}
export function world(w,h) {
  const rand=random(2027), n=max=>Math.floor(rand()*max)
  const horizon=Math.round(.759*h), portrait=w<h, scale=Math.min(h/310,w/365)
  const bg=layer(w,h), fg=layer(w,h), lights=[], ripples=[], stars=[]
  let c=bg
  function rect(x,y,a,b,color) {
    c.fillStyle=color
    c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))
  }
  function gradient(y,b,stops) {
    const g=c.createLinearGradient(0,y,0,b)
    for(const [at,color] of stops)g.addColorStop(at,color)
    rect(0,y,w,b-y,g)
  }
  gradient(0,horizon,[[0,'#08092b'],[.34,'#161448'],[.59,'#312274'],[.76,'#6b398e'],[.9,'#df5b91'],[1,'#ffb56e']])
  glow(c,w*.53,horizon,w*.36,'#fa4752',.24)
  // Stair-stepped banks of violet clouds backlit by the city.
  for (let j=0;j<32;j++){
    const x=n(w+60)-30, y=Math.floor(h*(.38+rand()*.32))
    const a=5+n(22),b=2+n(6)
    c.globalAlpha=.09+rand()*.18
    for(let k=-b;k<=b;k+=2){
      const dx=Math.floor(a*Math.sqrt(1-k*k/b/b)) + n(7)
      rect(x-dx,y+k,dx*2,2,k>=b-2?'#f87bc2':'#593596')
    }
    rect(x-a-8,y+b+3,a+n(30),1,'#f77aba')
    c.globalAlpha=1
  }
  for(let i=0;i<w*h/390;i++){
    const x=n(w),y=n(h*.7)
    if(rand()<.255)stars.push([x,y,rand()*7,rand()<.17?2:1])
    else rect(x,y,1,1,['#7a76b8','#585393','#afb2e4','#ffcf97','#a17ad0'][n(5)])
  }
  for (let i=0;i<3;i++){
    const color=['#6c3c83','#492d75','#302057'][i]
    let v=0
    for(let x=0;x<w;x++){
      v=.95*v+rand()*2-1
      const b=(.6+Math.abs(x/w-.5))*((3-i)*8+Math.sin(x*.049+i)*5+Math.cos(x*.077+i)*4)+v
      rect(x,horizon,1,-Math.round(b*scale),color)
    }
  }
  function tower(x,y,width,height,far) {
    let side=far?'#432569':'#221a4c',front=far?'#583179':'#332363'
    rect(x,y-height,width,height,side)
    rect(x,y-height,width*.65,height,front)
    rect(x,y-height,width,1,far?'#9c4d8f':'#855bb4')
    if(n(3)===0) rect(x+2,y-height-2,width*.45,2,side)
    if(n(4)===0){
      rect(x+2,y-height-5,1,5,front)
      rect(x+2,y-height-5,1,1,'#ff6c80')
    }
    for(let j=y-height+2;j<y-1;j+=3){
      for(let i=x+1;i<x+width-1;i+=3){
        if(n(3)===0)continue
        rect(i,j,1+n(2),1,far?['#ff9587','#b15596','#b379bd'][n(3)]:['#ffcb77','#f6875c','#9379dc','#735bb4','#ffc3a0'][n(5)])
      }
    }
  }
  for(let j=0;j<2;j++){
    for(let x=0;x<w;){
      const width=4+n(11), ht=4+n((j?24:33)*(.51+Math.abs(x/w-.5)*1.4)*scale)
      tower(x,horizon,width,ht,!j)
      x+=width+n(2)
    }
  }
  // A lantern-lit pagoda on the farther bank.
  function pagoda(x,y,s){
    c.save()
    c.translate(Math.round(x),y)
    c.scale(s,s)
    rect(-1,-86,2,33,'#281743')
    for(let t=0;t<4;t++)rect(-t,-85+t*3,1+t*2,1,'#ffb35f')
    for(let i=0;i<5;i++) {
      const b=-57+i*12, a=7+i*2
      rect(-a,b,a*2+1,12,'#692044')
      rect(-a,b+3,a*2,5,'#f67735')
      for(let k=-a;k<=a;k+=3){
        rect(k,b+3,1,5,'#ffda64')
        rect(k+1,b+2,1,9,'#41152e')
      }
      for(let k=-a-6;k<=a+6;k++){
        let d=Math.abs(k), roof=Math.round((1-Math.min(1,d/(a+3)))**2*(i?6:14)+Math.max(0,d-a-3)**2*.38)
        rect(k,b-roof,1,3,'#191335')
        rect(k,b-roof-1,1,1,'#99629c')
        rect(k,b-roof+2,1,1,'#e5743b')
      }
      rect(-a-3,b+9,a*2+7,2,'#281634')
      rect(-a-3,b+9,a*2+7,1,'#ffbb52')
      for(const side of [-1,1]){
        rect(side*(a+4),b+3,2,3,'#ff6248')
        glow(c,side*(a+4),b+4,6,'#f54612',.5)
      }
    }
    c.restore()
  }
  pagoda(w*.783,horizon,Math.min(1,scale))
  pagoda(w*.125,horizon,Math.min(.68,scale*.68))
  // Tiled eaves and windows at the water's edge.
  for(let x=-5;x<w;){
    const a=7+n(13),y=horizon-4-n(9)
    rect(x,y,a,horizon-y,'#180f35')
    for(let k=0;k<a;k++){
      const d=Math.round(Math.abs(k-a/2))
      rect(x+k,y+(d<a/3?0:-1)-2,1,4,'#1e1239')
      rect(x+k,y-2-(d>=a/3?1:0),1,1,'#7d4882')
      if(k%3 && n(3))rect(x+k,y+3,1,3,n(2)?'#ff994a':'#ffe687')
    }
    x+=a-1
  }
  for(let i=0;i<w*.32;i++){
    let x=n(w),y=horizon-1-n(4)
    let color=['#ffd252','#ff6236','#fe77af','#ffecac'][n(4)]
    rect(x,y,2,1,color)
    glow(c,x,y,4,'#ff5323',.4)
    lights.push([x,y,rand()*9])
  }
  gradient(horizon,h,[[0,'#79458d'],[.16,'#4d317f'],[.53,'#261e5b'],[1,'#0e1032']])
  for(let i=0;i<w/3;i++){
    let x=n(w), depth=n(h-horizon)
    let color=['#ffa74c','#ff7545','#dc78cf','#ffee8e','#6952ce'][n(5)]
    for(let y=0;y<depth;y+=1+n(4)){
      c.globalAlpha=(1-y/(h-horizon))**2*rand()*.86
      const dx=n(3+y*.15)
      rect(x+dx-y*.08,horizon+y,1+n(3+y*.13),1,color)
    }
  }
  c.globalAlpha=1
  for(let i=0;i<w*.62;i++)ripples.push([n(w),horizon+n(h-horizon),rand()*7,1+n(6)])
  // Foreground roofs, each tile catches the light along its upper edge.
  c=fg
  function roof(start,y,width,slope) {
    for(let i=0;i<width;i++){
      const b=y+Math.round(i*slope)
      rect(start+i,b,1,h-b,'#0d0b24')
      rect(start+i,b,1,1,'#b46d95')
      rect(start+i,b+1,1,2,'#5c477a')
      for(let j=5;j<h-b;j+=8){
        let rib=(i+j*2)%12
        rect(start+i,b+j,1,6,rib<3?'#302553':'#1b1738')
        rect(start+i,b+j,1,1,rib<4?'#473566':'#292449')
      }
    }
  }
  const edge=Math.floor(w*(portrait?.35:.27)), base=Math.floor(h*(portrait?.815:.9))
  roof(-5,base,edge+5,0)
  roof(edge,base,w-edge,.52)
  roof(Math.floor(w*.58),h,Math.ceil(w*.43),-.36*h/w)
  function cat(x,y,dark){
    const fur=dark?'#28203f':'#ffe4c4', shadow=dark?'#17142c':'#dda18d'
    const rim=dark?'#ad657d':'#fff7d7',scarf=dark?'#ffaf37':'#f4433d'
    const rows=[
      '  r             r  ',
      '  rr           rr  ',
      '  rfr         rfr  ',
      '  rffrrrrrrrrrffr  ',
      '  rfffffffffffffr  ',
      ' rfffffffffffffffr ',
      ' rfffffffffffffffr ',
      'rfffffffffffffffffr',
      'rfffffffffffffffffr',
      'sfffffffffffffffffs',
      ' sfffffffffffffffs ',
      '  ssfffffffffffss  ',
      '   aaaaaaaaaaaaa   ',
      '    aaaaaaaaaaa    ',
      '    rfffffffffs    ',
      '   rfffffffffffs   ',
      '   rfffffffffffs   ',
      '  rfffffffffffffs  ',
      '  rfffffffffffffs  ',
      '  sfffffffffffffs  ',
      '  ssfffffffffffss  ',
      '   sssssssssssss   ']
    c.save()
    c.translate(x,y)
    c.scale(dark?-1:1,1)
    const colors={r:rim,s:shadow,f:fur,a:scarf}
    for(let pass=0;pass<2;pass++)rows.forEach((row,j)=>[...row].forEach((p,i)=>{
      if(p===' ')return
      if(!pass)rect(i-10,j-23,3,3,'#100d23')
      else rect(i-9,j-22,1,1,colors[p])
    }))
    if(!dark){
      for(let i=0;i<3;i++)rect(-4+i*3,-18,2,i===1?4:3,'#f5aa67')
      rect(-7,-9,3,5,'#d93241')
      rect(-8,-6,3,3,'#ec3737')
    }
    for(let k=0;k<15;k++){
      let top=Math.round(Math.sin(k*.34)*2)
      rect(-6-k,top-3,2,4,'#0e0a20')
      rect(-6-k,top-2,2,2,k%6<3 && !dark?'#f5aa67':fur)
    }
    c.restore()
  }
  const zoom=portrait?1:1.25
  c=layer(64,26)
  c.translate(32,22)
  cat(-10,0,false)
  cat(10,0,true)
  fg.imageSmoothingEnabled=false
  fg.drawImage(c.canvas,Math.floor(edge*.61-32*zoom),base-Math.round(22*zoom)-1,64*zoom,Math.round(26*zoom))
  c=fg
  // Lanterns strung from the right, above the near roof.
  function lantern(x,y,size){
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    rect(0,-11,1,30,'#28112d')
    rect(-1,12,3,7,'#ee4534')
    rect(0,13,1,6,'#ff9d25')
    rect(-5,-10,11,20,'#47152d')
    rect(-4,-10,9,20,'#ffbb39')
    rect(-6,-8,13,17,'#b8143d')
    rect(-8,-6,17,13,'#e82932')
    rect(-9,-4,19,9,'#cc1c3d')
    rect(-6,-7,13,15,'#ff5527')
    rect(-4,-8,9,17,'#ff9224')
    rect(-2,-8,5,17,'#ffcd46')
    rect(-1,-6,3,12,'#fff394')
    for(let i of [-7,-4,3,6])rect(i,-5,1,12,'#d72e2266')
    glow(c,0,0,24,'#f7310b',.45)
    c.restore()
  }
  const reach=w-Math.round(w*.783)
  const line=i=>Math.round(h*.712-((i/reach)**2)*h*.14)
  for(let i=0;i<=reach;i++){
    rect(w-reach+i,line(i),1,2,'#160f28')
    if(i%6===0)rect(w-reach+i,line(i)+2,1,1,'#ffd289')
  }
  for(let j=0;j<3;j++){
    let d=Math.round(reach*[.12,.53,.87][j]),x=w-reach+d
    let s=(portrait?.62:1)*[.66,1,1.42][j]
    rect(x,line(d),1,14*s,'#160f28')
    lantern(x,line(d)+Math.round(16*s),s)
  }
  return function paint(ctx,t){
    ctx.drawImage(bg.canvas,0,0)
    for(let [x,y,p,s] of stars) {
      ctx.globalAlpha=.6+.4*Math.sin(t*1.7+p)
      if(s>1)glow(ctx,x,y,6,'#ff9062',.35)
      spark(ctx,x,y,s,s>1?'#ffe399':'#aec7ff')
    }
    for(let [x,y,p] of lights){
      ctx.globalAlpha=.55+.4*Math.sin(t*2+p)
      ctx.fillStyle='#fff2aa'
      ctx.fillRect(x,y,1,1)
    }
    for(let [x,y,p,len] of ripples){
      const phase=p+t*2
      ctx.globalAlpha=.22+.21*Math.sin(phase)
      ctx.fillStyle=p>4?'#ffa781':'#9997fb'
      ctx.fillRect(x+Math.round(2*Math.cos(phase)),y,len,1)
    }
    ctx.globalAlpha=1
    ctx.drawImage(fg.canvas,0,0)
  }
}
