import {viewBar} from '../view-bar.js'
import '@fontsource/special-elite/latin-400.css'
import './typewriter.css'
import './resume.css'

export function openResume(dialog,icon){
  dialog.className='machine resume'
  dialog.innerHTML=`
    <div class="desk-art"></div>
    <div class="feed">
      <button class="resume-slip" autofocus>
        <span id="title">Duc Le</span>
        <span>Read résumé ${icon('ArrowRight')}</span>
      </button>
    </div>
    <div class="paper-guide"></div>
    ${viewBar(icon)}
    <section class="resume-reader" hidden>
      <div class="resume-tools view-actions">
        <button data-return>${icon('ArrowLeft')} Typewriter</button>
        <button data-zoom aria-pressed="false">Zoom</button><a href="/Duc_Le_resume.pdf" target="_blank" rel="noopener">PDF</a>
        <a href="/Duc_Le_resume.pdf" download>Download</a>
      </div>
      <div class="resume-scroll" tabindex="0" aria-label="Résumé preview">
        <a href="/Duc_Le_resume.pdf" target="_blank" rel="noopener">
          <img src="/resume.webp" alt="Duc Le’s résumé. Open the PDF for selectable text and links.">
        </a>
      </div>
    </section>`
  const paper=dialog.querySelector('.resume-slip')
  const reader=dialog.querySelector('.resume-reader')
  const back=reader.querySelector('button')
  function read(open){
    reader.hidden=!open
    dialog.classList.toggle('reading',open)
    paper.inert=open
    dialog.querySelector('.close').inert=open
    if(open)reader.querySelector('.resume-scroll').scrollTo(0,0)
    ;(open?back:paper).focus({preventScroll:true})
  }
  const zoom=reader.querySelector("[data-zoom]")
  zoom.onclick=()=>zoom.setAttribute("aria-pressed",reader.classList.toggle("zoomed"))
  paper.onclick=()=>read(true)
  back.onclick=()=>read(false)
  dialog.onkeydown=e=>{
    if(e.key==='Escape'&&!reader.hidden){e.preventDefault();read(false)}
  }
  dialog.showModal()
  return ()=>{
    dialog.onkeydown=null
    dialog.close()
    dialog.className=''
    dialog.replaceChildren()
  }
}
