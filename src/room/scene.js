import {pianoDetail,pianoStop} from './piano.js'
import {width,height} from './artwork.js'
import * as T from 'three'
import {lightingGLSL,moteVertex,moteFragment} from './lighting.js'
import {breezeAt,curtains,atmosphereGLSL} from './atmosphere.js'

export function createRoom(stage, reduced) {
  const canvas = stage.querySelector('canvas')
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(50,1,0.1,40)
  const texture = new T.TextureLoader().setCrossOrigin(undefined).load('/room.png',()=>{dirty=true;stage.classList.add('painted');canvas.style.opacity=1})
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  const townReady={value:false}
  const town={value:new T.TextureLoader().load('/hill-town.webp',()=>{
    townReady.value=true
    dirty=true
  })}
  town.value.colorSpace=T.SRGBColorSpace
  const aspect=width/height
  // Reconstruct the painted view along the original camera rays.
  // Distances in room units. The desktop slopes away from the viewer.
  const clamp=x=>Math.min(1,Math.max(0,x))
  const ramp=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
  function depth(u,v){
    const window=ramp(.34,.44,u)*ramp(.71,.61,u)*ramp(.09,.18,v)*ramp(.58,.49,v)
    const wall=ramp(.12,.36,u)*ramp(.88,.64,u)*ramp(0,.24,v)*ramp(1,.72,v)
    const desk=ramp(.10,.23,u)*ramp(.86,.73,u)*ramp(.59,.68,v)
    return 6.5+wall*(.23+.31*window)-desk*(.36+.21*ramp(.65,.79,v))*ramp(1,.8,v)
  }
  const geo=new T.PlaneGeometry(1,1,180,110)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i), v=1-uv.getY(i), d=depth(u,v)
    position.setXYZ(i,(u-.5)*aspect*d,(.5-v)*d,-d)
  }
  const paint=new T.MeshBasicMaterial({map:texture})
  const lamp={value:0}
  const gust={value:new T.Vector2()}
  const seconds={value:0},daylight={value:1},motion={value:1}
  const room=stage.closest('main')
  const updateCurtains=curtains(scene,texture,depth,lightMaterial)
  const gaze={value:new T.Vector2()},pointer=new T.Vector2()
  const viewport=stage.parentElement
  viewport.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches)return
    const rect=viewport.getBoundingClientRect()
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
  })
  viewport.addEventListener('pointerleave',()=>pointer.set(0,0))
  function lightMaterial(material){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{gaze,lamp,seconds,daylight,motion,gust,town,townReady})
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',
        '#include <map_pars_fragment>\n'+atmosphereGLSL+lightingGLSL).replace('#include <map_fragment>',`
        #include <map_fragment>
        diffuseColor.rgb=illuminate(vMapUv,atmosphere(vMapUv,diffuseColor.rgb));
      `)
      }
  }
  lightMaterial(paint)
  scene.add(new T.Mesh(geo,paint))
  const updatePiano=pianoDetail(scene,daylight,ramp,()=>{dirty=true})
  const dust=new T.BufferGeometry()
  const coords=new Float32Array(3*210)
  for(let i=0;i<coords.length;i+=3){
    coords[i]=(Math.random()-.5)*6
    coords[i+1]=(Math.random()-.5)*4
    coords[i+2]=-2-Math.random()*3.5
  }
  dust.setAttribute('position',new T.BufferAttribute(coords,3))
  const specks=new T.Points(dust,new T.ShaderMaterial({
    uniforms:{seconds,daylight,lamp},vertexShader:moteVertex,fragmentShader:moteFragment,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  scene.add(specks)
  // Stops in artwork coordinates: focus, forward distance, lens scale,
  // horizontal turn and vertical tilt. Positive tilt looks up.
  const home=[.5,.5,0,1,0,0,0,0]
  const stops={
    piano:pianoStop,
    about:  [.283,.709,2.34,.497,-.08,-.24],
    journal:  [.665,.719,2.29,.514,.064,-.25],
    resume:     [.49,.649,2.24,.56,0,-.195],
    library:  [.142,.359,2.46,.56,-.192,.096],
    projects: [.682,.637,2.32,.49,.07,-.16],
    window:   [.5215,.355,3.1,.81,0,0,0,1]
  }
  let current=home,start=home,target=home,time=0,duration=1,dirty=true
  let walking=false,pianoTrip=false
  const ray=new T.Vector3()
  let focus={zoom:1,x:793,y:496}
  function positionCamera(t){
    const smooth=t*t*(3-2*t)
    current=start.map((x,i)=>x+((target[i]??0)-x)*smooth)
    const [u,v,forward,lens,yaw,tilt,piano,atWindow]=current
    const detailed=updatePiano(piano)
    const glide=pianoTrip && detailed && piano>0
    const edge=6.5
    // Vary magnification continuously along the dolly. Both directions
    // use the same path, including a reversal before reaching the bench.
    const endScale=(edge-pianoStop[2])*pianoStop[3]/edge
    const scale=1/(1+piano*(1.65+piano*(1/endScale-2.65)))
    const aperture=glide?scale*edge/(edge-forward):lens
    const k=1-aperture
    const portrait=(1-piano)*(1-ramp(.52,1.22,viewport.clientWidth/stage.clientHeight))
    const z=glide?forward:forward*(1-.26*portrait)
    const d=depth(u,v)
    const stride=walking && !piano?Math.sin(Math.PI*t)**2:0
    const nod=.003*stride*Math.sin(t*5*Math.PI)
    const arc=glide?Math.sin(Math.PI*piano)**2:0
    const angle=.072*arc
    camera.rotation.set(tilt+nod,-yaw-angle,0,'YXZ')
    const baseHeight=Math.min(1,aspect/camera.aspect)*(glide?aperture:lens+portrait*k*.51)
    // Fit the sill and lintel vertically, and both casements on narrow screens.
    const visibleAspect=viewport.clientWidth/stage.clientHeight
    const span=Math.min(.94,Math.max(.46,.438/visibleAspect))
    const h=T.MathUtils.lerp(baseHeight,span*d/(d-z),atWindow)
    camera.fov=2*Math.atan(h/2)*180/Math.PI
    camera.updateProjectionMatrix()
    ray.set(0,0,-1).applyQuaternion(camera.quaternion)
    let x=(u-.5)*aspect*d+ray.x*(d-z)/ray.z
    let y=(.5-v)*d+ray.y*(d-z)/ray.z
    x+=stride*(.024*Math.sin(3*Math.PI*t)-yaw*1.22)
    y+=stride*(.026*Math.sin(5*Math.PI*t)+.049)
    // The outside perimeter lies exactly on z=-6.5. Keep all four
    // corner rays on the painting, even when looking up or to the side.
    const bound=(value,radius)=>Math.max(-radius,Math.min(radius,value))
    // On a phone only part of the scrollable panorama is visible.
    const left=2*viewport.scrollLeft/stage.clientWidth-1
    const right=left+2*viewport.clientWidth/stage.clientWidth
    for(const a of [left,right])for(const b of [-1,1]){
      ray.set(a*h*camera.aspect/2,b*h/2,-1).applyQuaternion(camera.quaternion)
      const l=(z-edge)/ray.z
      x=bound(x+ray.x*l,aspect*edge/2)-ray.x*l
      y=bound(y+ray.y*l,edge/2)-ray.y*l
    }
    if(glide){
      // Anchor the turn to the cabinet, then follow its extension past the
      // room once the visible height fits entirely on the piano surround.
      const half=aspect*edge/2
      const seatedX=(pianoStop[0]-.5)*aspect*edge
      const reach=seatedX-half*(1-endScale)
      const narrow=1-ramp(.8,aspect,viewport.clientWidth/stage.clientHeight)
      const turn=ramp(.395,1,piano)
      const aim=half*(1-scale)+reach*(turn+narrow*((1-scale)/(1-endScale)-turn))
      x=aim-Math.tan(angle)*(edge-z)
      y=(.5-pianoStop[1])*edge*piano+.045*arc
      // Preserve a phone's original scroll position instead of scrolling
      // the panorama against the camera as it approaches the instrument.
      camera.projectionMatrix.elements[8]-=(left+right)*.5*(1-scale)/(1-endScale)
    }
    // Compensate at the perimeter plane so the canvas never exposes an edge.
    const lean=1-ramp(0,.16,k)
    const dx=.25*gaze.value.x*lean,dy=.13*gaze.value.y*lean
    camera.projectionMatrix.elements[8]-=2*dx/((edge-z)*h*camera.aspect)
    camera.projectionMatrix.elements[9]-=2*dy/((edge-z)*h)
    // Zoom about the printed page, keeping the piano's seated perspective.
    if(focus.zoom!==1){
      const m=camera.projectionMatrix.elements
      const scale=Math.max(stage.clientWidth/1586,stage.clientHeight/992)*focus.zoom
      m[0]*=focus.zoom
      m[5]*=focus.zoom
      m[8]+=2*(focus.x-793)*scale/stage.clientWidth
      m[9]-=2*(focus.y-496)*scale/stage.clientHeight
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(x+dx,y+dy,-z)
    return k
  }
  function size(){
    const w=stage.clientWidth,h=stage.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,Math.min(2,2400/w)))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    dirty=true
  }
  new ResizeObserver(size).observe(stage)
  size()
  let lampTarget=0,last=0
  reduced.addEventListener('change',()=>dirty=true)
  new MutationObserver(()=>dirty=true).observe(room,{attributes:true,attributeFilter:['class']})
  function frame(now){
    if(Math.abs(lampTarget-lamp.value)>.001){
      lamp.value=reduced.matches?lampTarget:lamp.value+(lampTarget-lamp.value)*.16
      dirty=true
    }
    const t=reduced.matches?1:clamp((now-time)/duration)
    if(!dirty && (reduced.matches || document.hidden || document.querySelector('dialog[open]')))return
    if(!dirty && now-last<1000/36)return
    if(!reduced.matches)seconds.value+=Math.min(.08,(now-last)/1000)
    last=now
    const lightTarget=room.classList.contains('night')?0:1
    daylight.value=reduced.matches?lightTarget:daylight.value+.11*(lightTarget-daylight.value)
    motion.value=reduced.matches?0:1
    if(reduced.matches)gaze.value.set(0,0)
    else gaze.value.lerp(pointer,.105)
    const k=positionCamera(t)
    if(pianoTrip && target===home && current[6]<.075)room.classList.remove('returning-piano')
    // Fold edges meet the painted lining at the end of a camera move.
    const windTime=seconds.value-.17
    gust.value.set((breezeAt(windTime,0)-.52)/.47,(breezeAt(windTime,1)-.52)/.47)
    updateCurtains(seconds.value,motion.value*(1-ramp(0,.29,k)))
    specks.visible=!reduced.matches
    renderer.render(scene,camera)
    dirty=t<1
  }
  renderer.setAnimationLoop(frame)
  const move=id=>{
    start=current
    const next=stops[id]||home
    walking=target===home || next===home
    pianoTrip=(next===pianoStop && (target===home||target===pianoStop)) ||
      (next===home && (target===pianoStop||start[6]>0))
    room.classList.toggle('returning-piano',pianoTrip && next===home && !reduced.matches)
    duration=walking?(next===home?1280:1850):910
    if(pianoTrip)duration=Math.max(1,(next===home?1950:2100)*Math.sqrt(Math.abs(next[6]-start[6])))
    target=next
    time=performance.now()
    dirty=true
  }
  move.focusScore=pos=>{focus=pos;dirty=true}
  move.pianoDetail=true
  move.lamp=on=>{lampTarget=Number(on)}
  return move
}
