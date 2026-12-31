const $=id=>document.getElementById(id)
const capacity=32
const cooldown=4000
const palette=['#fff2a8','#ffcfdd','#a5ffff','#d8cbff','#b4ffcf']
const clean=text=>text.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/g,'').trim()

// The service accepts public writes. Read only bounded, plain-text messages.
export function parseNote(payload,now){
  if(payload.length>400)return
  let data
  try{data=JSON.parse(payload.toString())}catch{return}
  if(!data||typeof data.id!=='string'||!/^\d{1,10}-\d{1,10}$/.test(data.id))return
  const {id,at,text}=data
  if(!Number.isSafeInteger(at)||at<1||at>now+60000||typeof text!=='string'||text.length>36)return
  const value=clean(text)
  if(value)return {id,at,text:value}
}

// Bound the number of retained topics, even if nobody is online to clean them up.
export function slotFor(entries){
  const empty=Array.from({length:capacity},(_,i)=>i).filter(i=>!entries.has(i))
  if(empty.length)return empty[Math.floor(Math.random()*empty.length)]
  let oldest=0
  for(const [slot,entry] of entries)if(entry.at<entries.get(oldest).at)oldest=slot
  return oldest
}

function stream(reduced,getNotes){
  const queue=[]
  const active=new Map()
  let enabled=true, next=0
  try{enabled=localStorage.getItem('showNotes')!=='off'}catch{}
  function update(){
    $('toggleNotes').setAttribute('aria-pressed',String(enabled))
    $('toggleNotes').title=enabled?'隐藏弹幕':'显示弹幕'
    $('toggleNotes').setAttribute('aria-label',$('toggleNotes').title)
    if(!enabled){
      for(const motion of $('stream').getAnimations({subtree:true}))motion.cancel()
      active.clear()
      $('stream').replaceChildren()
    }
  }
  update()
  $('toggleNotes').onclick=()=>{
    enabled=!enabled
    if(enabled)queue.splice(0,queue.length,...getNotes())
    try{localStorage.setItem('showNotes',enabled?'on':'off')}catch{}
    update()
  }
  function play(note,lane){
    const node=document.createElement('span')
    node.textContent=note.text
    node.style.color=palette[note.at%palette.length]
    const top=document.querySelector('header').getBoundingClientRect().bottom
    const title=$('greeting').getBoundingClientRect()
    const y=lane===0&&innerHeight>=520?Math.max(top+10,(top+title.top)/2-12):title.bottom+12+(lane-1)*34
    node.style.top=Math.round(y)+'px'
    $('stream').append(node)
    active.set(lane,node)
    function finish(){
      node.remove()
      if(active.get(lane)===node)active.delete(lane)
    }
    if(reduced.matches){
      node.classList.add('still')
      setTimeout(finish,5500)
      return
    }
    const distance=innerWidth+node.offsetWidth
    const duration=distance/Math.max(78,innerWidth/11)*1000
    const motion=node.animate([{transform:'translateX('+innerWidth+'px)'},{transform:'translateX(-'+node.offsetWidth+'px)'}],{duration})
    motion.onfinish=finish
    motion.oncancel=finish
  }
  setInterval(()=>{
    if(!enabled||!queue.length||document.hidden||document.body.classList.contains('celebrating')||
       document.querySelector('dialog[open]')||Date.now()<next)return
    const lanes=reduced.matches?[0]:innerHeight<520?[1]:[0,1,2]
    const lane=lanes.find(i=>!active.has(i))
    if(lane===undefined)return
    play(queue.shift(),lane)
    next=Date.now()+1700
  },220)
  return (note,live,own)=>{
    if(own&&enabled){
      active.get(0)?.remove()
      play(note,0)
      next=Date.now()+1500
    }else{
      if(live)queue.unshift(note)
      else queue.push(note)
      if(queue.length>capacity)queue.pop()
    }
  }
}

