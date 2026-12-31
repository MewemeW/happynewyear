import {world} from './world.js'
import {drawTitle} from './greeting.js'
import {show} from './fireworks.js'
import {join} from './presence.js'

const $=id=>document.getElementById(id)
const sky=$('sky')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let scene, count=1, audio, noise, toastTimer, timer

function resize(){
  scene?.stop()
  const size=Math.max(1.6,Math.min(innerHeight/322,innerWidth/201),innerWidth/880)
  sky.width=Math.round(innerWidth/size)
  sky.height=Math.round(innerHeight/size)
  scene=show(sky,world(sky.width,sky.height),boom,reduced.matches)
  scene.update(count)
}
drawTitle($('greeting'))
resize()
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(resize,100)})
reduced.addEventListener('change',resize)
const broadcast=join((n,online)=>{
  count=n
  $('count').textContent=online?n+' 人在线':'单人模式'
  $('count').parentElement.classList.toggle('live',online)
  scene.update(n)
},(...args)=>{if(!reduced.matches)scene.burst(...args)})

function launch(x,y){
  const color=Math.floor(Math.random()*6), seed=Math.floor(Math.random()*1e7)
  scene.burst(x,y,color,seed)
  broadcast(x,y,color,seed)
}
sky.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  launch(e.clientX/innerWidth, Math.max(.065,Math.min(.67,e.clientY/innerHeight)))
})
$('launch').onclick=()=>{
  const x=Math.random()*.19+(Math.random()<.5?.065:.735)
  launch(x,innerWidth<innerHeight?(Math.random()<.5?.18:.55):.18+Math.random()*.35)
}

function toast(text){
  $('toast').textContent=text
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('toast').textContent='',2400)
}
$('share').onclick=async()=>{
  const url=location.href.split(/[?#]/)[0]
  try{
    if(navigator.share && matchMedia('(pointer: coarse)').matches){
      await navigator.share({title:document.title,text:'一起放烟花，迎接 2027！',url})
    }else{
      await navigator.clipboard.writeText(url)
      toast('链接已复制，快邀请好友吧！')
    }
  }catch(err){
    if(err.name==='AbortError')return
    $('url').value=url
    document.querySelector('dialog').showModal()
    $('url').select()
  }
}
function label(id,text){
  $(id).title=text
  $(id).setAttribute('aria-label',text)
}
$('screen').hidden=!document.fullscreenEnabled
$('screen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{toast('浏览器未允许全屏')}
}
document.addEventListener('fullscreenchange',()=>label('screen',document.fullscreenElement?'退出全屏':'全屏'))

// A short, low-pass filtered noise burst for each firework.
function boom(){
  if(!audio || audio.state!=='running' || document.hidden)return
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
  const now=audio.currentTime
  source.buffer=noise
  filter.frequency.setValueAtTime(1400,now)
  filter.frequency.exponentialRampToValueAtTime(85,now+.25)
  gain.gain.setValueAtTime(.42,now)
  gain.gain.exponentialRampToValueAtTime(.001,now+1.25)
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
}
$('sound').onclick=async()=>{
  audio??=new AudioContext()
  if(!noise){
    noise=audio.createBuffer(1,Math.floor(audio.sampleRate*1.3),audio.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  const enabled=$('sound').getAttribute('aria-pressed')==='false'
  if(enabled){await audio.resume();boom()}
  else await audio.suspend()
  $('sound').setAttribute('aria-pressed',String(enabled))
  label('sound',enabled?'关闭音效':'开启音效')
}
