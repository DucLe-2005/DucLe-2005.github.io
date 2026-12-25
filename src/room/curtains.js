import * as T from 'three'
import {width,height} from './artwork.js'
import {breezeAt} from './atmosphere.js'

// Only the loose face of each curtain lifts away from its lining. Each row
// joins two points on the fabric, in the original painting's coordinates.
const panels=[
  {
    rows:[[436,147,561,147],[412,202,544,202],[389,254,527,255],
      [362,296,505,297],[342,337,484,341],[327,382,456,404],
      [312,403,445,433],[299,427,437,471]],
    hem:[[0,427],[.06,421],[.15,421],[.29,425],[.48,434],[.65,446],
      [.81,458],[.86,458],[.88,447],[.91,449],[1,471]]
  },
  {
    rows:[[1118,157,1235,157],[1123,229,1238,229],[1127,300,1241,300],
      [1134,370,1245,360],[1149,432,1246,411],[1168,499,1253,470],
      [1174,543,1262,496],[1162,586,1272,524]],
    hem:[[0,586],[.21,577],[.39,568],[.62,551],[.65,557],[.69,551],
      [.79,545],[.94,533],[1,524]]
  }
]

function hemY(hem,u){
  const i=hem.findIndex(([x])=>x>=u)
  if(!i)return hem[0][1]
  const [a,y]=hem[i-1],[b,z]=hem[i]
  return T.MathUtils.lerp(y,z,(u-a)/(b-a))
}

function panel(scene,map,depth,side){
  const {rows,hem}=panels[side]
  const across=48,down=56,stride=across+1
  const surface=new T.PlaneGeometry(1,1,across,down)
  const {position,uv}=surface.attributes
  const tint=new T.BufferAttribute(new Float32Array(position.count*3),3)
  surface.setAttribute('color',tint)
  const samples=[]
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i)
    const row=v*(rows.length-1),j=Math.min(rows.length-2,Math.floor(row))
    // Smooth the side contours between the traced rows.
    const at=k=>{
      const a=rows[j][k],b=rows[j+1][k],f=row-j
      const m=j ? (b-rows[j-1][k])/2 : b-a
      const n=j+2<rows.length ? (rows[j+2][k]-a)/2 : b-a
      return a+f*(m+f*(3*(b-a)-2*m-n+f*(2*(a-b)+m+n)))
    }
    const x=T.MathUtils.lerp(at(0),at(2),u)
    const y=T.MathUtils.lerp(at(1),at(3),u)+v**6*(hemY(hem,u)-T.MathUtils.lerp(rows.at(-1)[1],rows.at(-1)[3],u))
    const z=depth(x/width,y/height)
    samples.push({x,y,z,u,v,px:x,py:y,d:z})
    uv.setXY(i,x/width,1-y/height)
    position.setXYZ(i,(x-width/2)*z/height,(height/2-y)*z/height,-z)
  }
  // Cover the painted trim with a strip of plain inner fabric. The loose
  // face carries the only visible embroidery when the two layers separate.
  const lining=surface.clone()
  const {uv:liningUV,position:base}=lining.attributes
  const shade=new T.BufferAttribute(new Float32Array(base.count*4),4)
  lining.setAttribute('color',shade)
  for(const [i,{y,z,u,v}] of samples.entries()){
    const free=side?u:1-u
    const edge=T.MathUtils.smoothstep(v,.75,1)*T.MathUtils.smoothstep(free,0,.28)
    const innerX=side?1188+38*u:359+34*u
    const innerY=side?366+34*v:444+12*v
    liningUV.setXY(i,innerX/width,1-innerY/height)
    // Hide the bright outline under the hem without extending past the tips.
    const overlap=(side?6:9)*edge*T.MathUtils.smoothstep(1-free,0,.065)
    base.setY(i,(height/2-y-overlap)*z/height)
    const value=side ? .51 : .91
    const opacity=1-T.MathUtils.smoothstep(v,.955,1)
    shade.setXYZW(i,value,value,value,opacity)
  }
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,
    side:T.DoubleSide,depthWrite:false,depthTest:false})
  const back=new T.Mesh(lining,material.clone()),front=new T.Mesh(surface,material)
  back.renderOrder=-3
  front.renderOrder=-2
  front.frustumCulled=false
  scene.add(back,front)
  const direction=side?1:-1
  return (t,strength,day,sky)=>{
    front.visible=back.visible=strength>0
    if(!front.visible)return
    const warmth=.13*sky.x+.46*sky.y
    material.color.setRGB(.12+.88*day+warmth,.19+.81*day-.12*sky.y,.36+.64*day-warmth*.76)
    back.material.color.copy(material.color)
    material.opacity=T.MathUtils.smoothstep(strength,0,.35)
    back.material.opacity=T.MathUtils.smoothstep(strength,0,.35)
    // The pressure wave reaches the free corners last. Integrate the bend
    // down each strip so lifting the fabric shortens its projected length.
    const time=t-side*.39
    const envelope=.75+.17*Math.sin(.49*time)+.08*Math.sin(.87*time)
    for(let j=0;j<=down;j++){
      const v=j/down
      const wind=envelope*breezeAt(time-.69*v,side)
      const phase=2.65*time-5*v
      for(let k=0;k<=across;k++){
        const i=j*stride+k,{x,y,z,u}=samples[i]
        const free=side?u:1-u
        const wave=Math.sin(phase+u*3.8)
        const load=v*v*free*strength
        const swing=load*(.11+.18*wind+.038*wave)
        const lift=load*(.055+.27*wind+.033*Math.sin(phase+u*5-.9))
        let px=x,py=y,d=z
        if(j){
          const prev=samples[i-stride]
          const dx=x-prev.x,dy=y-prev.y
          const run=dy*Math.cos(lift)
          px=prev.px+dx*Math.cos(swing)+direction*run*Math.sin(swing)
          py=prev.py+run*Math.cos(swing)-direction*dx*Math.sin(swing)
          d=prev.d+z-prev.z-dy*Math.sin(lift)*z/height
        }
        samples[i].px=px
        samples[i].py=py
        samples[i].d=d
        position.setXYZ(i,(px-width/2)*d/height,(height/2-py)*d/height,-d)
        const light=1+load*(.13*wave+.09*wind)
        tint.setXYZ(i,light,light,light)
      }
    }
    position.needsUpdate=tint.needsUpdate=true
  }
}

export function curtains(scene,map,depth){
  const update=panels.map((_,side)=>panel(scene,map,depth,side))
  return (...args)=>update.forEach(move=>move(...args))
}
