import '@fontsource/caveat/latin-400.css'
import './piano.css'

// Recordings stay in this browser alongside their diary entries.
async function diaryStore(mode,operation){
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('writing-room-piano',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('pages',{autoIncrement:true,keyPath:'id'})
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('pages',mode)
      const result=operation(tx.objectStore('pages'))
      tx.oncomplete=()=>resolve(result.result)
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}

function diary(panel,entries,signal){
  panel.innerHTML=`<h1 id="title">Music diary</h1>
    <details><summary>New entry</summary>
    <form>
      <label>Piece or exercise<input name="piece" required maxlength="100"></label>
      <label>Practice notes<textarea name="notes" rows="3" required></textarea></label>
      <label>Recording (optional)<input type="file" name="recording" accept="audio/*"></label>
      <div>Saved only in this browser.</div><button>Save entry</button>
    </form></details>
    <div role="status"></div><div class="pages"></div>`
  const pages=panel.querySelector('.pages'),form=panel.querySelector('form'),status=panel.querySelector('[role=status]')
  for(const [,title,label,body] of entries)pages.insertAdjacentHTML('beforeend',`<section><small>${label}</small><h2>${title}</h2>${body}</section>`)
  function add(page){
    if(signal.aborted)return
    const section=document.createElement('section')
    section.innerHTML='<small></small><h2></h2><p></p><button>Delete entry</button>'
    section.querySelector('small').textContent=new Date(page.date).toLocaleDateString('en',{dateStyle:'long'})
    section.querySelector('h2').textContent=page.piece
    section.querySelector('p').textContent=page.notes
    const remove=section.querySelector('button')
    let url
    if(page.recording){
      url=URL.createObjectURL(page.recording)
      const audio=new Audio(url)
      audio.controls=true
      remove.before(audio)
      signal.addEventListener('abort',()=>{audio.pause();URL.revokeObjectURL(url)})
    }
    remove.onclick=async()=>{
      if(!confirm('Delete this entry and any attached recording?'))return
      try{
        await diaryStore('readwrite',store=>store.delete(page.id))
        section.querySelector('audio')?.pause()
        if(url)URL.revokeObjectURL(url)
        section.remove()
      }catch{status.textContent='Couldn’t delete this entry.'}
    }
    pages.prepend(section)
  }
  diaryStore('readonly',store=>store.getAll()).then(rows=>rows.forEach(add)).catch(()=>status.textContent='Local diary storage is unavailable.')
  form.onsubmit=async e=>{
    e.preventDefault()
    const data=new FormData(form),file=data.get('recording')
    const page={date:Date.now(),piece:data.get('piece').trim(),notes:data.get('notes').trim(),recording:file.size?file:null}
    if(!page.piece||!page.notes){status.textContent='Enter a piece and practice notes.';return}
    form.querySelector('button').disabled=true
    try{
      page.id=await diaryStore('readwrite',store=>store.add(page))
      add(page)
      form.reset()
      panel.querySelector('details').open=false
      status.textContent='Saved in this browser.'
    }catch{status.textContent='Couldn’t save. Check browser storage or try a smaller recording.'}
    finally{form.querySelector('button').disabled=false}
  }
}

export function openPiano({dialog,icon,entries}){
  const controller=new AbortController()
  dialog.innerHTML=`<article class="piano">
    <div class="toolbar"><button class="close">${icon('ArrowLeft')} Piano</button>
    <button class="close" aria-label="Back to piano">${icon('X')}</button></div>
    <div class="piano-page"></div></article>`
  diary(dialog.querySelector('.piano-page'),entries,controller.signal)
  dialog.showModal()
  dialog.scrollTop=0
  return ()=>controller.abort()
}
