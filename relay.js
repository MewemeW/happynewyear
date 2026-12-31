// Each page vouches only for its own last eight shots. Reconcile missed shots
// when a friend joins, without replaying the visual effects of old launches.
export function createRelay() {
  const shots=new Map()
  const windowMs=15000, goal=8, showMs=6400
  let self, finale=0
  function sync(id,times,now){
    const fresh=times.filter(t=>Number.isSafeInteger(t) && t>now-windowMs && t<=now+1500)
    if(fresh.length)shots.set(id,fresh.slice(-goal))
    else shots.delete(id)
  }
  function state(now){
    if(finale && now>=finale+showMs)finale=0
    let total=0, oldest=Infinity
    for(const [id,times] of shots){
      const valid=times.filter(t=>t>now-windowMs)
      if(!valid.length){shots.delete(id);continue}
      total+=valid.length
      oldest=Math.min(oldest,...valid)
    }
    if(!finale && total>=goal && shots.size>=2){
      finale=now+3000
      shots.clear()
    }
    return {total:Math.min(total,goal),players:shots.size,finale,
      seconds:Math.ceil((oldest+windowMs-now)/1000)}
  }
  return {
    state,
    add(msg,local,now){
      if(local)self=msg.id
      if(state(now).finale)return
      if(msg.type==='fire'){
        const at=Number.isSafeInteger(msg.at)&&Math.abs(msg.at-now)<3000?msg.at:now
        sync(msg.id,[...(shots.get(msg.id)||[]),at],now)
      }else if(Array.isArray(msg.recent)&&msg.recent.length<=goal){
        sync(msg.id,msg.recent,now)
      }
      state(now)
    },
    snapshot(now){
      state(now)
      return {recent:shots.get(self)?.filter(t=>t>now-windowMs)}
    },
    reset(){shots.clear()}
  }
}
