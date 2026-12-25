import {binding} from '../notebook/binding'
import {commonplace as entries} from '../content/commonplace'
import * as print from './print'
import '../notebook/notebook.css'
import './library.css'

const key='duc:commonplace'
const clamp=x=>Math.min(1,Math.max(0,x))
export function openLibrary({dialog,icon,close,reduced,slug}){
  const abort=new AbortController()
  const find=s=>dialog.querySelector(s)
  const images=new Map()
  let model,raf,last=0,progress=0,hover=0,over=false,reading=false,turn,waiting=false
  let shown=0,side=0,pan=-1
  try{shown=Math.max(0,entries.findIndex(e=>e.id===localStorage.getItem(key)))}catch{}
  const direct=entries.findIndex(e=>e.id===slug)
  if(direct>=0)shown=direct
  let wanted=shown
  dialog.className='notebook library-room'
  dialog.innerHTML=`
    <h1 class="visually-hidden" id="title">Anime</h1>
    <div class="binding"><canvas aria-hidden="true"></canvas></div>
    <figure hidden class="still"></figure>
    <button class="slot" aria-label="Pull Anime from the shelf"></button>
    <div class="book-bar"><button data-close></button>
      <a class="contents-link" href="#library/trees">Database notes</a>
      <button data-text>Text view</button>
    </div>
    <button class="take">Open Anime ${icon('ArrowRight')}</button>
    <div class="book-controls">
      <button data-prev aria-label="Previous page">${icon('ArrowLeft')}</button>
      <span aria-live="polite"></span>
      <button data-next aria-label="Next page">${icon('ArrowRight')}</button>
    </div>
    <section class="transcript" tabindex="0" hidden>${entries.map(e=>`<h2>${e.title}</h2><small>${e.section} · ${e.credit}${e.sample?' · Sample':''}</small>${e.source?`<p><a href="${e.source}" target="_blank" rel="noopener"><img loading="lazy" src="${e.image}" alt="${e.alt||e.caption}">${e.attribution||'Official still'} · ${e.episode}</a><br><small>${e.rights}</small></p>`:''}<p>${e.note.split('\n').join('</p><p>')}</p><p><em>${e.margin}</em></p>`).join('')}</section>`
  const slot=find('.slot'),take=find('.take'),bar=find('[data-close]'),canvas=find('canvas')
  const prev=find('[data-prev]'),next=find('[data-next]'),text=find('.transcript'),toggle=find('[data-text]')
  const single=()=>canvas.clientWidth<700&&canvas.clientHeight>canvas.clientWidth*.85
  function update(){
    prev.disabled=wanted===0&&(!single()||!side)
    next.disabled=wanted===entries.length-1&&(!single()||side===1)
    find('[aria-live]').textContent=single()?'Page '+(shown*2+side+1)+' / '+entries.length*2:(shown+1)+' / '+entries.length
  }
  function state(open){
    reading=open
    if(!open)find('.still').hidden=true
    over=false
    dialog.classList.toggle('in-hand',open)
    bar.innerHTML=icon('ArrowLeft')+(open?'Shelf':'Room')
    find('.contents-link').hidden=open
    slot.hidden=take.hidden=open
    find('.book-controls').hidden=!open
    update()
  }
  async function load(i){
    const e=entries[i]
    if(images.has(e.id)||e.source)return
    const img=new Image()
    img.src=e.image
    try{await img.decode();if(!abort.signal.aborted)images.set(e.id,img)}catch{}
  }
  // Episode stills are static HTML prints, separate from the turning leaf.
  const still=find('.still')
  function render(){
    const pose=model.fromShelf(progress,single()?pan:0,hover,single())
    dialog.style.setProperty('--lift',clamp(progress*2))
    const e=entries[shown]
    still.hidden=!e.source||!reading||progress!==1||!!turn||wanted!==shown||(single()&&(side!==0||pan!==-1))
    if(still.hidden)return
    Object.assign(still.style,{width:pose.width+'px',left:pose.left+'px',top:pose.top+'px'})
    if(still.dataset.id===e.id)return
    still.dataset.id=e.id
    still.innerHTML=`<a class="snapshot" href="${e.image}" target="_blank" rel="noopener" aria-label="View full-size still from ${e.title}">
      <img src="${e.image}" alt="${e.alt||e.caption}"><span>${e.caption}</span></a>
      <figcaption><a href="${e.source}" target="_blank" rel="noopener">${e.attribution||'Official still'} · ${e.episode} ↗</a><small lang="ja">${e.rights}</small></figcaption>`

  }
  function wake(){if(model&&!raf&&!abort.signal.aborted)raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0
    const dt=reduced.matches?5000:Math.min(65,now-(last||now))
    last=now
    const distance=(side?1:-1)-pan
    pan+=Math.sign(distance)*Math.min(Math.abs(distance),dt/155)
    hover=clamp(hover+(over&&!reduced.matches?1:-1)*dt/230)
    progress=clamp(progress+dt/(reading?1650:-1200))
    if(progress===1&&reading){
      if(!turn&&wanted!==shown&&!waiting){
        const dir=Math.sign(wanted-shown),target=shown+dir
        waiting=true
        load(target).then(()=>{
          waiting=false
          if(reading&&target===shown+Math.sign(wanted-shown))turn={base:Math.min(shown,target),dir,t:0}
          wake()
        })
      }
      if(turn){
        turn.t=clamp(turn.t+dt/650)
        const t=turn.dir>0?turn.t:1-turn.t
        turn.fraction=t*t*(3-2*t)
        if(turn.t===1){
          shown+=turn.dir;turn=null
          try{localStorage.setItem(key,entries[shown].id)}catch{}
          update()
        }
        model.show(shown,turn)
      }
    }
    render()
    if(pan!==(side?1:-1)||progress!==Number(reading)||hover!==Number(over&&!reduced.matches)||turn||(!waiting&&reading&&wanted!==shown))wake()
    else last=0
  }
  function step(dir){
    if(!reading||!text.hidden)return
    if(single()){
      const i=Math.max(0,Math.min(entries.length*2-1,wanted*2+side+dir))
      wanted=Math.floor(i/2);side=i%2
    }else wanted=Math.max(0,Math.min(entries.length-1,wanted+dir))
    update();wake()
  }
  function pick(){
    state(true);bar.focus({preventScroll:true});wake()
  }
  function transcript(){
    text.hidden=!text.hidden
    dialog.classList.toggle('reading',!text.hidden)
    toggle.textContent=text.hidden?'Text view':'Back'
    if(!text.hidden){
      text.focus()
      text.scrollTop=reading?text.querySelectorAll('h2')[shown].offsetTop-26:0
    }
    else toggle.focus()
  }
  function back(){
    if(!text.hidden&&!toggle.hidden)return transcript()
    if(!reading||toggle.hidden)return close()
    turn=null;wanted=shown
    model?.show(shown,null)
    state(false);take.focus({preventScroll:true});wake()
    if(slug)history.replaceState(null,'','#library')
  }
  slot.onpointerenter=()=>{over=true;wake()}
  slot.onpointerleave=()=>{over=false;wake()}
  slot.onclick=take.onclick=pick
  bar.onclick=back
  toggle.onclick=transcript
  prev.onclick=()=>step(-1);next.onclick=()=>step(1)
  let start
  canvas.onpointerdown=e=>{start=e.clientX}
  canvas.onpointerup=e=>{
    const dx=e.clientX-start
    step(Math.abs(dx)>30?-Math.sign(dx):e.clientX<innerWidth/2?-1:1)
  }
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();back()}
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  },{signal:abort.signal})
  state(direct>=0||slug==='commonplace')
  dialog.showModal()
  bar.focus()
  const observer=new ResizeObserver(()=>{if(model){model.resize();update();render()}})
  observer.observe(canvas)
  Promise.all([load(shown),...['500 39px Caveat','600 78px "Cormorant Garamond"','500 23px Karla'].map(f=>document.fonts.load(f))]).then(()=>{
    if(abort.signal.aborted)return
    model=binding(canvas,images,{...print,count:entries.length})
    model.resize();model.show(shown,null);update();wake()
  }).catch(error=>{
    if(abort.signal.aborted)return
    console.warn('Using the Anime transcript',error)
    if(text.hidden)transcript()
    toggle.hidden=true
    bar.textContent='Room'
  })
  return ()=>{
    abort.abort();observer.disconnect();cancelAnimationFrame(raf)
    model?.dispose();dialog.close();dialog.className='';dialog.style.removeProperty('--lift');dialog.replaceChildren()
  }
}
