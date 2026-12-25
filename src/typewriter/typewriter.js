import {viewBar} from '../view-bar.js'
import '@fontsource/special-elite/latin-400.css'
import './typewriter.css'
import {articles} from '../content/articles.js'

const count=3
const pages=Math.ceil(articles.length/count)
const sheetURL=n=>n===1?'#blog':'#blog/page-'+n
const dateFormat=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})
const stamp=post=>`<time datetime="${post.date}">${dateFormat.format(new Date(post.date))}</time>`
const number=n=>String(n).padStart(2,'0')

function contents(n,icon){
  const start=(n-1)*count
  return `<div class="imprint"><span>Duc Le</span><span>Sample dates</span></div>
    <h1 id="title" tabindex="-1">Technical Blog</h1>
    <div class="post-list">${articles.slice(start,start+count).map((post,i)=>`
      <a href="${post.url}"><b>${number(start+i+1)}</b><span>${post.title}</span>${stamp(post)}</a>`).join('')}</div>
    <div class="paginate">
      ${n>1?`<a href="${sheetURL(n-1)}">${icon('ArrowLeft')} Newer</a>`:'<span></span>'}
      <span>Sheet ${number(n)} / ${number(pages)}</span>
      ${n<pages?`<a href="${sheetURL(n+1)}">Older ${icon('ArrowRight')}</a>`:'<span></span>'}
    </div>`
}

function article(post,icon,fromBook){
  const index=sheetURL(1+Math.floor(articles.indexOf(post)/count))
  return `<div class="post-tools">
      <a href="${fromBook?'#projects/chapters':index}">${icon('ArrowLeft')} ${fromBook?'Chapters':'Technical Blog'}</a>
      <button data-expand aria-pressed="false">Reading view</button></div>
    <div class="copy">
      <div class="imprint">Duc Le · Sample ${stamp(post)}</div>
      <h1 id="title" tabindex="-1">${post.title}</h1>
      ${post.body}
      <a class="end-post" href="${index}">${icon('ArrowLeft')} All articles</a>
    </div>`
}

export function typewriter(dialog,icon,reduced){
  dialog.className='machine'
  dialog.innerHTML=`<div class="desk-art"></div><div class="feed"></div>
    <div class="paper-guide"></div>${viewBar(icon,'',{autofocus:true})}`
  const feed=dialog.querySelector('.feed')
  let revision=0
  function present(slug,fromBook,restore){
    const post=articles.find(a=>a.id===slug)
    const n=Math.max(1,Math.min(pages,Number(slug?.match(/^page-(\d+)$/)?.[1])||1))
    document.title=(post?.title||'Technical Blog')+' · Duc Le'
    const serial=++revision
    const insert=()=>{
      if(serial!==revision)return
      dialog.classList.remove('expanded')
      const paper=document.createElement('section')
      paper.className='typed-sheet'+(post?' post':'')
      paper.tabIndex=0
      paper.setAttribute('aria-label',post?'Article':'Article index')
      paper.innerHTML=post?article(post,icon,fromBook):contents(n,icon)
      feed.replaceChildren(paper)
      if(!dialog.open)dialog.showModal()
      dialog.scrollTop=0
      if(post){
        const expand=paper.querySelector('[data-expand]')
        expand.onclick=()=>{
          const reading=dialog.classList.toggle('expanded')
          expand.textContent=reading?'At desk':'Reading view'
          expand.setAttribute('aria-pressed',String(reading))
        }
      }
      const focus=(!post&&Array.from(paper.querySelectorAll('.post-list a')).find(a=>a.hash===restore))||paper.querySelector('h1')
      focus.focus({preventScroll:true})
      if(focus.tagName==='A' && focus.offsetTop+focus.offsetHeight>paper.clientHeight)paper.scrollTop=focus.offsetTop-12
    }
    const old=feed.firstElementChild
    if(!old||reduced.matches)return insert()
    old.inert=true
    old.getAnimations().forEach(anim=>anim.cancel())
    const eject=old.animate([{transform:'translateY(0)'},{transform:'translateY(-108%) rotate(-2deg)'}],
      {duration:355,easing:'cubic-bezier(.52,0,.75,.45)',fill:'forwards'})
    eject.onfinish=insert
  }
  return {present,dispose(){
    revision++
    dialog.close()
    dialog.className=''
    dialog.replaceChildren()
  }}
}
