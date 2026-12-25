// Coordinates are pixels in piano.png. Keep the same framing in the
// perspective camera and the canvas fallback.
export function scoreControls(view,travel,reduced,icon){
  const hit=view.querySelector('.score'),back=view.querySelector('.leave-piano')
  const bar=document.createElement('div')
  bar.className='score-controls'
  bar.innerHTML=`<button aria-label="Previous page">${icon('ArrowLeft')}</button>
    <span aria-live="polite"></span><button aria-label="Next page">${icon('ArrowRight')}</button>
    <button aria-label="Zoom out">${icon('ZoomOut')}</button>
    <button aria-label="Zoom in">${icon('ZoomIn')}</button>`
  view.append(bar)
  const [prev,next,minus,plus]=bar.querySelectorAll('button')
  const canvas=view.querySelector('canvas')
  let reading=false,page=0,level=0,frame,drag
  let current={zoom:1,x:793,y:496}
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  function layout(){
    const w=view.clientWidth,h=view.clientHeight
    const single=w/h<1.18
    const base=Math.max(w/1586,h/992)
    const fit=Math.min(w/(single?370:732),Math.max(180,h-114)/374)
    const scale=Math.max(base*1.07,fit)*1.5**level
    return {w,h,base,single,scale}
  }
  function paint(pos){
    current=pos
    if(travel.focusScore)travel.focusScore(pos)
    else{
      const scale=layout().base*pos.zoom
      canvas.style.transform='translate('+(793-pos.x)*scale+'px,'+(496-pos.y)*scale+'px) scale('+pos.zoom+')'
    }
  }
  function move(target,ms){
    cancelAnimationFrame(frame)
    if(reduced.matches||!ms)return paint(target)
    const start=current,time=performance.now()
    function step(now){
      const t=clamp((now-time)/ms,0,1),f=t*t*(3-2*t)
      const zoom=start.zoom*(target.zoom/start.zoom)**f
      paint({zoom,x:start.x+(target.x-start.x)*f,y:start.y+(target.y-start.y)*f})
      if(t<1)frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
  }
  function focus(ms=320){
    const {w,base,scale,single}=layout()
    const one=single||level>0
    prev.hidden=next.hidden=!one
    prev.disabled=page===0
    next.disabled=page===1
    bar.querySelector('span').textContent=one?(page+1)+' / 2':''
    minus.disabled=level===0
    plus.disabled=level===3
    view.classList.toggle('magnified',level>0)
    const offset=one?Math.min(163,Math.max(0,370-w/(2*scale))):0
    move({zoom:scale/base,x:799+(page?offset:-offset),y:469},ms)
  }
  function open(e){
    reading=true
    page=e?.clientX>view.clientWidth/2?1:0
    level=0
    view.classList.add('reading')
    back.innerHTML=icon('ArrowLeft')+' Piano'
    back.focus({preventScroll:true})
    focus(820)
  }
  function reset(animate){
    if(!reading)return false
    reading=false
    view.style.cursor=''
    drag=null
    view.classList.remove('reading','magnified')
    back.innerHTML=icon('ArrowLeft')+' Back to room'
    move({zoom:1,x:793,y:496},animate?680:0)
    if(animate)hit.focus({preventScroll:true})
    return true
  }
  hit.onclick=open
  prev.onclick=()=>{page=0;focus()}
  next.onclick=()=>{page=1;focus()}
  minus.onclick=()=>{level--;focus()}
  plus.onclick=()=>{level++;focus()}
  function pan(x,y){
    const {w,h,scale,base}=layout()
    const dx=Math.max(0,365-w/(2*scale)),dy=Math.max(0,190-(h-120)/(2*scale))
    move({zoom:scale/base,x:clamp(x,799-dx,799+dx),y:clamp(y,469-dy,469+dy)},0)
  }
  function onBook(e){
    const {w,h,base}=layout()
    const scale=base*current.zoom
    const x=current.x+(e.clientX-w/2)/scale
    const y=current.y+(e.clientY-h/2)/scale
    const flare=(y-295)/350
    return y>=292&&y<=650&&x>=495-49*flare&&x<=1104+46*flare
  }
  let tapped=false
  view.onpointerdown=e=>{
    tapped=false
    if(!reading||e.target!==view||!e.isPrimary||e.button!==0)return
    view.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:current,onBook:onBook(e),moved:false}
  }
  view.onpointermove=e=>{
    if(!reading)return
    if(!drag){
      view.style.cursor=!level&&e.target===view&&onBook(e)?'zoom-out':''
      return
    }
    if(e.pointerId!==drag.id)return
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY
    if(Math.hypot(dx,dy)>6)drag.moved=true
    if(!level||!drag.moved)return
    const {scale}=layout()
    pan(drag.from.x+dx/scale,drag.from.y+dy/scale)
  }
  view.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    tapped=drag.onBook&&!drag.moved&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<=6
    drag=null
  }
  // Wait for the click so a touch cannot also activate the restored zoom-in button.
  view.onclick=e=>{
    if(reading&&tapped&&e.target===view&&onBook(e))reset(true)
    tapped=false
  }
  view.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
  window.addEventListener('keydown',e=>{
    if(!reading||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='+'||e.key==='=')plus.click()
    if(e.key==='-')minus.click()
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    if(level){
      const amount=80/layout().scale
      pan(current.x+amount*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
          current.y+amount*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
    }else if(!prev.hidden){
      if(e.key==='ArrowRight')next.click()
      if(e.key==='ArrowLeft')prev.click()
    }
  })
  new ResizeObserver(()=>{if(reading)focus(0)}).observe(view)
  return reset
}
