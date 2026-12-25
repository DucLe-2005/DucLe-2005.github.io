import {scoreControls} from './room/read-score.js'
import {pianoSurface} from './room/score.js'
import {createRoom} from './room/scene.js'
import {areas,width,height} from './room/artwork.js'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/karla/latin-500.css'
import './style.css'
import {sections} from './content/sections.js'
import {createElement,Feather,Mail,Keyboard,NotebookPen,PenLine,Library,Piano,Maximize,Minimize,ZoomIn,ZoomOut,Eye,EyeOff,Sun,Moon,X,ArrowLeft,ArrowRight} from 'lucide'
const icons={Feather,Mail,Keyboard,NotebookPen,PenLine,Library,Piano,Maximize,Minimize,ZoomIn,ZoomOut,Eye,EyeOff,Sun,Moon,X,ArrowLeft,ArrowRight}
const $=s=>document.querySelector(s)
const icon=name=>createElement(icons[name],{width:20,height:20,'stroke-width':1.55,'aria-hidden':true}).outerHTML
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
const stage=$('#stage'), view=$('#view'), room=$('#room'), dialog=$('dialog')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let travel=()=>{}

let active, timer, previousFocus, releaseBook, releaseLetter, machine, lastRoute
for(const [id,[label,image,[u,v]]] of Object.entries(sections)){
  if(id==='piano')continue
  const pin=document.createElement('a')
  pin.href='#'+id
  pin.className='pin'
  pin.setAttribute('aria-label',label)
  pin.innerHTML='<b></b><span>'+label+'</span>'
  pin.style.left=u*100+'%'
  pin.style.top=v*100+'%'
  pin.style.setProperty('--top',v*100+'%')
  $('#pins').append(pin)
  if(id!=='about') $('nav').insertAdjacentHTML('beforeend',`<a href="#${id}">${icon(image)}${label}</a>`)
}
const illustrated=!new URLSearchParams(location.search).has('studio')
try {
  if(illustrated){
    travel=createRoom(stage,reduced)
  }else{
    const {createStudio}=await import('./room/studio.js')
    travel=createStudio(stage,reduced)
  }
  if(travel.studio)room.classList.add('studio')
} catch(error){console.warn('Using illustrated view',error)}
function setLamp(on){
  room.classList.toggle('lamp-on',on)
  travel.lamp?.(on)
  surfaces.querySelector('[data-area=lamp]')?.setAttribute('aria-pressed',String(on))
}
const surfaces=document.createElement('div')
surfaces.id='surfaces'
if(!travel.studio){
  stage.insertBefore(surfaces,$('#pins'))
  for(const pin of $('#pins').children)if(!['#resume','#about','#library'].includes(pin.hash))pin.href='#visit/'+pin.hash.slice(1)
  for(const [key,[x,y,w,h]] of Object.entries(areas)){
    const el=document.createElement('button')
    const label=sections[key]?.[0] || (key==='lamp'?'Desk lamp':'Look outside')
    el.setAttribute('aria-label',label)
    el.dataset.area=key
    el.style.cssText='left:'+x/width*100+'%;top:'+y/height*100+'%;width:'+w/width*100+'%;height:'+h/height*100+'%'
    if(sections[key]&&key!=='piano')el.tabIndex=-1
    if(key==='lamp'){
      el.setAttribute('aria-pressed','false')
      el.onclick=()=>setLamp(!room.classList.contains('lamp-on'))
    }else el.onclick=()=>location.hash=['resume','about','library','piano'].includes(key)?key:'visit/'+key
    surfaces.append(el)
  }
  const back=document.createElement('button')
  back.id='return'
  back.innerHTML=icon('ArrowLeft')+' Back to room'
  room.append(back)
  back.onclick=close
  const actions=document.createElement('div')
  actions.id='visit'
  room.append(actions)
}
const pianoView=document.createElement('div')
pianoView.id='piano-view'
pianoView.inert=true
pianoView.innerHTML=`<canvas aria-hidden="true"></canvas>
  <button class="leave-piano">${icon('ArrowLeft')} Back to room</button>
  <button class="score" aria-label="Zoom in on sheet music"></button>`
