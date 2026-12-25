import * as T from 'three'
import {turnLeaf} from './turn-leaf.mjs'

// All dimensions are measured in page widths. The binding is the local origin.
export function binding(canvas,art,{board,print,spine,count=2,leather={}}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,8000)
  camera.position.z=4000
  const pages=new Map()
  const cover=board()
  function page(i){
    if(!pages.has(i))pages.set(i,print(i,art))
    return pages.get(i)
  }
  const book=new T.Group()
  scene.add(book)
  function mesh(parent,geo,options,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,new T.MeshBasicMaterial(options))
    parent.add(obj);obj.position.set(x,y,z)
    return obj
  }
  function strip(parent,x,y,z,w,h,d,color){
    return mesh(parent,new T.BoxGeometry(w,h,d),{color},x,y,z)
  }
  const halves=[-1,1].map(s=>{
    const hinge=new T.Group()
    book.add(hinge)
    strip(hinge,.525*s,0,-.07,1.055,1.36,.028,leather.board??0x183b30)
    strip(hinge,.521*s,0,-.054,1.04,1.333,.01,leather.trim??0xb29252)
    strip(hinge,.52*s,0,-.047,1.037,1.33,.009,leather.lining??0x315443)
    const block=new T.Group()
    hinge.add(block)
    for(let i=0;i<9;i++){
      strip(block,(.51-i*.0012)*s,0,-.041+i*.0048,1.024-i*.002,1.312-i*.006,.0048,i%2?0xb69664:0xf0dbac)
    }
    if(s===-1){
      const front=mesh(hinge,new T.PlaneGeometry(1.05,1.35),{map:cover},-.525,0,-.086)
      front.rotation.y=Math.PI
    }
    const g=new T.PlaneGeometry(1,1.25,40,1)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=.5+s*p.getX(i)
      p.setZ(i,.012*Math.sin(u*Math.PI)+.008*Math.sin(2*u*Math.PI))
      p.setY(i,p.getY(i)*(1+.012*Math.sin(u*Math.PI)))
    }
    const face=mesh(hinge,g,{map:cover},s*.5,0,.004)
    return {hinge,face,block}
  })
  const joint=strip(book,0,0,-.09,.084,1.36,.045,leather.joint??0x19362a)
  const ribbon=strip(book,.82,-.691,-.046,.065,.115,.004,0x832c22)
  const thread=strip(book,.837,-.691,-.042,.003,.113,.003,0xd8a160)
  const spineMap=spine?.()
  const back=spineMap&&mesh(book,new T.PlaneGeometry(.235,1.36),{map:spineMap},-.008,0,0)
  if(back)back.rotation.y=-Math.PI/2
  const leaf=[T.FrontSide,T.BackSide].map((side,i)=>{
    const geo=new T.PlaneGeometry(1,1.25,40,1)
    const uv=geo.attributes.uv
    if(i)for(let j=0;j<uv.count;j++)uv.setX(j,1-uv.getX(j))
    return mesh(book,geo,{map:cover,side},0,0,.024)
  })
  function show(index,turn){
    const base=turn?turn.base:index
    const end=turn?base+1:index
    halves[0].face.material.map=page(base*2)
    halves[1].face.material.map=page(end*2+1)
    for(let i=0;i<2;i++){
      const o=leaf[i]
      o.visible=!!turn
      if(turn){
        o.material.map=page(base*2+i+1)
        turnLeaf(o.geometry,turn.fraction)
        o.material.color.setScalar(.99-.19*Math.sin(Math.PI*turn.fraction))
      }else o.material.map=cover
      halves[i].block.scale.x=.995+(i?1-index/(count-1):index/(count-1))*.009
    }
    if(!turn)for(const [i,tex] of pages)if(Math.floor(i/2)!==index){
      tex.dispose();pages.delete(i)
    }
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    renderer.setPixelRatio(Math.min(2.5,Math.max(1.5,devicePixelRatio)))
    renderer.setSize(w,h,false)
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2
    camera.updateProjectionMatrix()
  }
  function draw(open,pan){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const unit=Math.min(w/(pan===0?2.23:1.09),h/1.49)
    const size=unit*(.39+.61*open)
    book.scale.setScalar(size)
    book.rotation.x=-.78*(1-open)-.038
    book.rotation.z=.045*(1-open)
    book.position.set(-size*(.51*(1-open)+pan*.513*open),-h*.22*(1-open),0)
    halves[0].hinge.rotation.y=Math.PI*(1-open)
    renderer.render(scene,camera)
  }
  // With the spine facing the lens, the page widths extend into the shelf.
  // Clear the shelf first, then rotate the closed boards, then open the hinge.
  function fromShelf(progress,pan,hover,single){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const shelf=Math.max(w,h*1.777)
    const phase=(start,end)=>{
      const t=T.MathUtils.clamp((progress-start)/(end-start),0,1)
      return t*t*(3-2*t)
    }
    const pull=phase(0,.22), face=phase(.18,.46), open=phase(.65,1)
    const slot=h*.635/1.36
    const read=Math.min(w/(single?1.09:2.22),Math.max(100,h*.94-126)/1.36)
    const closed=Math.min(w/1.28,(h-90)/1.48)
    const size=T.MathUtils.lerp(T.MathUtils.lerp(slot*(1+.23*pull+.065*hover*(1-pull)),closed,face),read,open)
    const angle=Math.PI/2*(1-face)
    book.scale.setScalar(size)
    back.scale.x=T.MathUtils.lerp(.061*shelf/(slot*.235),.76,face)
    back.visible=open<.02
    joint.visible=ribbon.visible=thread.visible=face>.95
    book.rotation.set(-.075*Math.sin(progress*Math.PI),angle,0,'YXZ')
    book.position.set(.003*shelf*(1-face)-size*(.52*Math.cos(angle)*(1-open)+pan*.51*open),
      h*(.018*(1-face)+.024*pull*(1-face)+.016*hover*(1-pull)),0)
    halves[0].hinge.rotation.y=Math.PI*(1-open)
    renderer.render(scene,camera)
    return {width:size,left:w/2+book.position.x-size*.5,top:h/2-book.position.y}
  }
  return {resize,show,draw,fromShelf,dispose(){
    spineMap?.dispose()
    scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
    cover.dispose();pages.forEach(tex=>tex.dispose());renderer.dispose()
  }}
}

