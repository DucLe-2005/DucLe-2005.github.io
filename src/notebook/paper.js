// A single oversized sheet supplies different crops for successive leaves.
// Bake the relief once so the fibres follow the page through each turn.
let stock
function cottonStock(){
  const canvas=document.createElement('canvas')
  const w=canvas.width=1240,h=canvas.height=1500
  const ctx=canvas.getContext('2d')
  const pixels=ctx.createImageData(w,h)
  const height=new Float32Array(w*h)
  let seed=538
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

  // Uneven pulp density, fine tooth and faint grain along the sheet.
  for(const [sx,sy,weight] of [[93,82,10],[29,23,8],[11,8,7],[5,4,8],[2,2,10],[4,1,5]]){
    const stride=Math.ceil(w/sx)+1
    const field=Float32Array.from({length:stride*(Math.ceil(h/sy)+1)},()=>weight*(random()-.5))
    for(let y=0;y<h;y++){
      const row=Math.floor(y/sy)*stride,v=(y%sy)/sy
      for(let x=0;x<w;x++){
        const i=row+Math.floor(x/sx),u=(x%sx)/sx
        const a=field[i]*(1-u)+field[i+1]*u
        const b=field[i+stride]*(1-u)+field[i+stride+1]*u
        height[y*w+x]+=a*(1-v)+b*v
      }
    }
  }
  for(let i=0;i<height.length;i++){
    const z=height[i]
    const slope=i>w?z-height[i-w-1]:0
    const tone=z+slope*1.65+(random()-.5)*9
    const j=i*4
    pixels.data[j]=250+tone*.68
    pixels.data[j+1]=241+tone*.82
    pixels.data[j+2]=222+tone
    pixels.data[j+3]=255
  }
  ctx.putImageData(pixels,0,0)
  // Short, curled strands embedded in the pulp.
  for(let i=0;i<16500;i++){
    const x=random()*w,y=random()*h,angle=random()*Math.PI
    const len=2+random()**3*19,dx=Math.cos(angle)*len,dy=Math.sin(angle)*len
    ctx.strokeStyle=i%3?'#fffef080':'#73563426'
    ctx.lineWidth=.45+random()*.9
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.quadraticCurveTo(x+dx*.5-dy*.18,y+dy*.5+dx*.18,x+dx,y+dy)
    ctx.stroke()
  }
  return canvas
}

export function paper(c,index){
  stock??=cottonStock()
  c.drawImage(stock,index*137%280,index*197%300,960,1200,0,0,800,1000)
  // Thin amber wear where the outer edges meet the air.
  const edge=c.createLinearGradient(0,0,0,1000)
  for(const [at,alpha] of [[0,.14],[.008,.055],[.06,0],[.92,0],[.992,.06],[1,.16]]){
    edge.addColorStop(at,`rgba(143,88,31,${alpha})`)
  }
  c.fillStyle=edge;c.fillRect(0,0,800,1000)
}

// Reuse the same paper for DOM readers. One URL lives as long as the page.
let prepared=false
export function preparePaper(){
  if(prepared)return
  prepared=true
  stock??=cottonStock()
  stock.toBlob(blob=>{
    if(blob)document.documentElement.style.setProperty('--cotton',`url("${URL.createObjectURL(blob)}")`)
  },'image/jpeg',.96)
}
