import {binding} from './binding.js'
import {board,print,illustrations} from './print.js'
import {spreads} from '../content/spreads.js'
import './notebook.css'

const bookmark='duc:writing-room:spread'
const ease=t=>t*t*(3-2*t)
const clamp=x=>Math.max(0,Math.min(1,x))

export function openNotebook({dialog,entry,reduced,icon,close,slug,chapterList,origin}){
  const abort=new AbortController(),opts={signal:abort.signal}
  dialog.className='notebook'
  dialog.innerHTML=`
    <h1 id="title" class="visually-hidden">${entry[2]}</h1>
    <div class="book-bar"><button data-close>${icon('ArrowLeft')} Room</button>
      <a class="contents-link" href="${chapterList?'#projects':'#projects/chapters'}">${chapterList?'Book':'Chapters'}</a>
      <button data-read>${icon('Library')} Text view</button></div>
    ${chapterList?`<section class="chapter-list"><small>${entry[2]}</small><h2>${entry[1]}</h2>
      ${spreads.map((post,i)=>`<a href="#projects/${post.id}"><span>0${i+1}</span>${post.title}</a>`).join('')}
      <a href="#blog">Technical blog ${icon('ArrowRight')}</a></section>`:''}
    <div class="binding"><canvas aria-hidden="true"></canvas></div>
    <div class="book-controls">
      <button data-gallery hidden aria-label="View screenshots">${icon('ZoomIn')}<span>Screens</span></button>
      <a data-source target="_blank" rel="noopener">GitHub</a>
      <button data-prev aria-label="Previous page">${icon('ArrowLeft')}</button>
      <span aria-live="polite">Opening notebook…</span>
      <button data-next aria-label="Next page">${icon('ArrowRight')}</button>
    </div>
    <dialog class="screens" aria-label="Project screenshots">
      <div><button data-back>${icon('ArrowLeft')} Book</button>
        <button data-left aria-label="Previous screenshot">${icon('ArrowLeft')}</button>
        <strong aria-live="polite"></strong>
        <button data-right aria-label="Next screenshot">${icon('ArrowRight')}</button>
      </div>
      <a target="_blank" rel="noopener"><img></a>
    </dialog>
    <section class="transcript" hidden>${spreads.map(spread=>`<h2>${spread.title}</h2><p><em>${spread.figure}. ${spread.note}</em></p>${spread.screens?.map(([src,name,alt])=>`<a href="${src}" target="_blank" rel="noopener" title="${alt}">${name}</a>`).join(' · ')||''} ${spread.repo?`<a href="https://github.com/${spread.repo}" target="_blank" rel="noopener">View on GitHub</a>`:''}${spread.body.map(p=>`<p>${p}</p>`).join('')}`).join('')}<a href="?studio">Visit the 3D study</a></section>`
  const find=s=>dialog.querySelector(s)
  if(chapterList){
    dialog.classList.add('chapters')
    find('[data-read]').hidden=true
    find('[data-close]').onclick=close
    dialog.showModal()
    const links=[...dialog.querySelectorAll('.chapter-list a')]
    ;(links.find(a=>a.hash===origin)||links[0]).focus()
    return ()=>{dialog.close();dialog.className='';dialog.replaceChildren()}
  }
  const canvas=find('canvas'),prev=find('[data-prev]'),next=find('[data-next]'),read=find('[data-read]')
  const status=find('[aria-live]'),text=find('.transcript')
  let shown=0,requested=0,side=0,model,raf,opening=true,closing=false,open=0,turn=null,last=0
  try{shown=requested=Math.max(0,spreads.findIndex(p=>p.id===localStorage.getItem(bookmark)))}catch{}
  const target=spreads.findIndex(p=>p.id===(slug==='writing-room'?'view':slug))
  if(target>=0)shown=requested=target
  const source=find('[data-source]')
  const gallery=find('[data-gallery]'),viewer=find('.screens')
  gallery.onclick=()=>{
    const {screens,title}=spreads[shown]
    let index=0
    function showScreen(delta){
      index=(index+delta+screens.length)%screens.length
      const [src,name,alt]=screens[index]
      viewer.querySelector('strong').textContent=name+' · '+(index+1)+' / '+screens.length
      viewer.querySelector('a').href=src
      Object.assign(viewer.querySelector('img'),{src,alt:title+' — '+alt})
    }
    find('[data-back]').onclick=()=>viewer.close()
    find('[data-left]').onclick=()=>showScreen(-1)
    find('[data-right]').onclick=()=>showScreen(1)
    viewer.onkeydown=e=>{
      e.stopPropagation()
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        showScreen(e.key==='ArrowRight'?1:-1)
      }
    }
    showScreen(0)
    viewer.showModal()
  }
  const narrow=()=>canvas.clientWidth<700 && canvas.clientHeight>canvas.clientWidth*.79
  function update(){
    const single=narrow()
    prev.disabled=requested===0&&(!single||side===0)
    next.disabled=requested===spreads.length-1&&(!single||side===1)
    const {repo}=spreads[shown]
    gallery.hidden=!spreads[shown].screens
    source.hidden=!repo
    if(repo)source.href='https://github.com/'+repo
    const total=spreads.length*2
    status.textContent=single?'Page '+(shown*2+side+1)+' of '+total:'Pages '+(shown*2+1)+' – '+(shown*2+2)+'  /  '+total
  }
  function render(){model.draw(ease(open),narrow()?(side?1:-1):0)}
  function animate(now){
    if(!model)return
    const dt=reduced.matches?5000:Math.min(70,now-(last||now))
    last=now
    if(closing||opening){
      open=clamp(open+dt/(closing?-540:970))
      if(open===1)opening=false
      if(open===0&&closing){close();return}
    }else if(turn||requested!==shown){
      if(!turn){
        const direction=Math.sign(requested-shown)
        turn={base:Math.min(shown,shown+direction),direction,t:0}
      }
      turn.t=clamp(turn.t+dt/670)
      turn.fraction=ease(turn.direction>0?turn.t:1-turn.t)
      if(turn.t===1){
        shown+=turn.direction;turn=null
        try{localStorage.setItem(bookmark,spreads[shown].id)}catch{}
        update()
      }
      model.show(shown,turn)
    }
    render()
    if(opening||closing||turn||requested!==shown)raf=requestAnimationFrame(animate)
    else{raf=0;last=0}
  }
  function wake(){if(model&&!raf)raf=requestAnimationFrame(animate)}
  function step(dir){
    if(!model||closing||!text.hidden)return
    if(narrow()){
      const i=Math.max(0,Math.min(spreads.length*2-1,requested*2+side+dir))
      requested=Math.floor(i/2);side=i%2
    }else requested=Math.max(0,Math.min(spreads.length-1,requested+dir))
    update();wake()
  }
  function shut(){
    if(!model||!text.hidden||reduced.matches)return close()
    closing=true;turn=null;model.show(shown,null);wake()
  }
  function toggle(){
    text.hidden=!text.hidden
    dialog.classList.toggle('reading',!text.hidden)
    read.innerHTML=text.hidden?icon('Library')+' Text view':icon('NotebookPen')+' Notebook'
    if(!text.hidden){text.tabIndex=0;text.focus()}
  }
  read.onclick=toggle
  prev.onclick=()=>step(-1);next.onclick=()=>step(1)
  find('[data-close]').onclick=shut
  let down
  canvas.onpointerdown=e=>{down=e.clientX}
  canvas.onpointerup=e=>{
    const dx=e.clientX-down
    step(Math.abs(dx)>32?-Math.sign(dx):e.clientX<innerWidth/2?-1:1)
  }
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();shut()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  },opts)
  dialog.showModal()
  find('[data-close]').focus({preventScroll:true})
  const observer=new ResizeObserver(()=>{
    if(model&&canvas.clientWidth){model.resize();update();render()}
  })
  observer.observe(canvas)
  illustrations().then(art=>{
    if(abort.signal.aborted)return
    model=binding(canvas,art,{board,print,count:spreads.length});model.resize();model.show(shown,null)
    try{localStorage.setItem(bookmark,spreads[shown].id)}catch{}
    update();wake()
  }).catch(error=>{
    if(abort.signal.aborted)return
    console.warn('Notebook artwork unavailable',error)
    if(text.hidden)toggle()
    read.hidden=true
  })
  return ()=>{
    abort.abort();observer.disconnect();cancelAnimationFrame(raf)
    model?.dispose();dialog.close();dialog.className='';dialog.replaceChildren()
  }
}
