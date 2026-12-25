import {pianoSurface} from './score.js'
import * as T from 'three'
import {width,height} from './artwork.js'

// Register the book spine and keyboard against their positions in room.png.
// Project from the seated eye so the final view samples the original art exactly.
const centerX=1498,centerY=487,span=450
const wall=6.5,eye=3.15
const x=(centerX-width/2)*wall/height,y=(height/2-centerY)*wall/height
const lens=span/width*wall/(wall-eye)
export const pianoStop=[centerX/width,centerY/height,eye,lens,0,0,1]

export function pianoDetail(scene,daylight,ramp,invalidate){
  const map=new T.Texture()
  // Keep the full scan separate from the low-resolution paper. Project
  // its ink at screen resolution, even when inspecting individual bars.
  const scoreMap=new T.Texture()
  scoreMap.anisotropy=4
  pianoSurface(image=>{
    scoreMap.image=image
    scoreMap.needsUpdate=true
  }).then(surface=>{
    map.image=surface
    map.needsUpdate=true
    invalidate()
  }).catch(error=>console.warn('Piano detail unavailable',error))
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  // The room ends halfway along the instrument. Carry its trim beyond
  // that boundary while the lens is still wide enough to see past the keys.
  const surround=new T.PlaneGeometry(1,1)
  const attrs=surround.attributes
  for(let i=0;i<4;i++){
    const u=attrs.uv.getX(i),v=attrs.uv.getY(i)
    const px=width-110+u*260
    attrs.position.setXYZ(i,(px-width/2)*wall/height,y+(v-.5)*.66*wall,-wall+.005)
    attrs.uv.setXY(i,(px-centerX)/span+.5,(v-.5)*.66*width/span+.5)
  }
  const trim=new T.Mesh(surround,new T.MeshBasicMaterial({map}))
  trim.material.transparent=true
  trim.material.depthWrite=false
  trim.renderOrder=-1
  trim.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv;
      // Continue the cabinet below the keyboard and the teal wall above it.
      vec3 wood=texture2D(map,vec2(uv.x,.016+.02*sin(uv.y*23.))).rgb;
      vec3 wall=texture2D(map,vec2(.54+(uv.x-.5)*.12,.97+.018*sin(uv.y*28.))).rgb;
      vec3 paint=texture2D(map,uv).rgb;
      paint=mix(wood,paint,smoothstep(-.09,.01,uv.y));
      paint=mix(paint,wall,smoothstep(1.,1.012,uv.y));
      diffuseColor.rgb*=paint;
      float apron=smoothstep(-.15,-.025,uv.y)*(1.-smoothstep(.04,.18,uv.y));
      float start=mix(.66,.49,apron);
      diffuseColor.a*=smoothstep(start,start+.032,uv.x);
    `)
  }
  scene.add(trim)
  const geometry=new T.PlaneGeometry(1,1,96,96)
  const {position,uv}=geometry.attributes
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i)
    const book=ramp(.27,.31,u)*ramp(.73,.69,u)*ramp(.28,.31,v)*ramp(.68,.64,v)
    const depth=wall-.015-book*(.025+.07*v)-.12*ramp(.65,.68,v)-.14*ramp(.8,.92,v)
    const scale=(depth-eye)*lens
    position.setXYZ(i,x+(u-.5)*scale*width/height,y+(.5-v)*scale,-depth)
  }
  const detail={value:0}
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{detail,daylight,scoreMap:{value:scoreMap}})
    shader.fragmentShader='uniform sampler2D scoreMap; uniform float detail, daylight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // Inverse projection of the curved left and right pages (pageUV).
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1586.,992.);
      float t=(p.y-296.)/346.;
      bool rightPage=p.x>800.;
      float outerX=rightPage?1080.+42.*t:513.-44.*t;
      float innerX=rightPage?810.+2.*t:788.-2.*t;
      float across=(p.x-innerX)/(outerX-innerX);
      float curve=9.*exp(-12.*max(0.,across))+5.*across*across;
      float v=(p.y-305.-curve)/(325.-3.*across);
      float u=rightPage?across:1.-across;
      vec2 scan=vec2(((rightPage?686.:0.)+u*680.)/1367.,1.-v);
      float ink=1.-texture2D(scoreMap,scan).r;
      if(u>=0. && u<=1. && v>=0. && v<=1. && textureSize(scoreMap,0).x>1){
        vec3 absorption=1.-pow(ink,.74)*vec3(.86,.88,.90);
        diffuseColor.rgb*=absorption*absorption;
      }
      vec2 edge=min(vMapUv,1.-vMapUv);

      float mask=smoothstep(0.,.055,edge.x)*smoothstep(0.,.018,vMapUv.y)
        *smoothstep(.065,.11,1.-vMapUv.y);
      mask=max(mask,smoothstep(.65,.69,vMapUv.x));
      diffuseColor.a*=mix(mask,1.,smoothstep(.92,1.,detail));
      diffuseColor.rgb*=mix(vec3(.28,.32,.46),vec3(1.),daylight);
    `)
  }
  const mesh=new T.Mesh(geometry,material)
  scene.add(mesh)
  return progress=>{
    const ready=!!map.image
    trim.visible=ready && progress>.19
    trim.material.opacity=ramp(.19,.39,progress)
    trim.material.color.setRGB(.28+.72*daylight.value,.32+.68*daylight.value,.46+.54*daylight.value)
    mesh.visible=ready && progress>0
    detail.value=progress
    material.opacity=ramp(.085,.19,progress)
    return ready
  }
}
