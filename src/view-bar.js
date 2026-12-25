import './view-bar.css'

// Books handle their own exit animations before returning to the room.
export function viewBar(icon,actions='',{animatedExit=false,autofocus=false}={}){
  return `<div class="view-bar">
    <button type="button" ${animatedExit?'data-close':'class="close"'} ${autofocus?'autofocus':''}>${icon('ArrowLeft')} Room</button>
    ${actions}
  </div>`
}