export function createBoard(reduced,toast){
  const entries=new Map()
  const display=stream(reduced,sorted)
  const dialog=$('board'), input=$('note')
  const date=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
  let client,prefix,ready=false,loaded=false,loading=true,timer,pending,lastPost=0,error=''
  function status(){
    const wait=Math.ceil((lastPost+cooldown-Date.now())/1000)
    $('length').textContent=input.value.length+' / 36'
    $('noteStatus').textContent=error||(pending?'发送中…':loading?'正在连接…':!ready?'留言服务未连接':wait>0?wait+' 秒后可再发':'')
    $('sendNote').disabled=!!pending||!ready||wait>0||!clean(input.value)
    input.readOnly=!!pending
    $('empty').hidden=entries.size>0
    $('empty').textContent=loading?'正在加载留言…':ready?'还没有留言，送上第一句祝福吧':'连接后即可查看历史留言'
    $('historyCount').textContent=entries.size?'· '+entries.size:''
  }
  function sorted(){
    return [...entries.values()].sort((a,b)=>b.at-a.at)
  }
  function history(){
    const list=$('history')
    list.replaceChildren()
    for(const note of sorted()){
      const item=document.createElement('li'),time=document.createElement('time'),text=document.createElement('span')
      text.textContent=note.text
      text.dir='auto'
      time.dateTime=new Date(note.at).toISOString()
      time.textContent=date.format(note.at)
      item.append(text,time)
      list.append(item)
    }
    status()
  }
  function accept(slot,note,retained){
    if(entries.get(slot)?.id===note.id)return
    entries.set(slot,note)
    history()
    if(loaded)display(note,!retained,pending?.id===note.id)
  }
  function receive(topic,payload,packet){
    if(!topic.startsWith(prefix))return
    const suffix=topic.slice(prefix.length)
    if(!/^(0|[1-9]\d?)$/.test(suffix)||Number(suffix)>=capacity)return
    const slot=Number(suffix)
    if(!payload.length){entries.delete(slot);history();return}
    const note=parseNote(payload,Date.now())
    if(note)accept(slot,note,packet.retain)
  }
  $('compose').onclick=()=>{
    dialog.showModal()
    $('history').scrollTop=0
    status()
    if(matchMedia('(pointer:fine)').matches)input.focus()
  }
  $('closeBoard').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  input.oninput=()=>{error='';status()}
  $('noteForm').onsubmit=e=>{
    e.preventDefault()
    if(!ready||!client?.connected||pending||Date.now()-lastPost<cooldown)return
    const text=clean(input.value)
    if(!text||text.length>36)return
    const note={id:crypto.getRandomValues(new Uint32Array(2)).join('-'),at:Date.now(),text}
    const slot=slotFor(entries)
    pending=note
    error=''
    status()
    const timeout=setTimeout(()=>finish(true),10000)
    function finish(failed){
      clearTimeout(timeout)
      if(pending!==note)return
      if(failed&&entries.get(slot)?.id!==note.id){
        error='未确认发送，请检查网络后重试'
      }else{
        accept(slot,note,false)
        input.value=''
        lastPost=Date.now()
        dialog.close()
        toast('弹幕已发送')
      }
      pending=null
      status()
    }
    client.publish(prefix+slot,JSON.stringify(note),{retain:true,qos:1},err=>finish(!!err))
  }
  setInterval(()=>{if(dialog.open&&lastPost&&Date.now()-lastPost<cooldown+1000)status()},400)
  function disconnect(){
    clearTimeout(timer)
    client?.removeListener('message',receive)
    client=null
    ready=false
    loading=false
    status()
  }
  return {
    start(topic){
      let socket
      const online=()=>{
        if(socket)return
        if(!window.mqtt||!navigator.onLine){disconnect();return}
        const connection=window.mqtt.connect('wss://mqttgo.io:8084/mqtt',{
          clean:true, reconnectPeriod:6000, connectTimeout:15000, resubscribe:false,
          keepalive:45, queueQoSZero:false
        })
        socket=connection
        connection.on('connect',()=>{if(socket===connection)this.connect(connection,topic)})
        connection.on('error',()=>{if(socket===connection)disconnect()})
        connection.on('close',()=>{if(socket===connection)disconnect()})
      }
      const offline=()=>{
        disconnect()
        socket?.end(true)
        socket=null
      }
      window.addEventListener('pagehide',offline)
      window.addEventListener('pageshow',online)
      window.addEventListener('offline',offline)
      window.addEventListener('online',online)
      online()
    },
    connect(socket,topic){
      disconnect()
      client=socket
      prefix=topic
      loading=true
      status()
      client.on('message',receive)
      client.subscribe(prefix+'+',{qos:1},(err,granted)=>{
        if(client!==socket)return
        if(err||!granted?.length||granted[0].qos===128){disconnect();return}
        // Let retained messages fill their slots before accepting a new post.
        timer=setTimeout(()=>{
          ready=true
          loading=false
          if(!loaded)sorted().forEach(note=>display(note,false,false))
          loaded=true
          status()
        },750)
      })
    }
  }
}
