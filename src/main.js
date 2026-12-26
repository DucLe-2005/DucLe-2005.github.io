import {roomClock} from './room/time.js'
import {preparePaper} from './notebook/paper.js'
import {scoreControls} from './room/read-score.js'
import {pianoSurface} from './room/score.js'
import {createRoom} from './room/scene.js'
import {areas,width,height} from './room/artwork.js'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/karla/latin-500.css'
import './style.css'
import './view-bar.css'
import {sections} from './content/sections.js'
import {createElement,Feather,Mail,Keyboard,NotebookPen,PenLine,Library,Piano,Maximize,Minimize,ZoomIn,ZoomOut,Eye,EyeOff,X,ArrowLeft,ArrowRight,VolumeX,Volume1} from 'lucide'
const icons={Feather,Mail,Keyboard,NotebookPen,PenLine,Library,Piano,Maximize,Minimize,ZoomIn,ZoomOut,Eye,EyeOff,X,ArrowLeft,ArrowRight,VolumeX,Volume1}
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
} catch(error){
  stage.classList.add('still')
  console.warn('Using illustrated view',error)
}
let timeControls
const surfaces=document.createElement('div')
surfaces.id='surfaces'
if(!travel.studio){
  stage.insertBefore(surfaces,$('#pins'))
  for(const [key,[x,y,w,h]] of Object.entries(areas)){
    const el=document.createElement('button')
    const label=sections[key]?.[0] || (key==='lamp'?'Desk lamp':'Look outside')
    el.setAttribute('aria-label',label)
    el.dataset.area=key
    el.style.cssText='left:'+x/width*100+'%;top:'+y/height*100+'%;width:'+w/width*100+'%;height:'+h/height*100+'%'
    if(sections[key]&&key!=='piano')el.tabIndex=-1
    if(key!=='lamp')el.onclick=()=>location.hash=key==='window'?'visit/window':key
    surfaces.append(el)
  }
  timeControls=roomClock(room,travel)
  const back=document.createElement('button')
  back.id='return'
  back.innerHTML=icon('ArrowLeft')+' Room'
  room.append(back)
  back.onclick=close
  view.addEventListener('click',()=>{
    if(active==='window'||active==='piano')close()
  })
}
const pianoView=document.createElement('div')
pianoView.id='piano-view'
pianoView.inert=true
pianoView.innerHTML=`<canvas aria-hidden="true"></canvas>
  <button class="score" aria-label="Zoom in on sheet music"></button>`
room.append(pianoView)
const score=pianoView.querySelector('.score')
const resetScore=scoreControls(pianoView,travel,reduced,icon)
function centerView(){
  view.scrollTo({left:(stage.clientWidth-view.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
}
function visit(id){
  if(!active)previousFocus=document.activeElement
  active=id
  dialog.close()
  room.inert=false
  room.classList.remove('moving')
  room.classList.add('outside')
  centerView()
  travel(id)
  document.title=(sections[id]?.[0]|| 'Window')+' · Duc Le'
  const back=$('#return')
  timeControls.hidden=false
  back.focus({preventScroll:true})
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
const music=$('#music'),soundtrack=$('#soundtrack')
const musicKey='duc:writing-room:music'
const positionKey=musicKey+':position'
let musicEnabled=true
try{musicEnabled=localStorage.getItem(musicKey)!=='off'}catch{}
// Keep the playhead local to this tab. A new visit starts a fresh track.
let resumeAt=0
try{resumeAt=Number(sessionStorage.getItem(positionKey))}catch{}
function savePosition(){
  if(!soundtrack.readyState)return
  try{sessionStorage.setItem(positionKey,String(soundtrack.currentTime))}catch{}
}
window.addEventListener('pagehide',savePosition)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)savePosition()
})
function syncMusic(){
  const playing=!soundtrack.paused
  music.setAttribute('aria-pressed',String(playing))
  music.title=playing?'Pause background music':'Play background music'
  music.innerHTML=icon(playing?'Volume1':'VolumeX')
}
async function playMusic(){
  if(Number.isFinite(resumeAt)&&resumeAt>0){
    // Before metadata loads, currentTime sets the initial playback position.
    soundtrack.currentTime=resumeAt
    resumeAt=0
  }
  try{await soundtrack.play()}
  catch(error){
    if(!musicEnabled||error.name==='AbortError')return
    syncMusic()
    if(error.name==='NotAllowedError'){
      music.title='Click to resume background music'
      document.addEventListener('click',startOnGesture,true)
      document.addEventListener('keydown',startOnGesture,true)
      return
    }
    music.title='Music unavailable. Click to retry.'
  }
}
// A click on the speaker is a preference change, not an autoplay retry.
function startOnGesture(event){
  if(music.contains(event.target)||event.isComposing||event.repeat)return
  stopWaiting()
  if(musicEnabled)playMusic()
}
function stopWaiting(){
  document.removeEventListener('click',startOnGesture,true)
  document.removeEventListener('keydown',startOnGesture,true)
}
soundtrack.onplaying=soundtrack.onpause=syncMusic
music.onclick=()=>{
  stopWaiting()
  // Autoplay can be blocked even when the saved preference is on.
  musicEnabled=soundtrack.paused
  try{localStorage.setItem(musicKey,musicEnabled?'on':'off')}catch{}
  if(musicEnabled)playMusic()
  else soundtrack.pause()
  syncMusic()
}
syncMusic()
if(musicEnabled)playMusic()
function toggle(el,name,label){
  el.innerHTML=icon(name)
  el.title=label
  el.setAttribute('aria-label',label)
}
$('#hide').onclick=()=>{
  const hidden=room.classList.toggle('scenery-only')
  toggle($('#hide'),hidden?'EyeOff':'Eye',hidden?'Show room controls':'Hide room controls')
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
  // Old close-up links now lead straight to the corresponding reader.
  const legacy=location.hash.match(/^#visit\/([^/]+)(.*)$/)
  if(legacy && (Object.hasOwn(sections,legacy[1])||['letters','blog'].includes(legacy[1]))){
    history.replaceState(null,'','#'+(legacy[1]==='letters'?'blog':legacy[1])+legacy[2])
  }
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
  if(timeControls)timeControls.hidden=true
  room.classList.remove('outside')
  clearTimeout(timer)
  const [id,slug]=location.hash.slice(1).split('/')
  if(['projects','library','journal','resume','blog'].includes(id))preparePaper()
  pianoView.inert=id!=='piano'
  if(id==='piano'){
    if(!active)previousFocus=document.activeElement
    active=id
    dialog.close()
    room.inert=false
    room.classList.remove('moving')
    room.classList.add('outside')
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
    score.focus({preventScroll:true})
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
      travel(travel.studio?'resume':'blog')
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
  if(!travel.studio && id==='visit' && slug==='window'){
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
    document.title='Duc Le'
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
  if(id==='journal'){
    document.title=label+' · Duc Le'
    loadReader(import('./journal/journal.js'),moving&&!reduced.matches?1050:0,({openJournal})=>{
      releaseBook=openJournal({dialog,entries,slug,icon})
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
