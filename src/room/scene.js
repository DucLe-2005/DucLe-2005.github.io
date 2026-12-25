import {curtains} from './curtains.js'
import {butterfly} from './butterfly.js'
import {pianoDetail,pianoStop} from './piano.js'
import {width,height} from './artwork.js'
import * as T from 'three'
import {lightingGLSL,moteVertex,moteFragment} from './lighting.js'
import {breezeAt,atmosphereGLSL} from './atmosphere.js'

export function createRoom(stage, reduced) {
  const canvas = stage.querySelector('canvas')
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(50,1,0.1,40)
  const texture = new T.TextureLoader().setCrossOrigin(undefined).load('/room.png',()=>{dirty=true})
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
  // One extra ring around the original grid. Keep all existing artwork
  // coordinates intact for the lights, curtains and interactive objects.
  const border=72
  const edgesReady={value:false}
  const edges={value:new T.TextureLoader().load('/room-edges.webp',()=>{
    edgesReady.value=true
    dirty=true
  })}
  edges.value.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry(1,1,182,112)
  const {position,uv}=geo.attributes
  function coord(i,n,size){
    if(i===0)return -border/size
    if(i===n+2)return 1+border/size
    return (i-1)/n
  }
  for(let i=0;i<position.count;i++){
    const u=coord(i%183,180,width),v=coord(Math.floor(i/183),110,height),d=depth(u,v)
    uv.setXY(i,u,1-v)
    position.setXYZ(i,(u-.5)*aspect*d,(.5-v)*d,-d)
  }
  const paint=new T.MeshBasicMaterial({map:texture})
  const lamp={value:0},sky={value:new T.Vector4()}
  const gust={value:new T.Vector2()}
  const valleyShift={value:new T.Vector2()}
  const seconds={value:0},daylight={value:1},motion={value:1}
  const room=stage.closest('main')
  const updateCurtains=curtains(scene,texture,depth)
  const updateButterfly=butterfly(scene)
  const gaze={value:new T.Vector2()},pointer=new T.Vector2()
  const viewport=stage.parentElement
  const mouse=matchMedia('(any-hover: hover) and (any-pointer: fine)')
  const look=new T.Vector2(),easeLook=new T.Vector2(),aimLook=new T.Vector2()
  const edgeAmount=x=>Math.sign(x)*ramp(.56,1,Math.abs(x))
  function recenter(){
    pointer.set(0,0)
    aimLook.set(0,0)
  }
  room.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches)return recenter()
    const rect=viewport.getBoundingClientRect()
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    if(target===home)aimLook.set(edgeAmount(pointer.x),edgeAmount(pointer.y))
  })
  room.addEventListener('pointerleave',recenter)
  window.addEventListener('blur',recenter)
  mouse.addEventListener('change',recenter)
  function lightMaterial(material){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{gaze,lamp,sky,seconds,daylight,motion,gust,town,townReady,edges,edgesReady,valleyShift})
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',
        '#include <map_pars_fragment>\nuniform sampler2D edges;\nuniform bool edgesReady;\n'+atmosphereGLSL+lightingGLSL).replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 size=vec2(${width}.,${height}.);
        vec2 edgeUV=(vMapUv*size+${border}.)/(size+${2*border}.);
        vec2 edgeDx=dFdx(edgeUV),edgeDy=dFdy(edgeUV);
        // The extension includes 32px of the original on every side.
        // Blend inside that overlap so filtering never exposes a hard join.
        vec2 inset=min(vMapUv,1.-vMapUv)*size;
        float seam=min(inset.x,inset.y);
        if(edgesReady && seam<14.){
          vec3 outer=textureGrad(edges,edgeUV,edgeDx,edgeDy).rgb;
          diffuseColor.rgb=mix(outer,diffuseColor.rgb,smoothstep(0.,14.,seam));
        }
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
  const home=[.5,.5,0,1,0,0,0,0,0,0]
  const stops={
    piano:pianoStop,
    about:  [.283,.709,2.34,.497,-.08,-.24],
    journal:  [.665,.719,2.29,.514,.064,-.25],
    resume:   [.492,.57,2.24,.56,0,0,0,0,1,0],
    blog:     [.492,.57,2.24,.56,0,0,0,0,0,1],
    library:  [.142,.359,2.46,.56,-.192,.096],
    projects: [.682,.637,2.32,.49,.07,-.16],
    window:   [.5215,.355,3.1,.81,0,0,0,1]
  }
  let current=home,start=home,target=home,time=0,duration=1,dirty=true
  let walking=false,pianoTrip=false
  const ray=new T.Vector3()
  let focus={zoom:1,x:793,y:496}
  let lastTransform
  let hitDepths
  // A small sideways eye movement with the projection centered on the
  // perimeter plane. Apply it before rotation so the border stays fixed.
  const perimeter=6.5
  scene.matrixAutoUpdate=false
  const up=new T.Vector3(0,1,0)
  function lookAround(forward,h){
    // Turn about the eye after framing the shot. The steepest corner
    // ray still lands inside the extended painting.
    const reach=1-ramp(0,1.5,forward)
    const yaw=.033*reach*look.x,pitch=.022*reach*look.y
    const turning=Math.max(Math.abs(yaw),Math.abs(pitch))>1e-6
    const dx=turning ? .20*reach*look.x : 0
    const dy=turning ? .13*reach*look.y : 0
    scene.matrix.set(
      1,0,-dx/perimeter,-dx,
      0,1,-dy/perimeter,-dy,
      0,0,1,0,
      0,0,0,1)
    scene.matrixWorldNeedsUpdate=true
    // Additional displacement behind the window, in painting pixels.
    valleyShift.value.set(dx*22,dy*22)
    if(turning)camera.rotateOnWorldAxis(up,-yaw)
    if(turning)camera.rotateX(pitch)
    // Rotate the hit plane around the same eye, one focal length in
    // front of the artwork. CSS has a downward-positive Y axis.
    const f=stage.clientHeight/h
    const transform=turning ? `translate(-50%,-50%) perspective(${f}px)
      translateZ(${f}px) rotateX(${pitch}rad) rotateY(${yaw}rad) translateZ(-${f}px)` : ''
    if(transform===lastTransform)return
    lastTransform=transform
    for(const layer of stage.querySelectorAll('#pins,#surfaces'))layer.style.transform=transform
    // Controls are added after createRoom. Sample each center once.
    hitDepths??=Array.from(stage.querySelectorAll('#pins .pin,#surfaces button'),el=>{
      const u=parseFloat(el.style.left)/100+(parseFloat(el.style.width)||0)/200
      const v=parseFloat(el.style.top)/100+(parseFloat(el.style.height)||0)/200
      return [el,1/perimeter-1/depth(u,v)]
    })
    for(const [el,delta] of hitDepths){
      el.style.translate=turning ? `${dx*f*delta}px ${-dy*f*delta}px` : ''
    }
  }
  function positionCamera(t){
    const smooth=t*t*(3-2*t)
    current=start.map((x,i)=>x+((target[i]??0)-x)*smooth)
    const [u,v,forward,lens,yaw,tilt,piano,atWindow,resume,blog]=current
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
    let h=T.MathUtils.lerp(baseHeight,span*d/(d-z),atWindow)
    // Register the top of the painted sheet behind the close-up roller.
    // Keep the same anchor on portrait screens and when changing readers.
    const machine=resume+blog
    let offset=0
    if(machine){
      const art=Math.max(visibleAspect,(1.66*resume+2.12*blog)/machine)
      const blogRoller=stage.clientHeight<=540 ? .88 : .79
      const roller=(.59*resume+blogRoller*blog)/machine
      h=T.MathUtils.lerp(h,aspect*d/(2.5*art*(d-z)),machine)
      offset=machine*(roller-.5-82*art/width)*h*(d-z)
    }
    camera.fov=2*Math.atan(h/2)*180/Math.PI
    camera.updateProjectionMatrix()
    ray.set(0,0,-1).applyQuaternion(camera.quaternion)
    let x=(u-.5)*aspect*d+ray.x*(d-z)/ray.z
    let y=(.5-v)*d+ray.y*(d-z)/ray.z+offset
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
    lookAround(forward,h)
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
    camera.position.set(x,y,-z)
  }
  // Resizing clears the WebGL buffer. Keep the last lit frame visible until
  // we can resize and redraw together, even with reduced motion enabled.
  let resizePending=true,painted=false
  new ResizeObserver(()=>{resizePending=true;dirty=true}).observe(stage)
  let light,last=0
  const targetSky=new T.Vector4()
  function applyLight(f){
    daylight.value+=f*(light.daylight-daylight.value)
    lamp.value+=f*(light.lamp-lamp.value)
    sky.value.lerp(targetSky,f)
  }
  reduced.addEventListener('change',()=>{recenter();dirty=true})
  new MutationObserver(()=>dirty=true).observe(room,{attributes:true,attributeFilter:['class']})
  function frame(now){
    const t=reduced.matches?1:clamp((now-time)/duration)
    if(!dirty && (reduced.matches || document.hidden || document.querySelector('dialog[open]:not(.machine),.machine.reading')))return
    if(!dirty && now-last<1000/36)return
    if(!texture.image||!light)return
    if(resizePending){
      const w=stage.clientWidth,h=stage.clientHeight
      if(!w||!h)return
      renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,2,2400/w))
      camera.aspect=w/h
      resizePending=false
    }
    const dt=Math.min(.08,(now-last)/1000)
    if(!reduced.matches)seconds.value+=dt
    if(reduced.matches||!mouse.matches||!edgesReady.value){
      easeLook.set(0,0)
      look.set(0,0)
    }else{
      // Two stages ease into a turn and soften sudden direction changes.
      const blend=1-Math.exp(-dt/.19)
      easeLook.lerp(aimLook,blend)
      look.lerp(easeLook,blend)
    }
    last=now
    applyLight(reduced.matches?1:.095)
    motion.value=reduced.matches?0:1
    if(reduced.matches)gaze.value.set(0,0)
    else gaze.value.lerp(pointer,.105)
    positionCamera(t)
    if(pianoTrip && target===home && current[6]<.075)room.classList.remove('returning-piano')
    const windTime=seconds.value-.17
    gust.value.set((breezeAt(windTime,0)-.52)/.47,(breezeAt(windTime,1)-.52)/.47)
    const approach=ramp(0,1.6,current[2])
    updateCurtains(seconds.value,motion.value*(1-approach)*daylight.value,daylight.value,sky.value)
    updateButterfly(seconds.value,!reduced.matches && current[6]<.1 && daylight.value>.45)
    specks.visible=!reduced.matches
    renderer.render(scene,camera)
    if(!painted){
      stage.classList.add('painted')
      canvas.style.opacity=1
      painted=true
    }
    dirty=t<1
  }
  renderer.setAnimationLoop(frame)
  const move=id=>{
    aimLook.set(0,0)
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
  move.setLight=next=>{
    const initial=!light
    light=next
    targetSky.set(next.morning,next.sunset,next.blue,next.slope)
    if(initial||reduced.matches)applyLight(1)
    dirty=true
  }
  return move
}
