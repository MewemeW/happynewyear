// Public, ephemeral events. No user-supplied text, persistent IDs or retained messages.
export function join(onCount,onBurst) {
  const id=crypto.getRandomValues(new Uint32Array(2)).join('-')
  const topic='mewemew/happynewyear/2027/'+(location.hostname==='mewemew.github.io'?'sky':'preview')
  const peers=new Map()
  let client, active=false, beat, reply, lastSend=0, lastBurst=0, lastRemote=0
  function status(){
    onCount(active?peers.size+1:1,active)
  }
  function send(type,data={}){
    if(!active || !client?.connected)return
    client.publish(topic,JSON.stringify({id,type,...data}))
    lastSend=Date.now()
  }
  function receive(_,payload,packet){
    if(!active||packet.retain||payload.length>180)return
    let msg
    try{msg=JSON.parse(payload.toString())}catch{return}
    if(!msg || typeof msg.id!=='string' || msg.id===id || !/^\d{1,10}-\d{1,10}$/.test(msg.id))return
    const {type,x,y,color,seed}=msg
    if(type==='bye'){
      if(peers.delete(msg.id))status()
      return
    }
    if(!['hello','here','fire'].includes(type))return
    const now=Date.now()
    if(!peers.has(msg.id)){
      if(peers.size>=500)return
      peers.set(msg.id,now)
      status()
    } else peers.set(msg.id,now)
    if(type==='hello' && !reply){
      reply=setTimeout(()=>{
        reply=null
        if(lastSend<=now)send('here')
      },300+Math.random()*720)
    }
    if(type==='fire' && now-lastRemote>140 &&
       Number.isFinite(x)&&x>=0&&x<=1&&Number.isFinite(y)&&y>=0&&y<=.72&&
       Number.isInteger(color)&&color>=0&&color<6&&Number.isSafeInteger(seed)){
      lastRemote=now
      onBurst(x,y,color,seed)
    }
  }
  function clear(){
    active=false
    peers.clear()
    clearInterval(beat)
    clearTimeout(reply)
    reply=null
    status()
  }
  function connect(){
    if(!window.mqtt || !navigator.onLine){clear();return}
    if(client)return
    const socket=window.mqtt.connect('wss://broker.emqx.io:8084/mqtt',{
      clientId:'ny'+id, clean:true, reconnectPeriod:5000,connectTimeout:10000,
      resubscribe:false,queueQoSZero:false,keepalive:30,
      will:{topic,payload:JSON.stringify({id,type:'bye'}),qos:0,retain:false}
    })
    client=socket
    socket.on('connect',()=>{
      socket.subscribe(topic,(err,granted)=>{
        if(client!==socket)return
        if(err||granted?.[0]?.qos!==0){clear();return}
        active=true
        status()
        send('hello')
        clearInterval(beat)
        beat=setInterval(()=>{
          const now=Date.now()
          for(let [key,seen] of peers)if(now-seen>20000)peers.delete(key)
          status()
          send('here')
        },8000)
      })
    })
    socket.on('message',receive)
    socket.on('error',()=>{if(client===socket)clear()})
    socket.on('close',()=>{if(client===socket)clear()})
  }
  function disconnect(){
    send('bye')
    client?.end()
    client=null
    clear()
  }
  window.addEventListener('pagehide',disconnect)
  window.addEventListener('pageshow',connect)
  window.addEventListener('online',connect)
  window.addEventListener('offline',disconnect)
  connect()
  return function launch(x,y,color,seed){
    if(Date.now()-lastBurst<250)return
    lastBurst=Date.now()
    send('fire',{x,y,color,seed})
  }
}
