import {join} from './presence.js?v=2'
import {createRelay} from './relay.js'
import {drawSky,validPath} from './drawing.js'

const $=id=>document.getElementById(id)
const wishes=['平安喜乐','一夜暴富','万事胜意','身体健康','好运连连','早日脱单','心想事成','前程似锦']
const heart='<svg viewBox="0 0 13 11" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 0h4v1h1v1h1V1h1V0h4v1h1v4h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5V9H4V8H3V7H2V6H1V5H0V1h1z"/></svg>'

export function party(scene,reduced,onCount,toast){
  const relay=createRelay()
  const lamps=new Map()
  const replay=drawSky($('sky'),$('ink'),launch,reduced)
  let lastRemote=0,lastFire=0,lastWish=0,played=0
  const emit=join((n,online)=>{
    if(!online)relay.reset()
    onCount(n,online)
  },receive,()=>relay.snapshot(Date.now()))

  function receive(msg,local){
    const now=Date.now()
    if(msg.type==='wish'){
      if(Number.isInteger(msg.choice)&&wishes[msg.choice]&&Number.isSafeInteger(msg.key))
        floatWish(msg.id+'-'+msg.key,msg.choice,msg.key,local)
    }else if(msg.type==='like'){
      const lamp=lamps.get(msg.target)
      if(!lamp||lamp.likes.has(msg.id)||lamp.likes.size>=500)return
      lamp.likes.add(msg.id)
      lamp.node.querySelector('b').innerHTML=heart+lamp.likes.size
      if(local)lamp.node.setAttribute('aria-pressed','true')
      const pop=document.createElement('div')
      pop.className='like'
      pop.innerHTML=heart
      lamp.node.append(pop)
      setTimeout(()=>pop.remove(),1150)
      if(!local && lamp.local && lamp.likes.size===1)toast('有人为你的许愿灯送了爱心！')
    }else if(msg.type==='fire'){
      const {x,y,color,seed,path}=msg
      if(!Number.isFinite(x)||x<0||x>1||!Number.isFinite(y)||y<0||y>.72||
         !Number.isInteger(color)||color<0||color>=6||!Number.isSafeInteger(seed))return
      if(!local && !reduced.matches && now-lastRemote>=120){
        const end=validPath(path)?replay(path,color,msg.ratio):[x,y]
        lastRemote=now
        scene().burst(...end,color,seed)
      }
      relay.add(msg,local,now)
    }else relay.add(msg,local,now)
    render()
  }
  function launch(x,y,color=Math.floor(Math.random()*6),path){
    const seed=Math.floor(Math.random()*1e7), at=Date.now()
    scene().burst(x,y,color,seed)
    if(at-lastFire<170)return
    lastFire=at
    emit('fire',{x,y,color,seed,path,at,ratio:path?+(innerWidth/innerHeight).toFixed(3):undefined})
  }
  $('launch').onclick=()=>{
    const x=Math.random()*.19+(Math.random()<.5?.065:.735)
    launch(x,innerWidth<innerHeight?(Math.random()<.5?.18:.55):.18+Math.random()*.35)
  }
  $('wish').onclick=()=>$('wishes').showModal()
  $('dismiss').onclick=()=>$('wishes').close()
  $('wishes').onclick=e=>{if(e.target===$('wishes'))$('wishes').close()}
  wishes.forEach((wish,choice)=>{
    const button=document.createElement('button')
    button.textContent=wish
    button.onclick=()=>{
      $('wishes').close()
      if(Date.now()-lastWish<2000){toast('刚刚放飞了一盏，稍等一下');return}
      lastWish=Date.now()
      emit('wish',{choice,key:crypto.getRandomValues(new Uint32Array(1))[0]})
    }
    $('choices').append(button)
  })
  function floatWish(key,choice,seed,local){
    if(lamps.has(key))return
    const lanes=innerWidth<630?[17,50,83]:[10,26,50,74,90]
    const max=lanes.length*(reduced.matches?1:2)
    if(lamps.size>=max)lamps.values().next().value.remove()
    const recent=new Set([...lamps.values()].slice(1-lanes.length).map(l=>l.lane))
    let index=Math.abs(seed)%lanes.length
    while(recent.has(lanes[index]))index=(index+1)%lanes.length
    const lane=lanes[index]
    const node=document.createElement('button')
    node.className='lamp'
    if(lane===50)node.classList.add('middle')
    node.setAttribute('aria-label',wishes[choice]+'，送爱心')
    node.setAttribute('aria-pressed','false')
    node.style.setProperty('--x',lane+'%')
    node.innerHTML='<img src="./lantern.svg" alt=""><span>'+wishes[choice]+'</span><b>'+heart+'0</b>'
    const likes=new Set()
    node.onclick=()=>{
      if(node.getAttribute('aria-pressed')==='false')emit('like',{target:key})
    }
    function remove(){
      node.remove()
      lamps.delete(key)
    }
    lamps.set(key,{node,likes,lane,local,remove})
    $('lanterns').append(node)
    setTimeout(remove,14000)
  }

  const bars=Array.from({length:8},()=>$('meter').appendChild(document.createElement('span')))
  let lastState=''
  function render(){
    const now=Date.now()
    const {total,players,finale,seconds}=relay.state(now)
    const remaining=Math.ceil((finale-now)/1000)
    const key=[total,players,finale,finale?Math.max(0,remaining):seconds].join('/')
    if(lastState===key)return
    lastState=key
    document.body.classList.toggle('celebrating',!!finale)
    $('relay').hidden=!total&&!finale
    $('meter').hidden=!!finale
    $('goal').hidden=!!finale
    $('encore').classList.toggle('party',!!finale&&remaining<=0)
    $('encore').textContent=finale?(remaining>0?remaining:'2027'):''
    if(finale && remaining<=0){
      const year=document.createElement('canvas')
      year.width=122
      year.height=38
      year.getContext('2d').drawImage($('greeting'),94,0,122,38,0,0,122,38)
      year.textContent='2027'
      $('encore').replaceChildren(year)
    }
    if(finale){
      $('relayTitle').textContent=remaining>0?'接力成功 · 爱心烟花秀即将开始':'♥  我们一起点亮了 2027  ♥'
      if(remaining<=0&&played!==finale){
        played=finale
        if(!reduced.matches)scene().finale()
      }
    }else if(total){
      $('relayTitle').textContent='烟花接力 '+total+'/8'
      $('goal').textContent=(players<2?(relay.snapshot(now).recent?.length?'还差 1 人':'等你接力'):players+' 人合力')+' · '+seconds+'s'
      bars.forEach((bar,i)=>bar.classList.toggle('lit',i<total))
    }
  }
  setInterval(render,100)
}
