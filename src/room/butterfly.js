import * as T from 'three'
import {width,height} from './artwork.js'

// One wing in local coordinates, hinged at the thorax. The broad forewing
// and rounded hindwing share a dark edge with a row of pale spots.
function wingGeometry(){
  const shape=new T.Shape()
  shape.moveTo(0,2)
  shape.bezierCurveTo(4,8,13,15,17,13)
  shape.bezierCurveTo(19,11,16,1,12,-1)
  shape.bezierCurveTo(16,-8,6,-15,1,-7)
  shape.lineTo(0,2)
  const geo=new T.ShapeGeometry(shape)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    uv.setXY(i,x/20,(y+14)/30)
    position.setZ(i,.015*x*y)
  }
  return geo
}

function wingPattern(){
  const canvas=document.createElement('canvas')
  canvas.width=160;canvas.height=240
  const c=canvas.getContext('2d')
  c.setTransform(8,0,0,-8,0,128)
  c.fillStyle='#34202a'
  c.fillRect(0,-14,20,30)
  const amber=c.createLinearGradient(1,0,15,4)
  amber.addColorStop(0,'#ad401b')
  amber.addColorStop(.5,'#ff971c')
  amber.addColorStop(1,'#ffe489')
  c.fillStyle=amber
  for(const [x,y] of [[12,10],[14,7],[14,3],[12,0],[11,-4],[9,-7],[5,-8]]){
    c.beginPath()
    c.moveTo(1,0)
    c.quadraticCurveTo(x*.78,y*.72+2,x,y)
    c.quadraticCurveTo(x,y-3,1,0)
    c.fill()
  }
  c.fillStyle='#fff5cd'
  for(const [x,y] of [[10,10],[13,11],[16,11],[16,8],[15,5],[14,2],[12,-4],[10,-8],[7,-9]]){
    c.beginPath();c.arc(x,y,.72,0,Math.PI*2);c.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function butterfly(scene){
  const insect=new T.Group()
  const body=new T.Mesh(new T.SphereGeometry(1,8,8),new T.MeshBasicMaterial({color:0x321d18}))
  body.scale.set(1.1,6,1)
  insect.add(body)
  const geometry=wingGeometry(),map=wingPattern()
  const wings=[-1,1].map(side=>{
    const wing=new T.Mesh(geometry,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    wing.scale.x=side
    insect.add(wing)
    return wing
  })
  scene.add(insect)

  // A short visit to the bouquet, then a loop back to the open casement.
  // Z is the distance from the original camera, in room units.
  const route=new T.CatmullRomCurve3([
    [500,478,6.18],[554,424,6.1],[596,449,5.94],[669,338,6.13],
    [756,369,6.31],[869,287,6.58],[925,341,6.55],[872,401,6.3],
    [725,440,6.02],[663,395,5.95],[576,468,6.08],[539,440,6.12],[500,478,6.18]
  ].map(p=>new T.Vector3(...p)))
  const pos=new T.Vector3(),direction=new T.Vector3()
  return (time,active)=>{
    insect.visible=active
    if(!active)return
    const t=(time+2)%22
    const u=Math.min(1,t/16)
    const flying=Math.min(1,t,Math.max(0,16-t))
    const progress=u-Math.sin(2*Math.PI*u)/(2*Math.PI)*.63
    route.getPoint(progress,pos)
    route.getTangent(progress,direction)
    const x=pos.x+flying*5*Math.sin(t*4.1)
    const y=pos.y+flying*(6*Math.sin(t*5.2)+3*Math.sin(t*8))
    insect.position.set((x-width/2)*pos.z/height,(height/2-y)*pos.z/height,-pos.z)
    insect.scale.setScalar(6/height)
    insect.rotation.set(.42+.23*Math.sin(3*t)*flying,.35*Math.sin(2.4*t),
      -.4+flying*(.4-1.2*direction.x+.22*Math.sin(4*t)),'ZXY')
    const beat=.75+.57*Math.sin(31*t+1.7*Math.sin(3*t))
    const rest=.78+.42*Math.cos((t-16)*Math.PI)
    wings.forEach((wing,i)=>{
      const angle=T.MathUtils.lerp(rest,beat,flying)
      wing.rotation.y=(i?-1:1)*angle
      wing.material.color.setScalar(.67+.48*Math.cos(angle+.24*wing.scale.x))
    })
  }
}
