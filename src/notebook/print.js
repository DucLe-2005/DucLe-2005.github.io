import {stationery,handwriting} from './stationery.js'
import '@fontsource/caveat/latin-500.css'
import * as T from 'three'
import {spreads} from '../content/spreads.js'

export async function illustrations(){
  const art={}
  const images=['/studies.png',...spreads.flatMap(s=>s.screens?.map(([src])=>src) || (s.image?[s.image]:[]))]
  await Promise.all([...images.map(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    art[src]=img
  }),...['500 44px Caveat','600 80px "Cormorant Garamond"','500 22px Karla'].map(font=>document.fonts.load(font))])
  return art
}

const ink='#34251d', rust='#93412a', teal='#254a40'
export function sheet(){
  const canvas=document.createElement('canvas')
  canvas.width=1600;canvas.height=2000
  const c=canvas.getContext('2d')
  c.scale(2,2)
  function label(text,x,y,font,color=ink,align='left',spacing=0){
    c.font=font;c.textAlign=align;c.fillStyle=color;c.letterSpacing=spacing+'px'
    c.fillText(text,x,y)
  }
  function rule(x,y,w,color,h=1.5){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function finish(){
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    return tex
  }
  return {c,label,rule,finish}
}

export function board(){
  const {c,label,rule,finish}=sheet()
  c.fillStyle='#173c33';c.fillRect(0,0,800,1000)
  c.strokeStyle='#c59d5f';c.lineWidth=2
  for(const k of [35,43])c.strokeRect(k,k,800-2*k,1000-2*k)
  label('ENGINEERING',400,405,'500 26px Karla','#dfbe80','center',6)
  label('Notebook',400,508,'600 100px "Cormorant Garamond"','#f5da9c','center')
  rule(315,562,170,'#d8b370')
  label('Duc Le',400,830,'500 58px Caveat','#ebc983','center')
  return finish()
}

export function print(index,art){
  const spread=spreads[Math.floor(index/2)]
  const right=index%2
  const page=sheet()
  const {c,label,rule,finish}=page
  const top=right?'PROJECT   '+String(Math.floor(index/2)+1).padStart(2,'0'):'ENGINEERING NOTEBOOK'
  stationery(page,index,top,right?'Duc Le':'Vol. I')
  if(!right){
    label(spread.figure,400,192,'500 56px Caveat',teal,'center')
    c.save();c.globalCompositeOperation='multiply'
    if(spread.image||spread.screens){
      function photo(src,x,y,width){
        const img=art[src]
        const height=width*img.height/img.width
        c.save()
        c.globalCompositeOperation='source-over'
        c.shadowColor='#57331e55';c.shadowBlur=18;c.shadowOffsetY=9
        c.fillStyle='#fffaf0';c.fillRect(x-6,y-6,width+12,height+12)
        c.shadowColor='transparent'
        c.drawImage(img,x,y,width,height)
        c.restore()
      }
      if(spread.screens){
        const [home,library,reader]=spread.screens
        photo(library[0],68,232,664)
        photo(home[0],68,632,320)
        photo(reader[0],412,632,320)
      }else{
        const img=art[spread.image]
        photo(spread.image,58,516-342*img.height/img.width,684)
      }
    }else if(spread.id==='patient'||spread.id==='database'){
      diagram(spread.id,label,rule,c)
    }else if(spread.id==='view')c.drawImage(art['/studies.png'],0,0,1060,887,38,229,724,606)
    else c.drawImage(art['/studies.png'],1077,0,697,887,142,211,516,657)
    c.restore()
    label('Fig. '+(index/2+1)+'    /    '+spread.note,400,891,'500 35px Caveat',rust,'center')
  }else{
    const lines=spread.title.split('\n')
    lines.forEach((line,i)=>{
      c.font='500 80px Caveat'
      c.letterSpacing='0px'
      const size=Math.min(80,80*628/c.measureText(line).width)
      label(line,82,lines.length===1?232:199+74*i,`500 ${size}px Caveat`,teal)
    })
    const start=lines.length===1?309:346
    label(spread.body[0],84,start,'500 39px Caveat',rust)
    handwriting(page,spread.body.slice(1).map(t=>[t]),start+71,895)
  }
  return finish()
}

function diagram(id,label,rule,c){
  const patient=id==='patient'
  const nodes=patient?['gRPC','Kafka']:['8   14','25   37','62   81']
  function box(x,y,w,text,accent=false){
    c.fillStyle=accent?'#dfb16d55':'#9eb9a43a'
    c.fillRect(x-w/2,y-46,w,92)
    c.strokeStyle=accent?rust:teal;c.lineWidth=3
    c.strokeRect(x-w/2,y-46,w,92)
    label(text,x,y+13,'500 39px Karla',c.strokeStyle,'center')
  }
  box(400,332,310,patient?'Services':'20    |    50')
  nodes.forEach((text,i)=>{
    const x=patient?232+336*i:172+i*228
    const color=i===1?rust:teal
    rule(400,378,3,color,72)
    rule(Math.min(400,x),450,Math.abs(400-x)+3,color,3)
    rule(x,451,3,color,106)
    label('↓',x+1,589,'42px Georgia',color,'center')
    box(x,638,patient?226:184,text,i===1)
    const note=patient?['Request & reply','Analytics event'][i]:['< 20','20 to 49','≥ 50'][i]
    label(note,x,753,'500 36px Caveat',color,'center')
  })
}
