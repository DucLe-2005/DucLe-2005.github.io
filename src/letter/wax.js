import {postalMark} from './postal'
import * as T from 'three'
import {makeWaxGeometry} from './wax-geometry'

// The colour and relief use the same die. Its UV origin is at the bottom.
function die(){
  const size=512
  const c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d',{willReadFrequently:true})
  postalMark(g)
  const mask=g.getImageData(0,0,size,size).data
  const press=(u,v)=>mask[4*(Math.round((1-v)*511)*size+Math.round(u*511))+3]/255
  g.globalCompositeOperation='source-in'
  g.fillStyle='#df5545';g.fillRect(0,0,size,size)
  g.globalCompositeOperation='destination-over'
  const dye=g.createRadialGradient(220,152,16,256,256,257)
  dye.addColorStop(0,'#df493d');dye.addColorStop(.66,'#a32124')
  dye.addColorStop(.77,'#630e17');dye.addColorStop(.9,'#cf3933');dye.addColorStop(1,'#992328')
  g.fillStyle=dye;g.fillRect(0,0,size,size)
  return {c,press}
}

export function castWax(button,reduced){
  const canvas=button.querySelector('canvas')
  const {c,press}=die()
  let renderer
  try{
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  }catch{
    const g=c.getContext('2d')
    g.globalCompositeOperation='destination-in'
    g.beginPath();g.arc(256,256,250,0,2*Math.PI);g.fill()
    const mark=c.toDataURL()
    button.style.backgroundImage='url("'+mark+'")'
    return {imprint:()=>mark,dispose(){}}
  }
  renderer.setSize(420,420,false)
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-.58,.58,.58,-.58,.1,8)
  camera.position.z=3
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const rim=new T.MeshPhysicalMaterial({color:0xb52524,roughness:.38,clearcoat:.42,clearcoatRoughness:.21,ior:1.47})
  const face=rim.clone()
  Object.assign(face,{map,roughness:.54,clearcoat:.19})
  face.color.set(0xffffff)
  const geometry=makeWaxGeometry(T,press)
  const seal=new T.Mesh(geometry,[face,rim])
  scene.add(seal,new T.HemisphereLight(0xfff4de,0x8b2b1b,1.16))
  const sun=new T.DirectionalLight(0xffedcd,2.8)
  const amber=new T.DirectionalLight(0xff8a34,3.9)
  amber.position.set(-1,.6,-.4)
  scene.add(sun,amber)
  let x=0,y=0,frame=0,done=false
  function draw(){
    frame=0
    seal.rotation.set(.17-y*.08,x*.1-.09,-.04)
    seal.morphTargetInfluences[0]=.46+x*.11
    seal.morphTargetInfluences[1]=.37+y*.1
    sun.position.set(-.78+x*.51,1.05-y*.57,1.45)
    renderer.render(scene,camera)
  }
  function move(e){
    if(done||reduced.matches)return
    const b=button.getBoundingClientRect()
    x=e.type==='pointerleave'?0:2*(e.clientX-b.left)/b.width-1
    y=e.type==='pointerleave'?0:2*(e.clientY-b.top)/b.height-1
    if(!frame)frame=requestAnimationFrame(draw)
  }
  button.addEventListener('pointermove',move)
  button.addEventListener('pointerleave',move)
  draw()
  return {
    // Bake the last lit pose once. The two fracture faces then follow
    // different paper hinges without needing a second WebGL context.
    imprint(){
      draw()
      return canvas.toDataURL()
    },
    dispose(){
      done=true
      cancelAnimationFrame(frame)
      button.removeEventListener('pointermove',move)
      button.removeEventListener('pointerleave',move)
      geometry.dispose();map.dispose();face.dispose();rim.dispose();renderer.dispose()
    }
  }
}
