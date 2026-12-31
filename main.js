import {world} from './world.js?v=3'
import {drawTitle} from './greeting.js'
import {show} from './fireworks.js?v=3'
import {party} from './party.js?v=4'

const $=id=>document.getElementById(id)
const sky=$('sky')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let scene, count=1, audio, noise, toastTimer, timer

function resize(){
  scene?.stop()
  const size=Math.max(1.6,Math.min(innerHeight/322,innerWidth/201),innerWidth/880)
  sky.width=Math.round(innerWidth/size)
  sky.height=Math.round(innerHeight/size)
  const bar=document.querySelector('.actions').getBoundingClientRect()
  const controls={left:bar.left*sky.width/innerWidth,top:bar.top*sky.height/innerHeight}
  scene=show(sky,world(sky.width,sky.height,controls),boom,reduced.matches)
  scene.update(count)
}
drawTitle($('greeting'))
resize()
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(resize,100)})
reduced.addEventListener('change',resize)
party(()=>scene,reduced,(n,online)=>{
  count=n
  $('count').textContent=online?n+' 人在线':'单人模式'
  $('count').parentElement.classList.toggle('live',online)
  scene.update(n)
},toast)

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
    $('copy').showModal()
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
