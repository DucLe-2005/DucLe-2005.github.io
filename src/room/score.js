// Coordinates in the 1586 × 992 painting. The outer edges flare out toward
// the reader, while the inner edges curl down beside the ribbon.
function pageUV(x,y,right){
  const t=(y-296)/346
  const outer=right?1080+42*t:513-44*t
  const inner=right?810+2*t:788-2*t
  const across=(x-inner)/(outer-inner)
  const curve=9*Math.exp(-across*12)+5*across*across
  const v=(y-305-curve)/(325-3*across)
  return [right?across:1-across,v]
}

function pixels(image){
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  return ctx
}

// Build a shared material for the room mesh and the non-WebGL view.
// Only the ink absorbs light. White in the scan leaves the painted paper intact.
export function printScore(piano,score,inkOnPaper=true){
  const ctx=pixels(piano)
  const sheet=pixels(score).getImageData(0,0,score.width,score.height).data
  const left=452,top=287,w=690,h=368
  const paper=ctx.getImageData(left,top,w,h)
  const base=paper.data.slice()
  for(let y=top+8;y<top+h-8;y++){
    for(let x=left;x<left+w;x++){
      const right=x>800
      const [u,v]=pageUV(x,y,right)
      if(u<0||v<0||u>=1||v>=1)continue
      const i=4*((y-top)*w+x-left)
      // Lift thin, preprinted rules using nearby paper along the same
      // column. Limit the correction to the six original staff bands.
      const band=y-(342+4*(u-.5)**2+6*Math.exp(-10*(right?u:1-u)))
      let lift=0
      if(band>-6&&band<245&&Math.abs((band-10)-43*Math.round((band-10)/43))<16){
        const reference=Math.min(
          Math.max(base[i-4*w+1],base[i-8*w+1]),
          Math.max(base[i+4*w+1],base[i+8*w+1]))
        lift=Math.max(0,reference-base[i+1]-3)
      }
      // Integrate the footprint of each paper pixel so fine beams, text
      // and single-pixel staff lines survive minification.
      if(!inkOnPaper){
        for(let c=0;c<3;c++)paper.data[i+c]=base[i+c]+lift
        continue
      }
      let ink=0
      for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){
        const px=Math.floor((right?686:0)+u*680+(sx-1.5)*.57)
        const py=Math.floor(v*score.height+(sy-1.5)*.71)
        if(px>=0&&px<score.width&&py>=0&&py<score.height)
          ink+=1-sheet[4*(py*score.width+px)]/255
      }
      const density=Math.pow(ink/16,.72)
      for(let c=0;c<3;c++){
        const light=base[i+c]+lift
        paper.data[i+c]=light*(1-density*(.84+.026*c))
      }
    }
  }
  ctx.putImageData(paper,left,top)
  return ctx.canvas
}

export async function pianoSurface(onScore){
  const piano=new Image(),score=new Image()
  piano.src='/piano.png'
  score.src='/violet-snow.png'
  const loaded=score.decode().then(()=>true,()=>false)
  await piano.decode()
  if(!await loaded)return piano
  onScore?.(score)
  return printScore(piano,score,!onScore)
}
