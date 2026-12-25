import {viewBar} from '../view-bar.js'
import '@fontsource/caveat/latin-500.css'
import './letter.css'
import {castWax} from './wax'

// The order follows the physical layers on the desk, back to front.
export function openLetter({dialog,entry,icon,reduced,read}){
  dialog.className='correspondence'
  dialog.innerHTML=`
    <div class="letter-desk" aria-hidden="true"></div>
    ${viewBar(icon,`<button class="bypass">Read letter ${icon('ArrowRight')}</button>`,{autofocus:true})}
    <div class="mail-stage">
      <div class="envelope">
        <div class="flap">
          <div class="outer"><div class="address">For you</div></div>
          <div class="lining"></div>
          <div class="wax-top"></div>
        </div>
        <button class="insert" inert disabled aria-label="Unfold the letter">
          <span>Dear visitor,</span>
        </button>
        <div class="pocket"><div></div></div>
        <div class="lower-fold"><div></div></div>
        <div class="wax-base"></div>
        <button class="seal" aria-label="Break the wax seal"><canvas aria-hidden="true"></canvas></button>
      </div>
    </div>
    <button class="mail-action" aria-label="Break the seal"><span>Break the seal</span></button>
    <div role="status" class="mail-status"></div>
    <div class="letter-scroll" hidden>
      <section class="stationery" aria-labelledby="title">
        <div class="letter-start">
          <div class="letterhead">${icon('Feather')}<span>Duc Le</span></div>
          <h1 tabindex="-1" id="title">Dear visitor,</h1>
          ${entry[3][0]}
        </div>
        <div class="letter-middle">${entry[3][1]}</div>
        <div class="letter-end">${entry[3][2]}<div class="signoff">Yours,<br><strong>Duc Le</strong></div></div>
      </section>
    </div>`
  const find=s=>dialog.querySelector(s)
  const stage=find('.mail-stage'),seal=find('.seal'),insert=find('.insert')
  const action=find('.mail-action'),skip=find('.bypass'),scroller=find('.letter-scroll')
  const status=find('.mail-status')
  let phase='sealed',wax,timeout
  const animate=()=>!reduced.matches
  function reveal(immediate=false){
    if(phase==='read')return
    clearTimeout(timeout)
    phase='read'
    wax?.dispose();wax=null
    dialog.removeAttribute('aria-label')
    dialog.setAttribute('aria-labelledby','title')
    action.hidden=skip.hidden=true
    stage.inert=true
    scroller.hidden=false
    if(!immediate&&animate())dialog.classList.add('unfolding')
    else stage.hidden=true
    dialog.classList.add('opened')
    find('h1').focus({preventScroll:true})
    scroller.scrollTop=0
    // Keep the unfolded letter on browser Back, without adding animation
    // stages to the visitor's browsing history.
    history.replaceState(history.state,'','#about/duc')
  }
  function crack(){
    if(phase!=='sealed')return
    phase='breaking'
    const mark=wax?.imprint()||'/seal.svg'
    wax?.dispose();wax=null
    for(const part of dialog.querySelectorAll('.wax-base,.wax-top'))part.style.backgroundImage='url("'+mark+'")'
    seal.hidden=true
    action.disabled=true
    dialog.classList.add('broken')
    status.textContent='The seal has broken.'
    const ready=()=>{
      phase='ready'
      insert.inert=insert.disabled=action.disabled=false
      action.setAttribute('aria-label','Unfold the letter')
      action.querySelector('span').textContent='Unfold the letter'
      status.textContent='The letter is ready to unfold.'
      reveal()
    }
    if(animate())timeout=setTimeout(ready,1290)
    else ready()
  }
  seal.onclick=crack
  insert.onclick=()=>reveal()
  skip.onclick=()=>reveal(true)
  action.onclick=()=>phase==='ready'?reveal():crack()
  dialog.removeAttribute('aria-labelledby')
  dialog.setAttribute('aria-label','About me · A letter from Duc Le')
  dialog.showModal()
  if(read||reduced.matches)reveal(true)
  else{
    try{wax=castWax(seal,reduced)}
    catch(error){console.warn('Using the backup seal',error);seal.classList.add('fallback')}
    action.hidden=true
    seal.disabled=true
    timeout=setTimeout(crack,850)
  }
  return ()=>{
    clearTimeout(timeout)
    wax?.dispose()
    dialog.close()
    dialog.removeAttribute('aria-label')
    dialog.setAttribute('aria-labelledby','title')
    dialog.className=''
    dialog.replaceChildren()
  }
}
