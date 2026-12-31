// Only short-lived game events on this public channel. The public message board uses separate retained topics.
export function join(onCount,onEvent,snapshot,board) {
  const id=crypto.getRandomValues(new Uint32Array(2)).join('-')
  const topic='mewemew/happynewyear/2027/'+(location.hostname==='mewemew.github.io'?'sky':'preview')
  board.start(topic+'/notes/')
  const peers=new Map()
  let client, active=false, beat, reply, lastSend=0
  const cooldown={fire:130, wish:1500}
  function status(){
    onCount(active?peers.size+1:1,active)
  }
  function send(type,data={}){
    if(!active || !client?.connected)return
    client.publish(topic,JSON.stringify({id,type,...data}))
    lastSend=Date.now()
  }
  function receive(channel,payload,packet){
    if(channel!==topic)return
    if(!active||packet.retain||payload.length>650)return
    let msg
    try{msg=JSON.parse(payload.toString())}catch{return}
    if(!msg || typeof msg.id!=='string' || msg.id===id || !/^\d{1,10}-\d{1,10}$/.test(msg.id))return
    const {type}=msg
    if(type==='bye'){
      if(peers.delete(msg.id))status()
      return
    }
    if(!['hello','here','fire','wish'].includes(type))return
    const now=Date.now()
    if(!peers.has(msg.id)){
      if(peers.size>=500)return
      peers.set(msg.id,{})
      status()
    }
    const peer=peers.get(msg.id)
    peer.seen=now
    if(type==='hello' && !reply){
      reply=setTimeout(()=>{
        reply=null
        if(lastSend<=now || snapshot().recent?.length)send('here',snapshot())
      },260+Math.random()*570)
    }
    if(type==='hello'||type==='here'){
      onEvent(msg,false)
      return
    }
    if(now-(peer[type]||0)<cooldown[type])return
    peer[type]=now
    onEvent(msg,false)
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
      if(client!==socket)return
      socket.subscribe(topic,(err,granted)=>{
        if(client!==socket)return
        if(err||granted?.[0]?.qos!==0){clear();return}
        active=true
        status()
        send('hello',snapshot())
        clearInterval(beat)
        beat=setInterval(()=>{
          const now=Date.now()
          for(let [key,peer] of peers)if(now-peer.seen>20000)peers.delete(key)
          status()
          send('here',snapshot())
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
  return function emit(type,data){
    onEvent({id,type,...data},true)
    send(type,data)
  }
}
