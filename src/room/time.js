// Local civil hours, independent of location permissions and network access.
// hour, daylight, morning warmth, sunset, blue hour, shadow slope, lamp
const stops=[
  [0,  0,  0,  0, 0, .62,1],
  [5,  0,  0,  0, 0,-.85,1],
  [6, .23, 0,  0, 1,-.85,.55],
  [7, .72,.7,  0, 0,-.75,0],
  [9, .96, 1,  0, 0,-.48,0],
  [12, 1,  0,  0, 0, .12,0],
  [15, 1,  0,  0, 0, .62,0],
  [17,.87, 0,.38, 0, .91,0],
  [18.5,.58,0, 1, 0,1.18,.18],
  [19,.31, 0,.62,.5,1.21,.72],
  [20,.07, 0,.08, 1, .92,1],
  [21, 0,  0,  0, 0, .62,1],
  [24, 0,  0,  0, 0, .62,1]
]

export function lightAt(hour){
  const i=stops.findIndex(row=>row[0]>=hour)
  const a=stops[Math.max(0,i-1)],b=stops[i]
  const t=i===0?0:(hour-a[0])/(b[0]-a[0])
  const f=t*t*(3-2*t)
  const [daylight,morning,sunset,blue,slope,lamp]=a.slice(1).map((v,j)=>v+(b[j+1]-v)*f)
  return {daylight,morning,sunset,blue,slope,lamp}
}

export function roomClock(room,travel){
  const controls=document.createElement('div')
  controls.id='room-time'
  controls.hidden=true
  controls.setAttribute('role','group')
  controls.setAttribute('aria-label','Time of day')
  room.append(controls)
  const lamp=room.querySelector('[data-area=lamp]')
  let preset=null,override
  function update(){
    const now=new Date()
    const light=lightAt(preset??(now.getHours()+now.getMinutes()/60+now.getSeconds()/3600))
    light.lamp=override??light.lamp
    room.classList.toggle('night',light.daylight<.4)
    room.classList.toggle('lamp-on',light.lamp>=.5)
    lamp.setAttribute('aria-pressed',String(light.lamp>=.5))
    travel.setLight?.(light)
    // Match the still painting on devices without WebGL.
    room.style.setProperty('--exposure',.43+.57*light.daylight)
    room.style.setProperty('--warmth',.5*light.sunset+.18*light.morning)
    const root=room.parentElement.style
    root.setProperty('--machine-light',Math.min(1,.38+.62*light.daylight+.22*light.lamp))
    root.setProperty('--machine-warmth',.32*light.sunset+.12*light.morning+.18*light.lamp)
  }
  lamp.onclick=()=>{
    override=Number(!room.classList.contains('lamp-on'))
    update()
  }
  for(const [name,hour] of Object.entries({'Real Time':null,Morning:9,Afternoon:15,Sunset:18.5,Night:23})){
    const button=document.createElement('button')
    button.textContent=name
    button.setAttribute('aria-pressed',String(hour===preset))
    button.onclick=()=>{
      preset=hour
      override=undefined
      for(const item of controls.children)item.setAttribute('aria-pressed',String(item===button))
      update()
    }
    controls.append(button)
  }
  update()
  const sync=()=>{if(preset===null&&!document.hidden)update()}
  setInterval(sync,30000)
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pageshow',sync)
  return controls
}
