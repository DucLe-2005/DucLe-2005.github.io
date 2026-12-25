import {sheet} from '../notebook/print'
import {commonplace} from '../content/commonplace'

const gold='#f4d394',green='#21493e',rust='#914432'
const serif=' "Cormorant Garamond"'
function blossom(c,x,y,r){
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  c.fillStyle='#efb1a3'
  c.strokeStyle=gold
  c.lineWidth=.035
  for(let i=0;i<5;i++){
    c.beginPath()
    c.moveTo(0,-.1)
    c.bezierCurveTo(-.25,-.22,-.55,-.86,-.12,-1)
    c.lineTo(0,-.82)
    c.lineTo(.12,-1)
    c.bezierCurveTo(.55,-.86,.25,-.22,0,-.1)
    c.fill();c.stroke()
    c.rotate(2*Math.PI/5)
  }
  c.fillStyle=gold
  c.beginPath();c.arc(0,0,.19,0,2*Math.PI);c.fill()
  c.restore()
}

function cloth(spine){
  const page=sheet(),{c,label,rule}=page
  const dye=c.createLinearGradient(0,0,800,0)
  for(const [t,color] of [[0,'#0d2825'],[.1,'#2b5346'],[.17,'#173c31'],[.55,'#326252'],[.88,'#24483b'],[1,'#112922']])dye.addColorStop(t,color)
  c.fillStyle=dye;c.fillRect(0,0,800,1000)
  for(let i=0;i<26000;i++){
    c.fillStyle=i%2?'#f2c78418':'#1e0f0a27'
    c.fillRect(Math.random()*800,Math.random()*1000,spine?13:2,2)
  }
  c.strokeStyle='#be9659';c.lineWidth=spine?7:2
  for(const k of [24,34])c.strokeRect(spine?k*3:k,k,800-(spine?6:2)*k,1000-2*k)
  if(spine){
    for(const y of [54,170,185,815,830,946]){
      rule(20,y,760,'#132319',9);rule(20,y-2,760,'#d2a358',5)
    }
    c.translate(400,500);c.rotate(Math.PI/2);c.scale(1,5.6)
    for(const x of [-390,390])blossom(c,x,0,37)
    for(const x of [-227,227])label('✧',x,14,'42px Georgia',gold,'center')
    label('Anime',0,31,'600 99px'+serif,gold,'center',6)
  }else{
    // A gilded moon with the same pressed blossoms as the two spine bands.
    c.fillStyle=gold
    c.beginPath()
    c.arc(400,273,123,-.32,Math.PI*1.45)
    c.bezierCurveTo(299,268,438,355,517,234)
    c.fill()
    for(const [x,y,size] of [[442,220,62],[505,161,32],[270,177,34],[551,297,24]]){
      label('✧',x,y,size+'px Georgia',gold,'center')
    }
    blossom(c,465,353,45)
    blossom(c,521,323,25)
    blossom(c,393,394,20)
    label('Anime',400,593,'600 183px'+serif,gold,'center',4)
    rule(180,693,166,'#ca9e5a',2)
    rule(454,693,166,'#ca9e5a',2)
    blossom(c,400,694,29)
    label('Duc Le',400,880,'500 58px Caveat',gold,'center')
  }
  return page.finish()
}
export const spine=()=>cloth(true)
export const board=()=>cloth(false)
function lines(c,label,text,y,font,height,color){
  c.font=font;c.letterSpacing='0px'
  let line=''
  for(const word of text.split(' ')){
    if(c.measureText(line+word).width>601&&line){
      label(line.trim(),100,y,font,color);line='';y+=height
    }
    line+=word+' '
  }
  label(line.trim(),100,y,font,color)
  return y+height
}
export function print(i,images){
  const entry=commonplace[Math.floor(i/2)]
  const {c,label,rule,finish}=sheet()
  const paper=c.createLinearGradient(0,0,800,0)
  for(const [t,color] of [[0,'#c5a575'],[.025,'#eddbb5'],[.11,'#fcf2d8'],[.9,'#f9edce'],[1,'#e9d3ac']])paper.addColorStop(i%2?t:1-t,color)
  c.fillStyle=paper;c.fillRect(0,0,800,1000)
  label(i%2?entry.section.toUpperCase():'ANIME',100,94,'500 23px Karla',green,'left',4)
  rule(100,122,600,'#b9945b')
  if(i%2){
    if(entry.sample)label('SAMPLE',700,94,'500 21px Karla',rust,'right',2)
    const paragraphs=entry.note.split('\n')
    const compact=paragraphs.length>1
    let y=lines(c,label,entry.title,compact?201:248,'600 65px'+serif,68,green)
    label(entry.credit,100,y-9,'500 27px Karla',rust)
    y+=compact?54:94
    for(const paragraph of paragraphs){
      y=lines(c,label,paragraph,y,compact?'30px Georgia':'32px Georgia',compact?41:49,'#3f2e23')
      if(compact)y+=14
    }
    rule(100,y+(compact?0:16),90,'#b9945b',3)
    lines(c,label,entry.margin,y+(compact?50:87),compact?'500 36px Caveat':'500 39px Caveat',compact?38:42,green)
  }else if(!entry.source){
    const img=images.get(entry.id)
    c.save();c.translate(400,465);c.rotate(-.05)
    const ratio=img?img.naturalWidth/img.naturalHeight:1
    const w=Math.min(586,466*ratio),h=w/ratio
    c.shadowColor='#341e116b';c.shadowBlur=22;c.shadowOffsetY=10
    c.fillStyle='#fffdf1';c.fillRect(-w/2-21,-h/2-21,w+42,h+102)
    c.shadowColor='transparent'
    if(img)c.drawImage(img,-w/2,-h/2,w,h)
    else label('Image unavailable',0,0,'500 31px Karla',rust,'center')
    label(entry.caption,0,h/2+52,'500 35px Caveat',green,'center')
    c.fillStyle='#d7b7789c';c.fillRect(-93,-h/2-44,186,55)
    c.restore()
    label('✧',400,850,'46px Georgia','#a0783b','center')
  }
  label(String(i+1).padStart(2,'0'),400,945,'500 25px Karla',rust,'center',2)
  return finish()
}
