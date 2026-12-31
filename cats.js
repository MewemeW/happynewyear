// Draw each pose on a small integer grid, then scale with nearest-neighbor sampling.
const outline='#140e28'
const coats=[
  // base, highlight, shadow, markings, scarf
  ['#ffebcc','#fffbdc','#dea591','#f49b52','#ff3944'],
  ['#383151','#b27d91','#211d3c','#211d3c','#ffbf40'],
  ['#fff1dc','#fffbdc','#da9b88','#ed9142','#fa5d87'],
  ['#999abe','#f9ced4','#706788','#4a415f','#56e7c5'],
  ['#fca354','#ffe3a0','#cb6341','#c55932','#ef3150']
]

function sprite(){
  const canvas=document.createElement('canvas')
  canvas.width=48
  canvas.height=48
  const ctx=canvas.getContext('2d')
  ctx.translate(24,40)
  return ctx
}

function pose(ctx,id,t,jump){
  const [fur,rim,shade,mark,scarf]=coats[id]
  const clock=t*(1+id*.063)+id*2.8
  const turn=(t+id*2.05)%10.25
  const facing=turn<2.25||jump>0
  const blink=turn>.85&&turn<1.04
  const twitch=clock%3.4<.19
  const breath=Math.round(Math.sin(clock*2.6)*.78)
  const back=jump>0?-2:breath
  const lean=facing?0:Math.round(Math.sin(clock*1.33))
  function box(x,y,w,h,fill){
    ctx.fillStyle=fill
    ctx.fillRect(x,y,w,h)
  }
  ctx.clearRect(-24,-40,48,48)
  ctx.save()
  ctx.scale([1,-1,-1,1,-1][id],1)
  ctx.translate(0,-jump)

  // The tail swings from the base, with a delayed curl at the tip.
  for(let pass=0;pass<2;pass++){
    for(let i=0;i<=14;i++){
      const u=i/14
      const x=-5-Math.round(13*Math.sin(u*1.86)+2*u*Math.sin(clock*2.7))
      const y=-2-Math.round(u*u*(6+6*Math.sin(clock*2.4-u*1.6))+Math.sin(u*5))
      if(!pass)box(x-1,y-1,5,5,outline)
      else box(x,y,3,3,id===2?'#43334b':i>11&&id===4?'#fff3d9':i%6<3?mark:fur)
    }
  }

  // Haunches stay planted while chest and head move.
  for(let y=-11+back;y<0;y++){
    const half=y===-1?6:y<-7?6:y<-5?7:8
    box(-half-1,y,half*2+3,2,outline)
    box(-half,y,half*2+1,1,y>=-2?shade:fur)
    box(-half,y,1,1,rim)
    if(!facing && y<-2 && id!==1){
      if(id===2)box(0,y,y<-5?6:4,1,'#44374f')
      else if(y===-4||y===-7)box(half-4,y,5,1,mark)
    }
    if(facing&&y>-8)box(-3,y,7,1,id===1?shade:'#fff3df')
  }
  if(facing){
    for(const x of [-5,2]){
      box(x,-2,4,2,rim)
      box(x+1,-2,1,2,shade)
    }
  }
  ctx.save()
  ctx.translate(lean,back)
  box(-7,-12,15,5,outline)
  box(-6,-11,13,3,scarf)
  box(-7,-10,3,5,scarf)
  box(-8,-7,3,3,scarf)
  if(facing)box(-1,-9,3,2,'#ffe879')

  // Ears flick independently. The face switches between watching the sky
  // and looking back with a blink and a raised paw.
  for(const side of [-1,1]){
    ctx.save()
    ctx.scale(side,1)
    const flick=twitch&&side===-1
    for(let j=4;j>=0;j--){
      const x=7-j+(flick?1:0),y=-25+j+(flick?1:0)
      box(x-1,y-1,j+4,2,outline)
      box(x,y,j+2,1,fur)
      box(x+j+1,y,1,1,rim)
      if(facing&&j>0)box(x+1,y,j,1,'#ff9192')
    }
    ctx.restore()
  }
  const widths=[7,8,8,9,9,9,9,8,7,5]
  widths.forEach((half,j)=>{
    const y=j-21
    box(-half-1,y,half*2+3,2,outline)
    if(!j)box(-4,y-1,9,1,outline)
    box(-half,y,half*2+1,1,j===0?rim:j===9?shade:fur)
    if(j<7)box(-half,y,1,1,rim)
    if(id===2 && j<(facing?3:7)){
      box(-half+1,y,Math.max(1,7-j),1,mark)
      box(3,y,half-2,1,'#48344d')
    }
  })
  if(id!==1&&id!==2){
    for(let i=-1;i<=1;i++)box(i*3-1,-20,2,(facing?3:5)-Math.abs(i)*2,mark)
  }
  if(facing){
    for(const x of [-5,3]){
      box(x,-16,3,1,id===1?'#ffd178':outline)
      if(!blink){
        box(x,-18,3,3,id===1?'#ffbe60':outline)
        if(id===1)box(x+1,-18,1,3,outline)
        box(x,-18,1,1,'#ffffff')
      }
      box(x+(x<0?-2:2),-15,3,1,'#f17f85')
    }
    box(-1,-15,3,1,id===1?'#ff989c':'#60263b')
    box(0,-14,1,1,outline)
    for(const side of [-1,1])box(side*10-1,-15,3,1,shade)
    const wave=jump?4:Math.round(1.5+1.5*Math.sin(t*11))
    box(6,-9-wave,5,6+wave,outline)
    box(7,-8-wave,3,5+wave,fur)
    box(6,-11-wave,7,6,outline)
    box(7,-10-wave,5,4,rim)
    box(8,-9-wave,3,2,'#ff8d95')
  }
  ctx.restore()
  ctx.restore()
  if(jump>=3){
    const y=-31-jump
    for(const [j,row] of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries()){
      for(let k=0;k<7;k++)if(row[k]==='1')box(k-3,y+j,1,1,j===0?'#ffb6b6':'#ff467a')
    }
  }
}

