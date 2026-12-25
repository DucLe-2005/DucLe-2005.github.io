import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function createStudio(stage,reduced){
 const canvas=stage.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(38,1,.03,50)
 scene.background=new T.Color(0xffefcb)
 const pi=Math.PI, V=(...a)=>new T.Vector3(...a)
 let seed=711
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const materials=new Map()
 function mat(color,options={}){
   if(color.isMaterial)return color
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,...options}))
   return materials.get(color)
 }
 function texture(draw){
   const c=document.createElement('canvas');c.width=c.height=512
   draw(c.getContext('2d'))
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 const grain=texture(c=>{
   c.fillStyle='#e9c9a4';c.fillRect(0,0,512,512)
   for(let i=0;i<4100;i++){
     let y=random()*512,x=random()*650-140
     c.strokeStyle=random()>.45?'#58200819':'#ffefb42e'
     c.lineWidth=random()*2
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+100,y+random()*7,x+random()*500,y);c.stroke()
   }
 })
 const wood=c=>mat(c,{map:grain,roughness:.56})
 const oak=wood(0xb46f40),walnut=wood(0x74402c),dark=wood(0x47271f),edge=wood(0xe2964f)
 const brass=mat(0xf1ae4d,{metalness:.38,roughness:.28}),ink=mat(0x192128),ivory=mat(0xffe4af)
 const green=mat(0x174a42),wine=mat(0x872f24)
 function add(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
 function group(p,x=0,y=0,z=0){return add(p,new T.Group(),x,y,z)}
 function mesh(p,g,m,x,y,z){
   const o=add(p,new T.Mesh(g,mat(m)),x,y,z)
   o.castShadow=o.receiveShadow=true;return o
 }
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9),tube=new T.CylinderGeometry(1,1,1,24)
 function box(p,m,x,y,z,w,h,d,r=0){
   const o=mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):cube,m,x,y,z)
   if(!r)o.scale.set(w,h,d)
   return o
 }
 function ball(p,m,x,y,z,a,b=a,c=a){
   const o=mesh(p,sphere,m,x,y,z);o.scale.set(a,b,c);return o
 }
 function cyl(p,m,x,y,z,r,h){const o=mesh(p,tube,m,x,y,z);o.scale.set(r,h,r);return o}
 function bar(p,m,a,b,r){
   const d=b.clone().sub(a),o=cyl(p,m,...a.clone().lerp(b,.5).toArray(),r,d.length())
   o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
 }
 const fixed=group(scene)
 const dynamic=group(scene)
 const sky=new T.HemisphereLight(0xfff5da,0xe5ae84,1.2);scene.add(sky)
 const sun=add(scene,new T.DirectionalLight(0xffe0a2,3.1),2,6,-6)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:22})
 sun.shadow.normalBias=.007;sun.shadow.bias=-.00018;sun.shadow.radius=3
 const fill=add(scene,new T.DirectionalLight(0xffe0ae,.94),-4,4,4)
 const lamp=add(scene,new T.PointLight(0xffbd52,1.5,4),-2,2.28,.12)
 const glow=new T.MeshBasicMaterial({color:0xffe7a5})
 const wall=0x245054
 for(let i=0;i<32;i++)box(fixed,i%3===0?walnut:oak,-6+i*.39,-.045,1,.39,.09,10)
 for(const s of [-1,1]){
   box(fixed,wall,4.45*s,3,-3,3.1,6,.2)
   box(fixed,wall,5.85*s,3,1,.2,6,8)
   box(fixed,walnut,5.71*s,.77,1,.14,1.54,8)
   box(fixed,oak,5.61*s,1.55,1,.2,.1,8)
   for(const x of [2.88,3.08,5.6])box(fixed,walnut,s*x,3,-2.8,.14,6,.26)
 }
 box(fixed,wall,0,.83,-3,6,1.66,.18)
 box(fixed,wall,0,5.8,-3,6,.54,.2)
 box(fixed,walnut,0,5.63,-2.82,12,.28,.4)
 box(fixed,oak,0,1.66,-2.74,6.24,.15,.64,.04)
 for(let x=-3;x<=3;x++)box(fixed,oak,x*.95,3.6,-2.97,x%3===0?.13:.057,3.93,.16)
 for(const y of [1.8,3.09,4.46,5.47])box(fixed,oak,0,y,-2.96,5.8,.066,.17)
 // Only the distant view uses the earlier painting.
 const town=new T.TextureLoader().load('/room.png')
 town.colorSpace=T.SRGBColorSpace;town.repeat.set(.211,.375);town.offset.set(.416,.458)
 const outside=mesh(scene,new T.PlaneGeometry(10,7.6),new T.MeshBasicMaterial({map:town}),0,3.62,-6.1)
 outside.castShadow=false
 const drapes=[]
 const silk=new T.MeshStandardMaterial({color:0xffedc7,side:T.DoubleSide,transparent:true,opacity:.82,emissive:0x634b2d})
 bar(fixed,brass,V(-3.4,5.33,-2.37),V(3.4,5.33,-2.37),.044)
 for(const s of [-1,1]){
   const curtain=mesh(dynamic,new T.PlaneGeometry(1,1,44,28),silk,0,0,0)
   curtain.frustumCulled=false;curtain.castShadow=false
   drapes.push(t=>{
     const {position,uv}=curtain.geometry.attributes
     for(let i=0;i<position.count;i++){
       const u=uv.getX(i), v=1-uv.getY(i),wave=Math.sin(t*1.25+u*3-v*4),pleat=Math.sin(31*u+v+wave*.32)
       position.setXYZ(i,s*(1.49+1.26*u+.56*Math.sin(v*2.45)+v*.14*wave),5.34-v*(3.48+.039*pleat+.12*wave),-2.37+.13*pleat+.19*v*v*(wave+1))
     }
     position.needsUpdate=true;curtain.geometry.computeVertexNormals()
   })
 }
 // Library and filing cabinet
 const shelf=group(fixed,-4.04,0,-1.37);shelf.rotation.y=.52
 const tones=[0x833628,0x255155,0x3b3028,0x384157,0x835833,0x525635,0x683335]
 box(shelf,dark,0,2.62,-.39,2.45,5.25,.15)
 for(const x of [-1.19,1.19])box(shelf,walnut,x,2.6,0,.15,5.2,.87)
 const book=group(scene);book.copy(shelf,false)
 const pull=group(book,-.236,2.713,.12)
 for(let j=0;j<5;j++){
   let y=1.81+j*.84
   box(shelf,oak,0,y,0,2.56,.115,.98)
   box(shelf,edge,0,y,.495,2.56,.032,.025)
   if(j===4)break
   for(let i=0;i<14;i++){
     let featured=i===5&&j===1
     let p=featured?pull:group(shelf,(i-6.5)*.157,y+.063,.1+random()*.06)
     let h=.48+random()*.225
     box(p,featured?green:tones[Math.floor(random()*7)],0,h/2,0,.147,h,.54)
     for(const f of [.11,.17,.8])box(p,brass,0,h*f,.274,.134,.012,.009)
     box(p,brass,0,h*.62,.274,.068,.039,.01)
   }
 }
 box(shelf,dark,0,.85,0,2.32,1.72,.76)
 const cabinet=group(scene);cabinet.copy(shelf,false)
 const drawer=group(cabinet,0,0,0)
 for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){
   const p=j===2&&i===0?drawer:shelf,x=i*.745,y=.26+.422*j
   box(p,oak,x,y,.39,.722,.393,.18,.022)
   box(p,brass,x,y+.05,.49,.29,.136,.03)
   box(p,ivory,x,y+.05,.51,.217,.078,.015)
   ball(p,brass,x,y-.08,.539,.056)
 }
 for(const x of [-.336,.336])box(drawer,walnut,x,1.1,.03,.04,.32,.69)
 for(let i=0;i<6;i++)box(drawer,ivory,0,1.16,.25-i*.09,.6,.36,.03)
 // Upright piano
 const piano=group(fixed,4,0,-1.35);piano.rotation.y=-.57
 box(piano,dark,0,1.45,-.29,3,2.86,.79,.07)
 for(const y of [.18,1.23,2.15,2.86]){
   box(piano,walnut,0,y,-.26,3.13,.12,.95,.035)
   box(piano,brass,0,y,.22,3.04,.018,.019)
 }
 box(piano,dark,0,1.24,.46,3.08,.18,.77,.04)
 for(const x of [-1.45,1.45]){
   cyl(piano,walnut,x,.62,.653,.087,1.25)
   for(const y of [.12,1,1.13])cyl(piano,brass,x,y,.653,.112,.055)
   box(piano,walnut,x,1.43,.44,.17,.27,.8,.04)
 }
 const keys=group(scene);keys.copy(piano,false)
 const cover=group(keys,0,1.54,.22)
 box(cover,walnut,0,0,.278,2.74,.058,.58,.02)
 box(cover,brass,0,.027,.513,2.68,.012,.017)
 for(let i=0;i<35;i++){
   const x=(i-17)*.077
   box(piano,ivory,x,1.356,.52,.073,.082,.55)
   if(![2,6].includes(i%7))box(piano,ink,x+.038,1.43,.419,.039,.075,.32)
 }
 for(const x of [-.22,0,.22])box(piano,brass,x,.105,.35,.098,.055,.36,.02)
 box(piano,walnut,0,1.79,.24,1.24,.063,.192)
 for(const x of [-.256,.256]){
   const score=group(piano,x,2.12,.28);score.rotation.x=-.2;score.rotation.y=-x*.41
   box(score,ivory,0,0,0,.51,.65,.02)
   for(let j=0;j<5;j++)for(let k=0;k<5;k++)box(score,ink,0,j*.116+k*.013-.26,.013,.434,.004,.005)
 }
 const stool=group(fixed,3.65,0,.38);stool.rotation.y=-.52
 box(stool,wine,0,.76,0,1.21,.24,.72,.098)
 for(const x of [-.48,.48])for(const z of [-.26,.26])cyl(stool,dark,x,.33,z,.056,.67)
 // Desk, mouldings and drawers
 const desk=group(fixed,0,1.44,.36)
 box(desk,walnut,0,-.16,0,5.51,.18,2.26,.06)
 box(desk,oak,0,-.061,0,5.6,.122,2.32,.047)
 box(desk,brass,0,-.135,1.135,5.44,.016,.018)
 for(const x of [-2.37,2.37])for(const z of [-.87,.87]){
   box(desk,walnut,x,-.85,z,.24,1.31,.24,.04)
   for(const y of [-.69,-1.29])box(desk,edge,x,y,z,.284,.09,.284,.02)
 }
 for(let i=-1;i<=1;i++){
   const x=i*1.725
   box(desk,walnut,x,-.425,.45,1.7,.4,1.24,.032)
   box(desk,oak,x,-.425,1.08,1.58,.32,.032,.014)
   box(desk,walnut,x,-.425,1.1,1.5,.259,.027)
   for(let j of [-1,1]){
     const a=x+j*.39
     ball(desk,brass,a,-.42,1.13,.065,.066,.034)
     ball(desk,brass,a,-.42,1.19,.051)
   }
 }
 // Banker's lamp
 const light=group(desk,-2.17,0,-.29)
 for(const [y,r,h] of [[.04,.283,.08],[.09,.234,.06],[.15,.124,.085],[.58,.034,.87],[.94,.069,.112]])cyl(light,brass,0,y,0,r,h)
 for(const x of [-.43,.43]){
   bar(light,brass,V(0,.93,0),V(x,1.04,0),.025)
   cyl(light,brass,x,1.13,0,.021,.21)
   ball(light,brass,x,1.235,0,.052)
 }
 box(light,mat(0x02804c,{roughness:.19,emissive:0x00331a}),0,1.23,0,.83,.37,.53,.15)
 box(light,brass,0,1.088,0,.85,.04,.545,.019)
 box(light,glow,0,1.06,0,.79,.029,.49)
 cyl(light,brass,.29,.86,0,.006,.42);ball(light,brass,.29,.64,0,.028)
 // Vintage typewriter
 const machine=group(desk,0,0,.03)
 box(machine,ink,0,.105,0,1.37,.2,1.14,.083)
 box(machine,brass,0,.078,0,1.372,.024,1.145,.012)
 box(machine,ink,0,.291,-.237,1.34,.47,.605,.097)
 box(machine,brass,0,.41,.073,.44,.106,.027,.011)
 for(const s of [-1,1]){
   box(machine,ink,s*.64,.222,.25,.085,.21,.602,.034).rotation.x=.235
   cyl(machine,brass,s*.75,.597,-.326,.076,.158).rotation.z=pi/2
   cyl(machine,ink,s*.842,.597,-.326,.087,.059).rotation.z=pi/2
 }
 cyl(machine,ink,0,.596,-.326,.095,1.44).rotation.z=pi/2
 for(let j=0;j<4;j++)for(let i=0;i<11;i++){
   const x=(i-5)*.103+(j%2)*.026,z=.414-j*.114,y=.24+j*.034
   cyl(machine,brass,x,y,z,.045,.059)
   cyl(machine,ink,x,y+.032,z,.036,.012)
   cyl(machine,ivory,x,y+.039,z,.011,.003)
 }
 box(machine,ivory,0,.232,.523,.64,.051,.06,.019)
 const page=group(dynamic,0,2.03,.049);page.rotation.x=-.195
 box(page,ivory,0,.184,0,.934,.519,.009)
 for(let i=0;i<5;i++)box(page,0x895d38,-.05,.04+i*.056,.007,.45+random()*.25,.008,.002)
 // Letter folds around a hinge along the far edge
 const envelope=group(dynamic,-1.51,1.55,.9)
 const letter=group(desk,-1.51,0,.196)
 for(let i=0;i<5;i++)box(letter,ivory,0,.01+i*.02,0,1.04,.018,.665).rotation.y=.08*random()
 box(envelope,0xe6c392,0,0,-.344,1.06,.022,.688)
 const note=group(envelope)
 box(note,0xfff0cd,0,.017,-.331,.958,.008,.624)
 for(let i=0;i<7;i++)box(note,0x9f795b,-.04,.023,-.57+i*.059,.72-random()*.18,.006,.007)
 function triangle(p,a,b,c,m){
   const g=new T.BufferGeometry().setFromPoints([V(...a),V(...b),V(...c)])
   g.computeVertexNormals();const material=mat(m);material.side=T.DoubleSide
   mesh(p,g,material,0,0,0)
 }
 triangle(envelope,[-.53,.028,0],[-.53,.028,-.69],[.18,.028,0],0xf6d599)
 triangle(envelope,[.53,.028,0],[.53,.028,-.69],[-.18,.028,0],0xf0c98c)
 triangle(envelope,[-.53,.031,0],[.53,.031,0],[0,.031,-.397],0xffe6b1)
 const flap=group(envelope,0,.035,-.689)
 triangle(flap,[-.53,0,0],[.53,0,0],[0,0,.441],0xffebc3)
 cyl(flap,wine,0,.015,.367,.106,.031)
 cyl(flap,0xb43c23,0,.036,.367,.076,.017)
 const journal=group(dynamic,1.55,1.46,.72);journal.rotation.y=-.15
 box(journal,green,0,0,0,.855,.037,1.14,.017)
 box(journal,ivory,0,.078,0,.826,.136,1.108,.018)
 for(let i=0;i<14;i++)box(journal,0xb89466,0,.149,i*.062-.4,.671,.003,.004)
 const lid=group(journal,-.427,.172,0)
 box(lid,green,.427,0,0,.855,.045,1.14,.019)
 for(const z of [-.512,.512])box(lid,brass,.427,.025,z,.732,.005,.009)
 for(const x of [.067,.787])box(lid,brass,x,.025,0,.009,.005,1.028)
 box(lid,brass,.426,.027,0,.207,.006,.207).rotation.y=.785
 box(lid,green,.426,.032,0,.164,.006,.164).rotation.y=.785
 bar(desk,ink,V(2.05,.031,.78),V(2.23,.031,-.2),.032)
 for(let i=0;i<3;i++)box(desk,tones[i],1.65,.082+i*.16,-.742,1.01,.155,.638,.024).rotation.y=.08*i
 function plant(p,x,y,z,size,flowers=false){
   const vase=group(p,x,y,z);vase.scale.setScalar(size)
   ball(vase,0x397579,0,.21,0,.225,.26,.225)
   cyl(vase,brass,0,.38,0,.166,.049)
   for(let i=0;i<27;i++){
     const a=i*2.4,r=.12+random()*.32,b=V(r*Math.sin(a),.55+random()*.44,r*Math.cos(a))
     bar(vase,0x475521,V(0,.32,0),b,.009)
     if(flowers&&i%2){
       for(let j=0;j<5;j++)ball(vase,i%3?0xe57365:0xffb69c,b.x+.078*Math.sin(j*1.26),b.y+.078*Math.cos(j*1.26),b.z,.086,.08,.062)
       ball(vase,brass,b.x,b.y,b.z+.047,.06)
     }else{
       const leaf=ball(vase,i%3?0x688032:0x294822,...b.toArray(),.092,.227,.046)
       leaf.rotation.set(.45,a,-1.1)
     }
   }
 }
 plant(desk,-1.27,0,-.684,1.13,true)
 plant(piano,.29,2.93,-.205,1.38)
 plant(fixed,1.49,1.76,-2.48,.82)
 for(let i=0;i<7;i++)for(let j=0;j<8+i%4;j++){
   const x=-4.95+i*.42+Math.sin(j*.72)*.091,y=5.72-j*.15+Math.sin(i)*.44
   ball(fixed,j%2?0x62792a:0x42672c,x,y,-.524,.11,.182,.055).rotation.z=j%2?.5:-.5
 }
 // Small sunlit particles and painted contact shadows.
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:155},()=>[(random()-.5)*7,(random()-.5)*5,random()*3-1.7]).flat(),3))
 const motes=add(scene,new T.Points(particles,new T.PointsMaterial({size:.012,color:0xffedb6,transparent:true,opacity:.72})),0,0,0)
 particles.translate(0,2.7,0)
 const shade=texture(c=>{
   const g=c.createRadialGradient(256,256,10,256,256,255)
   g.addColorStop(0,'#160b05db');g.addColorStop(.6,'#190e0766');g.addColorStop(1,'#14090400')
   c.fillStyle=g;c.fillRect(0,0,512,512)
 })
 const ao=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
 for(const [x,z,w,d] of [[0,.04,2.22,1.86],[-1.5,.196,1.65,1.05],[1.55,.36,1.56,1.67],[-2.17,-.29,1,1],[-1.32,-.69,1.06,.8],[1.63,-.72,1.73,1.04]]){
   const o=mesh(scene,new T.PlaneGeometry(w,d),ao,x,1.445,z+.36)
   o.rotation.x=-pi/2;o.castShadow=false
 }
 // Brass decoration and key legends
 const face=texture(c=>{
   c.fillStyle='#191718';c.fillRect(0,0,512,512)
   c.fillStyle='#edc67a';c.font='54px Georgia';c.textAlign='center'
   c.fillText('D U C   L E',256,277)
   c.strokeStyle='#d4ab5e';c.lineWidth=5;c.strokeRect(29,185,454,140)
 })
 box(machine,new T.MeshStandardMaterial({map:face}),0,.423,.088,.366,.199,.004)
 for(const x of [-.47,.47])for(let j=0;j<6;j++)box(machine,brass,x,.382+j*.016,.071,.173,.006,.006)
 for(const x of [-2.45,2.45])for(const z of [-.92,.92]){
   const ring=mesh(desk,new T.TorusGeometry(.091,.005,6,28),brass,x,.005,z)
   ring.rotation.x=pi/2
 }
 for(const x of [-2.45,2.45])box(desk,brass,x,.004,0,.009,.006,1.84)
 for(const z of [-.92,.92])box(desk,brass,0,.004,z,4.9,.006,.009)
 // Batch static meshes sharing a finish into a single draw call.
 fixed.updateMatrixWorld(true)
 const batches=new Map()
 fixed.traverse(o=>{
   if(!o.isMesh)return
   if(!batches.has(o.material))batches.set(o.material,[])
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   batches.get(o.material).push(g.applyMatrix4(o.matrixWorld))
 })
 fixed.clear()
 for(const [m,gs] of batches)mesh(fixed,mergeGeometries(gs),m,0,0,0)
 batches.clear()
 // World-space anchors, camera stops and animated parts
 const stops={
   about:[V(-1.51,1.6,.55),V(-1.84,3.29,2.94),k=>{
     envelope.position.y=1.55+.57*k;envelope.rotation.x=.48*k
     flap.rotation.x=-2.92*k;note.position.z=-.36*k*k*k
   }],
   journal:[V(1.55,1.65,.72),V(1.81,3.73,2.64),k=>{
     journal.position.y=1.46+.36*k;journal.rotation.x=.29*k;lid.rotation.z=2.98*k
   }],
   resume:[V(0,1.86,.59),V(.12,2.82,3.24),k=>page.position.y=2.03+k*.32],
   library:[pull.localToWorld(V(0,.25,.27)),V(-2.36,3.21,1.69),k=>{pull.position.z=.12+.63*k;pull.rotation.x=.15*k}],
   projects:[V(1.65,1.74,-.38),V(1.88,3.54,2.25),()=>{}],
   piano:[keys.localToWorld(V(0,1.54,.52)),V(2.25,2.56,2.25),k=>cover.rotation.x=-1.44*k]
 }
 // Independent picking volumes keep the furniture interactive after batching.
 const targets=[],ray=new T.Raycaster()
 function target(id,base,pos,size){
   const o=new T.Mesh(cube)
   o.position.copy(base.localToWorld(V(...pos)))
   base.getWorldQuaternion(o.quaternion)
   o.scale.set(...size);o.updateMatrixWorld();o.name=id;targets.push(o)
 }
 target('about',desk,[-1.51,.1,.196],[1.09,.22,.7])
 target('journal',desk,[1.55,.1,.36],[.93,.24,1.16])
 target('resume',desk,[0,.4,0],[1.42,.85,1.08])
 target('projects',desk,[1.65,.24,-.742],[1.03,.49,.64])
 target('library',book,[0,3.47,.13],[2.4,3.36,.65])
 target('piano',keys,[0,1.61,0],[3,2.49,1.21])
 function pick(e){
   if(stage.closest(".scenery-only"))return
   const b=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera)
   return ray.intersectObjects(targets,false)[0]?.object.name
 }
 const pins=stage.querySelector('#pins')
 const home=V(0,3.6,7.72),center=V(0,2.12,-.6)
 const aim=center.clone(),from=home.clone(),was=center.clone()
 camera.position.copy(home)
 let selected,started=0,yaw=0,pitch=0,drag,dirty=true
 const weights={},initial={}
 function travel(id){
   selected=id;started=performance.now();dirty=true
   from.copy(camera.position);was.copy(aim)
   Object.assign(initial,weights)
 }
 travel.studio=true
 function resize(){
   const w=stage.clientWidth,h=stage.clientHeight
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.fov=Math.max(35,Math.min(46,61/camera.aspect))
   camera.updateProjectionMatrix();dirty=true
 }
 new ResizeObserver(resize).observe(stage);resize()
 const limit=(x,min,max)=>Math.max(min,Math.min(max,x))
 canvas.onpointerdown=e=>{
   if(selected||e.button!==0)return
   canvas.setPointerCapture(e.pointerId)
   drag=[e.clientX,e.clientY,yaw,pitch]
 }
 canvas.onpointermove=e=>{
   if(!drag){
     if(!selected)canvas.style.cursor=pick(e)?'pointer':'grab'
     return
   }
   canvas.style.cursor='grabbing'
   yaw=limit(drag[2]+(e.clientX-drag[0])*.0016,-.34,.34)
   pitch=limit(drag[3]+(e.clientY-drag[1])*.007,-.65,.85)
   dirty=true
 }
 canvas.onpointerup=e=>{
   if(!drag||Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)>5)return
   const id=pick(e)
   if(id)location.hash=id
 }
 canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor='grab'}
 canvas.ondblclick=()=>{yaw=pitch=0;travel()}
 const smooth=x=>{x=limit(x,0,1);return x*x*(3-2*x)}
 let last=-100
 function render(now){
   if(!dirty&&(reduced.matches||document.querySelector('dialog[open]')||now-last<32))return
   last=now
   const t=reduced.matches?10:(now-started)/1000
   const goal=stops[selected]
   const narrow=stage.clientWidth/stage.parentElement.clientWidth
   const end=goal?goal[1].clone().lerp(goal[0],-Math.min(.49,(narrow-1)*.24)):V(7.72*Math.sin(yaw),3.6+pitch,7.72*Math.cos(yaw))
   const target=goal?goal[0].clone():center.clone()
   if(goal)target.y+=selected==='about'?.57:selected==='journal'?.32:.13
   const f=smooth(t/1.15)
   camera.position.lerpVectors(from,end,f)
   aim.lerpVectors(was,target,f)
   camera.lookAt(aim);camera.updateMatrixWorld()
   const time=reduced.matches?0:now/1000
   motes.rotation.z=.036*time
   motes.position.y=.13*Math.sin(.4*time)
   drapes.forEach(fn=>fn(time))
   for(const [id,[anchor,,animate]] of Object.entries(stops)){
     const k=id===selected?smooth((t-.65)/.94):0
     weights[id]=(initial[id]||0)*(1-smooth(t/.68))+k
     animate(weights[id])
     const p=anchor.clone().project(camera)
     const pin=pins.querySelector('a[href="#'+id+'"]')
     if(!pin)continue
     pin.style.left=(50+p.x*50)+'%';pin.style.top=(50-p.y*50)+'%'
   }
   const dark=stage.closest('main').classList.contains('night')
   sky.intensity=dark?.7:1.24;sun.intensity=dark?.3:4.7;lamp.intensity=dark?7:1.55
   renderer.render(scene,camera)
   canvas.style.opacity=1
   dirty=t<1.65
 }
 new MutationObserver(()=>dirty=true).observe(stage.closest('main'),{attributes:true,attributeFilter:['class']})
 renderer.setAnimationLoop(render)
 return travel
}
