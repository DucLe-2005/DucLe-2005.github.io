import {paper} from './paper.js'

// Coordinates match the 800 × 1000 logical sheet, including single-page mode.
const brass='#a47b40', ink='#23384b'
export function stationery({c,rule,label},index,heading,volume){
  const right=index%2
  paper(c,index)
  const gutter=c.createLinearGradient(right?0:800,0,right?800:0,0)
  for(const [p,col] of [[0,'#361a0980'],[.02,'#5c361644'],[.08,'#7149160e'],[.16,'#ffffff08'],[.93,'#42260500'],[1,'#74471b30']])gutter.addColorStop(p,col)
  c.fillStyle=gutter;c.fillRect(0,0,800,1000)

  // A pressed sprig in each outer corner, mirrored across the binding.
  for(const bottom of [false,true]){
    c.save()
    c.translate(right?762:38,bottom?964:36)
    c.scale(right?-1:1,bottom?-1:1)
    c.strokeStyle=brass;c.lineWidth=2
    c.beginPath();c.moveTo(0,122);c.lineTo(0,23);c.quadraticCurveTo(22,23,23,0);c.lineTo(128,0);c.stroke()
    c.rotate(-Math.PI/4)
    c.translate(0,18)
    c.beginPath();c.moveTo(0,0);c.lineTo(0,65);c.stroke()
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      for(const y of [14,32]){
        c.fillStyle=y===14?'#64816b':'#466356'
        c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(18,y+2,21,y+23);c.quadraticCurveTo(5,y+19,0,y);c.fill()
      }
      c.restore()
    }
    c.fillStyle='#155750';c.beginPath();c.ellipse(0,67,6,11,0,0,Math.PI*2);c.fill();c.stroke()
    c.restore()
  }
  label(heading,400,82,'600 25px "Cormorant Garamond"',ink,'center',3)
  for(const x of [105,420])rule(x,107,275,'#aa814b99')
  label('✧',400,117,'29px Georgia',brass,'center')
  label(volume,right?666:134,951,'500 32px Caveat','#804531',right?'right':'left')
  label(String(index+1).padStart(2,'0'),400,952,'600 28px "Cormorant Garamond"',ink,'center',2)
  for(const x of [301,435])rule(x,943,64,brass)
}

// Fit whole paragraphs before painting so a long entry never runs into the folio.
export function handwriting({c,label,rule},blocks,top,bottom){
  const x=84,width=632
  let rows
  for(let size=40;size>=26;size--){
    rows=[]
    let y=top
    c.font='500 '+size+'px Caveat';c.letterSpacing='0px'
    for(const [text,color=ink] of blocks){
      const first=rows.length
      let line=''
      for(const word of text.split(' ')){
        const next=line?line+' '+word:word
        if(line&&c.measureText(next).width>width){
          rows.push({line,y,color});y+=size*1.28;line=word
        }else line=next
      }
      // Keep short closing words with their phrase.
      if(rows.length>first&&line.length<9){
        const previous=rows.at(-1)
        const words=previous.line.split(' ')
        if(words.length>3){
          const ending=words.slice(-2).join(' ')+' '+line
          if(c.measureText(ending).width<=width){
            previous.line=words.slice(0,-2).join(' ')
            line=ending
          }
        }
      }
      rows.push({line,y,color});y+=size*1.28+18
    }
    if(rows.at(-1).y<=bottom)break
  }
  for(const {line,y,color} of rows){
    rule(x,y+11,width,'#86603728',1.4)
    label(line,x,y,c.font,color)
  }
}
