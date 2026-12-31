import { random, glow, spark } from './world.js?v=3'

const colors=[
  ['#ff296d','#ff6999','#ffd2b3'], ['#f96c20','#ffbe39','#fff3a6'],
  ['#14acfb','#46ecff','#e1ffff'], ['#b946ff','#fe8bff','#fff0ff'],
  ['#fb4035','#ff8473','#ffe092'], ['#0cceb4','#64ffce','#fafbb4']
]

export function intensity(count) {
  const level=Math.min(6,Math.log2(Math.max(1,count)))
  return {interval:0.88/(1+level*.35), volley:1+Math.floor(level/2),
    lanterns:3+Math.round(3*level), rays:Math.round(42+level*4)}
}
export function show(canvas,{paint,cats},play,reduced){
  const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height
  const portrait=w<h
  const bursts=[], lanterns=[]
  let time=0, next=.46, step=2, mode=intensity(1)
  const unit=Math.min(h*.18,w*.16)
  function fire(x,y,color,size=1,age=-.73,seed=Math.random()*1e7,heart=false){
    const rng=random(seed)
    const rays=[]
    for(let ring=0;ring<3;ring++) {
      const total=Math.round(mode.rays*[1,.65,.34][ring])
      const offset=rng()*5
      for(let k=0;k<total;k++){
        const a=(k+rng()*.45)*Math.PI*2/total+offset
        const speed=[1,.72,.41][ring]*(.88+rng()*.2)
        rays.push({vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:1.6+rng()*1.45,
          shade:rng()<.2?2:ring%2, phase:rng()*10})
      }
    }
    if(heart){
      rays.length=0
      // Parametric heart outline with a second ring of gold embers.
      for(let k=0;k<196;k++){
        const a=k*Math.PI/98
        const speed=k%2?1:.92
        const vx=Math.sin(a)**3*speed
        const vy=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+3)/17*speed
        rays.push({vx,vy,life:2.15+rng()*.8,shade:k%3?1:2,phase:rng()*8})
      }
    }
    bursts.push({heart,x:Math.round(x*w),y:Math.round(y*h),r:size*unit,color:colors[color],rays,
      start:time-age,played:age>=0})
    if(bursts.length>26)bursts.shift()
  }

  // The first frame is already mid-celebration.
  if(portrait){
    fire(.23,.19,1,1.05,.72,324)
    fire(.78,.16,0,.88,1,128)
    fire(.72,.57,2,1.1,.82,115)
    fire(.17,.545,4,.79,1.42,416)
  } else {
    fire(.169,.325,0,1.12,.88,324)
    fire(.804,.273,1,1.02,.7,121)
    fire(.915,.5,2,.72,1.04,499)
    fire(.244,.559,1,.51,1.12,327)
    fire(.646,.104,3,.39,1.23,128)
    fire(.067,.55,2,.48,-.41)
  }
  if(reduced)bursts.forEach(b=>b.fixed=true)
  function automatic(){
    for(let j=0;j<mode.volley;j++){
      const x=(step%2===0?.07:.73)+Math.random()*.2
      const y=portrait?(step%4<2?.13+Math.random()*.08:.51+Math.random()*.11):.16+Math.random()*.38
      fire(x,y,step%6,.7+Math.random()*.49,-.72-j*.23)
      if(step%3===1 && !portrait){
        fire(.29+Math.random()*.42,step%6===1?.605:.09,(step+2)%6,.38+Math.random()*.24,-1.05)
      }
      step++
    }
    next=time+mode.interval*(.8+Math.random()*.4)
  }
  function drawBurst(b){
    const {x,y,r,color,rays,start}=b,age=b.fixed?-start:time-start
    if(age<-.72)return
    if(age<0){
      for(let i=0;i<25;i++){
        const d=(age-i*.007)/.72
        const xx=x+Math.round(Math.sin(d*7)*2+d*5)
        const yy=Math.round(y+(h*.74-y)*(.5*d*d-.5*d))
        if(yy>h*.74)continue
        c.globalAlpha=1-i/25
        if(i===0) {
          glow(c,xx,yy,8,color[0])
          spark(c,xx,yy,1,'#ffffbd')
        }else{
          c.fillStyle=i<6?color[2]:color[1]
          c.fillRect(xx,yy,1,2)
        }
      }
      c.globalAlpha=1
      return
    }
    if(!b.played){b.played=true;play()}
    if(age<2){
      glow(c,x,y,r*1.5,color[0],.35*(1-age/2))
      glow(c,x,y,r*.48,color[1],.42*(1-age/2))
    }
    if(age<.4)spark(c,x,y,Math.round(4*(1-age/.4)),color[2])
    const length=1-Math.exp(-age*2.08)
    const gravityFactor=b.heart?.019:.085
    const gravity=gravityFactor*r*age*age
    c.globalCompositeOperation='lighter'
    for(const ray of rays){
      const {vx,vy,life,shade,phase}=ray
      if(age>life)continue
      const a=Math.min(1,(life-age)*1.05)
      const headX=Math.round(x+vx*r*length)
      const headY=Math.round(y+vy*r*length+gravity)
      const flicker=Math.sin(age*14+phase)
      // Broken trails follow the same decelerating arc as the hot tip.
      for(let i=1;i<=(b.heart?3:11);i++){
        const old=age*(1-.066*i)
        const l=1-Math.exp(-old*2.08)
        if((i+Math.floor(phase))%4===0 || (i>6 && flicker<0))continue
        const px=Math.round(x+vx*r*l),py=Math.round(y+vy*r*l+gravityFactor*r*old*old)
        c.fillStyle=color[i<5?1:0]
        c.globalAlpha=a*(1-i/12)*(.91+.08*flicker)
        c.fillRect(px,py,i<4&&age<1.16?2:1,1)
      }
      c.globalAlpha=a
      c.fillStyle=color[shade]
      const width=flicker>.15&&r>32?2:1
      c.fillRect(headX,headY,width,width)
      if(flicker>.76) spark(c,headX,headY,phase<1.3?2:1,color[1])
      else if(flicker>0){c.fillStyle=color[2];c.fillRect(headX,headY,1,1)}
    }
    c.globalCompositeOperation='source-over'
    c.globalAlpha=1
  }
  function drawLanterns(){
    while(lanterns.length<mode.lanterns){
      const k=lanterns.length
      lanterns.push({x:k<3?[.055,.689,.943][k]:Math.random(),
        offset:k<3?[.6,.14,.8][k]:Math.random(),speed:.014+Math.random()*.015})
    }
    for(let {x,offset,speed} of lanterns.slice(0,mode.lanterns)){
      const a=(time*speed+offset)%1
      const xx=Math.floor(w*x+Math.sin(a*9)*8),yy=Math.floor(h*(.699-.67*a))
      c.globalAlpha=Math.min(1,a*7,(1-a)*6)
      glow(c,xx,yy,10,'#ff611b',.56)
      c.fillStyle='#ff6527'
      c.fillRect(xx-2,yy-3,5,4)
      c.fillRect(xx-1,yy+1,3,2)
      c.fillStyle='#ffb72b'
      c.fillRect(xx-1,yy-2,3,4)
      c.fillStyle='#fffba9'
      c.fillRect(xx,yy,1,2)
    }
    c.globalAlpha=1
  }
  let previous=0,request
  function frame(now){
    if(previous && now-previous<1000/65){
      request=requestAnimationFrame(frame)
      return
    }
    if(previous){
      time+=Math.min(.08,(now-previous)/1000)
      if(!reduced&&time>=next)automatic()
    }
    previous=now
    paint(c,reduced?0:time)
    drawLanterns()
    for(let i=bursts.length-1;i>=0;i--){
      const burst=bursts[i]
      if(!burst.fixed && time-burst.start>3.1)bursts.splice(i,1)
      else drawBurst(burst)
    }
    if(!reduced||time<until)request=requestAnimationFrame(frame)
    else request=null
  }
  let until=0
  frame(performance.now())
  return {
    update(count){mode=intensity(count)},
    burst(x,y,color,seed){
      if(!reduced)cats.react(x,time)
      fire(x,y,color,1.16,-.58,seed)
      if(reduced){
        until=time+3.9
        if(!request)request=requestAnimationFrame(frame)
      }
    },
    finale(){
      cats.wave(time)
      bursts.length=0
      next=time+5.65
      for(let row=0;row<3;row++){
        const delay=row*1.8
        fire(.5,.35,[0,1,0][row],portrait?2.18:1.47,-delay,2027+row,true)
        for(let i=0;i<3;i++){
          const x=.095+.09*i, y=portrait?(i===1?.13:.56):.49-.145*i
          for(const side of [x,1-x])
            fire(side,y,(i+2*row+1)%6,.57+.1*i,-delay-.39-i*.38,i+row*10)
        }
      }
    },
    stop(){cancelAnimationFrame(request)}
  }
}
