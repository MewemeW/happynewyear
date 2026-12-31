const colors=['#ff7aaf','#ffc252','#5de9ff','#e29cff','#ff8970','#72ffce']
export function validPath(path){
  return Array.isArray(path)&&path.length>=4&&path.length<=96&&path.length%2===0&&
    path.every(n=>Number.isInteger(n)&&n>=0&&n<=255)
}

// Keep a circle round between landscape and portrait screens. Center on
// the original relative location, then shift the whole drawing into view.
function fitStroke(path,ratio){
  if(!Number.isFinite(ratio)||ratio<.1||ratio>10)return path
  const factor=Math.sqrt(ratio*innerHeight/innerWidth)
  const xs=path.filter((_,i)=>i%2===0),ys=path.filter((_,i)=>i%2===1)
  const width=Math.max(...xs)-Math.min(...xs)
  const height=Math.max(...ys)-Math.min(...ys)
  const fit=Math.min(1,249/(width*factor),170*factor/height)
  const result=path.slice()
  for(const [axis,values,extent,scale,limit] of [[0,xs,width,factor*fit,255],[1,ys,height,fit/factor,183]]){
    const min=Math.min(...values)
    const offset=Math.max(3,Math.min(limit-3-extent*scale,min+extent*(1-scale)/2))
    values.forEach((v,i)=>result[2*i+axis]=offset+(v-min)*scale)
  }
  return result
}

// Send a compact stroke on release, never stream raw pointer events.
export function drawSky(sky,ink,launch,reduced){
  const ctx=ink.getContext('2d')
  const strokes=[]
  let current,request
  function frame(now){
    request=null
    const w=Math.round(innerWidth/2),h=Math.round(innerHeight/2)
    if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h}
    ctx.clearRect(0,0,w,h)
    for(let j=strokes.length-1;j>=0;j--){
      const stroke=strokes[j]
      const {path,color,replay,start}=stroke
      const age=(now-start)/1000
      const t=stroke===current?0:age
      if(t>2.6){strokes.splice(j,1);continue}
      const end=replay?Math.min(path.length,2+2*Math.floor(age*path.length/.92)):path.length
      const fall=reduced.matches?0:Math.max(0,t-1.2)**2
      ctx.globalAlpha=Math.min(1,2.6-t)
      for(let i=2;i<end;i+=2){
        const x0=path[i-2]*w/255,y0=path[i-1]*h/255
        const dx=path[i]*w/255-x0,dy=path[i+1]*h/255-y0
        const steps=Math.ceil(Math.hypot(dx,dy)/2)
        for(let k=0;k<steps;k++){
          const x=Math.round(x0+k*dx/steps+fall*Math.sin(k+i)*8)
          const y=Math.round(y0+k*dy/steps+fall*(12+((k+i)%9)*4))
          ctx.fillStyle=colors[color]
          ctx.fillRect(x-1,y-1,4,4)
          ctx.fillStyle='#fff8c7'
          ctx.fillRect(x,y,2,2)
          if((i+k)%11===0){
            const r=reduced.matches?2:3+Math.round(2*Math.sin(now*.01+i+k))
            ctx.fillRect(x-r,y,r*2+1,1)
            ctx.fillRect(x,y-r,1,r*2+1)
          }
        }
      }
    }
    ctx.globalAlpha=1
    if(strokes.length)request=requestAnimationFrame(frame)
  }
  function append(stroke){
    strokes.push(stroke)
    if(strokes.length>6)strokes.splice(strokes[0]===current?1:0,1)
    if(!request)request=requestAnimationFrame(frame)
  }
  function point(e){
    const x=Math.round(255*Math.max(0,Math.min(1,e.clientX/innerWidth)))
    const y=Math.round(255*Math.max(0,Math.min(.72,e.clientY/innerHeight)))
    const p=current.path
    if(p.length && Math.hypot(p.at(-2)-x,p.at(-1)-y)<2)return
    if(p.length===96)current.path=p.filter((_,i)=>i%4<2)
    current.path.push(x,y)
  }
  sky.onpointerdown=e=>{
    if(current||e.button!==0)return
    sky.setPointerCapture(e.pointerId)
    current={pointer:e.pointerId,path:[],color:Math.floor(Math.random()*6),start:performance.now()}
    point(e)
    append(current)
  }
  sky.onpointermove=e=>{if(current?.pointer===e.pointerId)point(e)}
  sky.onpointerup=e=>{
    if(current?.pointer!==e.pointerId)return
    point(e)
    const {path,color}=current
    current.start=performance.now()
    current=null
    launch(path.at(-2)/255,Math.max(.065,Math.min(.67,path.at(-1)/255)),color,path.length>=6?path:undefined)
  }
  sky.onlostpointercapture=e=>{if(current?.pointer===e.pointerId)current=null}
  return (points,color,ratio)=>{
    const path=fitStroke(points,ratio)
    append({path,color,start:performance.now(),replay:true})
    return [path.at(-2)/255,path.at(-1)/255]
  }
}