export function rooftopCats(w,h,controls){
  // Where the action bar fills most of the screen, put both ledges above it.
  const narrow=controls.left<Math.max(w*.215,75)
  const width=Math.floor(narrow?Math.min(w*.48,103):Math.min(w*.275,controls.left-4))
  const base=Math.floor(narrow?Math.min(h*.835,controls.top-7):h*.9)
  const size=Math.min(1.6,width/90,h/168)
  const left=Math.round(width*.525)
  const right=Math.round(w-width*.45)
  const cats=[left-size*23,left,left+size*23,right-size*12,right+size*12].map((x,id)=>({
    x:Math.round(x),ctx:sprite(),jumpAt:-10,frame:-1,
    scale:size*[1,.92,.82,.92,1.04][id]
  }))
  return {
    base,leftEdge:width,rightEdge:w-Math.floor(width*.85),
    react(x,t){
      const nearest=cats.reduce((best,cat)=>Math.abs(cat.x-x*w)<Math.abs(best.x-x*w)?cat:best)
      if(t-nearest.jumpAt>.63)nearest.jumpAt=t
    },
    wave(t){cats.forEach((cat,id)=>cat.jumpAt=t+.14*id)},
    paint(ctx,t){
      ctx.save()
      ctx.imageSmoothingEnabled=false
      const tick=Math.floor(t*16)
      cats.forEach((cat,id)=>{
        const elapsed=t-cat.jumpAt
        const jump=elapsed>=0&&elapsed<.57?Math.round(9*4*elapsed*(.57-elapsed)/(.57**2)):0
        if(cat.frame!==tick){
          pose(cat.ctx,id,t,jump)
          cat.frame=tick
        }
        const side=Math.round(48*cat.scale)
        const y=base-Math.round(side*40/48)-1
        ctx.fillStyle='#0d0a24'
        ctx.fillRect(cat.x-Math.round(side*.19),base-1,Math.round(side*.38),2)
        ctx.drawImage(cat.ctx.canvas,cat.x-Math.floor(side/2),y,side,side)
      })
      ctx.restore()
    }
  }
}
