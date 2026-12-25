import {viewBar} from '../view-bar.js'
import '@fontsource/caveat/latin-500.css'
import './journal.css'

const dateFormat=new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'})
const displayDate=date=>dateFormat.format(new Date(date))

export function openJournal({dialog,entries,slug,icon}){
  const entry=entries.find(item=>item[0]===slug)||entries[0]
  const [date,body]=entry
  document.title=displayDate(date)+' · Journal · Duc Le'
  const index=entries.indexOf(entry)
  const link=(item,label)=>item
    ? `<a href="#journal/${item[0]}">${label}</a>`
    : ''
  dialog.className='journal-reader'
  dialog.innerHTML=`
    ${viewBar(icon,'<button data-type aria-pressed="false">Text view</button>')}
    <div class="journal-scroll">
      <div class="journal-book">
        <aside class="journal-index">
          <span class="journal-kicker">Personal notes</span>
          <h2>Journal</h2>
          <div class="journal-rule"></div>
          <nav aria-label="Journal entries">
            ${entries.map(([key])=>`<a href="#journal/${key}" ${key===date?'aria-current="page"':''}><time datetime="${key}">${displayDate(key)}</time></a>`).join('')}
          </nav>
        </aside>
        <section class="journal-page" aria-labelledby="title">
          <h1 id="title" tabindex="-1"><time datetime="${date}">${displayDate(date)}</time></h1>
          <div class="journal-prose">${body}</div>
          ${entries.length>1?`<footer class="journal-pages">${link(entries[index-1],icon('ArrowLeft')+' Previous')}${link(entries[index+1],'Next '+icon('ArrowRight'))}</footer>`:''}
        </section>
      </div>
    </div>`
  const text=dialog.querySelector('[data-type]')
  text.onclick=()=>{
    const plain=dialog.classList.toggle('plain')
    text.setAttribute('aria-pressed',String(plain))
    text.textContent=plain?'Notebook view':'Text view'
  }
  dialog.showModal()
  dialog.querySelector('#title').focus({preventScroll:true})
  return ()=>{dialog.close();dialog.className='';dialog.replaceChildren()}
}