room.append(pianoView)
const score=pianoView.querySelector('.score')
pianoView.querySelector('.leave-piano').onclick=close
const resetScore=scoreControls(pianoView,travel,reduced,icon)
const verbs={projects:'Open project book',journal:'Read journal',library:'Browse library',about:'Open letter'}
function centerView(){
  view.scrollTo({left:(stage.clientWidth-view.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
}
function visit(id){
  const actions=$('#visit')
  if(!active)previousFocus=document.activeElement
  active=id
  dialog.close()
  room.inert=false
  room.classList.remove('moving')
  room.classList.add('outside')
  centerView()
  travel(id)
  actions.replaceChildren()
  if(verbs[id])actions.insertAdjacentHTML('beforeend','<a href="#'+id+'">'+verbs[id]+icon('ArrowRight')+'</a>')
  document.title=(sections[id]?.[0]|| 'Window')+' · Duc Le'
  $('#return').focus({preventScroll:true})
}
function resize(){
  const w=view.clientWidth,h=view.clientHeight
  stage.style.width=Math.max(w,h*1.43)+'px'
  if(travel.studio){view.scrollLeft=(stage.clientWidth-w)/2;return}
  const ratio=Math.max(stage.clientWidth/width,h/height)
  for(const layer of [surfaces,$('#pins')]){
    layer.style.width=width*ratio+'px'
    layer.style.height=height*ratio+'px'
  }
  view.scrollLeft=(stage.clientWidth-w)/2
}
resize()
new ResizeObserver(resize).observe(view)
$('#about').onclick=()=>location.hash='about'
function toggle(el,name,label){
  el.innerHTML=icon(name)
  el.title=label
  el.setAttribute('aria-label',label)
}
if($('#light')){
$('#light').setAttribute('aria-label','Switch to evening')
$('#light').onclick=()=>{
  const dark=room.classList.toggle('night')
  if(!travel.studio)setLamp(dark)
  $('#light').setAttribute('aria-label',dark?'Switch to afternoon':'Switch to evening')
  $('#light').innerHTML=icon(dark?'Moon':'Sun')+'<span>'+(dark?'Evening':'Afternoon')+'</span>'
}
}
$('#hide').onclick=()=>{
  const hidden=$('#pins').hidden=!$('#pins').hidden
  toggle($('#hide'),hidden?'EyeOff':'Eye',hidden?'Show markers':'Hide markers')
}
if(!document.fullscreenEnabled) $('#expand').hidden=true
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>toggle($('#expand'),document.fullscreenElement?'Minimize':'Maximize',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen')
function close(){
  if(active==='piano' && resetScore(true))return
  history.replaceState(null,'',location.pathname+location.search)
  route()
}
dialog.oncancel=e=>{e.preventDefault();close()}
dialog.onclick=e=>{if(e.target===dialog || e.target.closest('.close'))close()}
window.addEventListener('keydown',e=>{if(e.key==='Escape' && active && !dialog.open)close()})
// Fetch during the camera move. A late response must never reopen a closed reader.
let routeVersion=0
async function loadReader(modulePromise,delay,show){
  const version=routeVersion
  try{
    const [reader]=await Promise.all([
      modulePromise,
      delay ? new Promise(resolve=>setTimeout(resolve,delay)) : null
    ])
    if(version===routeVersion)show(reader)
  }catch(error){
    console.error('Could not open reader',error)
    if(version===routeVersion)close()
  }
}

function route(){
  routeVersion++
  const origin=lastRoute
  if(/^#letters(\/|$)/.test(location.hash))history.replaceState(null,'',location.hash.replace('#letters','#blog'))
  if(location.hash==='#visit/library')history.replaceState(null,'','#library')
  if(location.hash==='#visit/piano')history.replaceState(null,'','#piano')
  if(location.hash==='#visit/about')history.replaceState(null,'','#about')
  if(location.hash==='#visit/letters')history.replaceState(null,'','#blog')
  lastRoute=location.hash
  if(lastRoute.split('/')[0]!=='#blog'){
    machine?.dispose()
    machine=undefined
  }
  resetScore(false)
  releaseLetter?.()
  releaseLetter=undefined
  releaseBook?.()
  releaseBook=undefined
  room.classList.remove('outside')
  clearTimeout(timer)
  const [id,slug]=location.hash.slice(1).split('/')
  pianoView.inert=id!=='piano'
  if(id==='piano'){
    if(!active)previousFocus=document.activeElement
    active=id
    dialog.close()
    room.inert=false
    room.classList.remove('moving')
    room.classList.add('outside')
    $('#visit')?.replaceChildren()
    if(!travel.pianoDetail)centerView()
    travel('piano')
    document.title='Piano · Duc Le'
    if(!travel.pianoDetail){
      const picture=pianoView.querySelector('canvas')
      const version=routeVersion
      pianoSurface().then(surface=>{
        if(version!==routeVersion)return
        picture.width=surface.width
        picture.height=surface.height
        picture.getContext('2d').drawImage(surface,0,0)
        pianoView.classList.add('ready')
      }).catch(()=>{}) // Keep the room camera view and diary link if the painting is unavailable.
    }
    pianoView.querySelector('.leave-piano').focus({preventScroll:true})
    if(slug==='practice'||slug==='diary'||slug==='score')score.click()
    return
  }
  pianoView.classList.remove('ready')
  if(id==='about'){
    if(!active)previousFocus=document.activeElement
    active=id
    dialog.close()
    room.inert=true
    room.classList.add('moving')
    centerView()
    travel(id)
    document.title='About me · Duc Le'
    const desk=new Image()
    desk.src='/letter-desk.png'
    const read=slug==='duc'
    loadReader(import('./letter/letter.js'),read||reduced.matches?0:1080,({openLetter})=>{
      releaseLetter=openLetter({dialog,entry:sections.about[3][0],icon,reduced,read})
    })
    return
  }
  if(id==='resume'){
    if(!active)previousFocus=document.activeElement
    active=id
    dialog.close()
    room.inert=true
    room.classList.add('moving')
    centerView()
    travel(id)
    document.title='Résumé · Duc Le'
    for(const src of ['/typewriter.png','/resume.webp'])new Image().src=src
    loadReader(import('./typewriter/resume.js'),reduced.matches?0:1050,({openResume})=>{
      releaseBook=openResume(dialog,icon)
    })
    return
  }
  if(id==='blog'){
    if(!active)previousFocus=document.activeElement
    const entering=active!=='blog'
    active='blog'
    room.inert=true
    room.classList.add('moving')
    if(entering){
      dialog.close()
      centerView()
      travel('resume')
      const art=new Image()
      art.src='/typewriter.png'
    }
    if(origin==='#projects/chapters')history.replaceState({chapter:true},'',location.href)
    document.title='Technical Blog'+' · Duc Le'
    loadReader(import('./typewriter/typewriter.js'),entering&&!reduced.matches?1050:0,({typewriter})=>{
      machine??=typewriter(dialog,icon,reduced)
      machine.present(slug,history.state?.chapter,origin)
    })
    return
  }
  if(!travel.studio && id==='visit' && (Object.hasOwn(sections,slug)||slug==='window')){
    visit(slug)
    return
  }
  if(!Object.hasOwn(sections,id)){
    dialog.close()
    room.inert=false
    room.classList.remove('moving')
    travel()
    if(active!=='piano'||!travel.pianoDetail)resize()
    active=null
    const restore=previousFocus?.closest('#surfaces')&&previousFocus.tabIndex<0?document.querySelector('.pin[aria-label="'+previousFocus.getAttribute('aria-label')+'"]'):previousFocus
    if(restore?.isConnected){
      const fallback=$('nav a[href="'+restore.hash+'"]')||$('#about')
      ;(restore.getClientRects().length?restore:fallback).focus({preventScroll:true})
    }
    document.title='Duc Le · The Writing Room'
    return
  }
  const [label,image,,entries]=sections[id]
  const entry=entries.find(item=>item[0]===slug) || (entries.length===1?entries[0]:null)
  const arriving=!room.inert
  const moving=id!==active
  if(!active)previousFocus=document.activeElement
  active=id
  if(moving||arriving){
    dialog.close()
    room.inert=true
    room.classList.add('moving')
    centerView()
    if(moving)travel(id)
  }
  if(id==='library' && slug!=='trees'){
    document.title='Anime · Duc Le'
    const shelf=new Image()
    shelf.src='/shelf.png'
    loadReader(import('./library/library.js'),moving&&!reduced.matches?1000:0,({openLibrary})=>{
      releaseBook=openLibrary({dialog,icon,close,reduced,slug})
    })
    return
  }
  document.title=(entry?.[1]||label)+' · Duc Le'
  if(id==='projects' && entry?.[0]==='writing-room'){
    loadReader(import('./notebook/notebook.js'),moving&&!reduced.matches?1050:0,({openNotebook})=>{
      releaseBook=openNotebook({dialog,entry,reduced,icon,close,slug,chapterList:slug==='chapters',origin})
    })
    return
  }
  timer=setTimeout(()=>{
    dialog.innerHTML=`<article class="${id}">
      <div class="toolbar">${entry&&(entries.length>1||id==='library')?`<a href="#${id}">${icon('ArrowLeft')} All ${label.toLowerCase()}</a>`:`<button class="close">${icon('ArrowLeft')} Room</button>`}
      <button class="close" aria-label="Back to room">${icon('X')}</button></div>
      <small>${icon(image)} ${entry?.[2]||'The writing room'}</small>
      <h1 id="title">${entry?.[1]||label}</h1>
      ${entry?entry[3]:entries.map(([key,title,meta],i)=>`<a class="entry" href="#${id}/${key}"><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span><div>${title}<small>${meta}</small></div>${icon('ArrowRight')}</a>`).join('')}
      </article>`
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    dialog.querySelector('.toolbar > :first-child').focus({preventScroll:true})
  },!reduced.matches && (moving||arriving)?(id==='projects'?(moving?1050:0):travel.studio?1940:moving?1650:0):0)
}
window.addEventListener('hashchange',route)
if(location.hash)route()
