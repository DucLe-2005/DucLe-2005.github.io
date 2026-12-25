import {stationery,handwriting} from '../notebook/stationery.js'
import {sheet} from '../notebook/print'
import {commonplace} from '../content/commonplace'

export {board,spine,leather} from './cover'

const green='#21493e',rust='#914432'
export function print(i,images){
  const entry=commonplace[Math.floor(i/2)]
  const page=sheet()
  const {c,label,finish}=page
  stationery(page,i,i%2?'PERSONAL NOTES':entry.section.toUpperCase(),entry.sample?'Sample':i%2?'Duc Le':'Vol. I')
  if(i%2){
    c.font='500 76px Caveat';c.letterSpacing='0px'
    const size=Math.min(76,76*628/c.measureText(entry.title).width)
    label(entry.title,80,212,`500 ${size}px Caveat`,green)
    label(entry.credit,85,266,'500 39px Caveat',rust)
    const blocks=entry.note.split('\n').map(t=>[t])
    blocks.push([entry.margin,green])
    handwriting(page,blocks,342,890)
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
  return finish()
}
