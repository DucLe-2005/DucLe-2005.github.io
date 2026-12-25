import {sheet} from '../notebook/print'

// The spine is painted in its actual proportions (rather than stretching
// the front-cover lettering). Both sides use the same aged leather and tooling.
export const leather={board:0x592f26,trim:0x9b7448,lining:0x63382c,joint:0x41251c}
const gold='#b68c50',light='#deba7a',shadow='#492719'
const serif='"Cormorant Garamond"'
function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}

function hide(c,w,h,spine){
  const rng=random(spine?3087:1849)
  const base=c.createLinearGradient(0,0,w,0)
  for(const [at,col] of [[0,'#3f231c'],[.045,'#80503b'],[.14,'#734033'],
    [.44,'#895040'],[.74,'#794134'],[.92,'#60342a'],[1,'#35221a']]){
    base.addColorStop(at,col)
  }
  c.fillStyle=base;c.fillRect(0,0,w,h)
  // Irregular pigment blooms at different scales; no repeating weave.
  for(let i=0;i<1400;i++){
    const x=rng()*w,y=rng()*h,r=2+rng()*(spine?32:91)
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,i%3?'#d69a6120':'#21181338')
    g.addColorStop(1,'#79433300')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let i=0;i<29000;i++){
    const x=rng()*w,y=rng()*h
    c.fillStyle=i%3?'#e3b47c24':'#23140f30'
    c.fillRect(x,y,.4+rng()*2.2,.6+rng()*3)
  }
  // Rounded, burnished shoulders and scuffed head/tail caps.
  const caps=c.createLinearGradient(0,0,0,h)
  for(const [at,col] of [[0,'#28170ec9'],[.009,'#ca976a87'],[.024,'#451e1655'],[.055,'#572c1a00'],
    [.945,'#572c1a00'],[.978,'#48291955'],[.993,'#c79564a0'],[1,'#2d1a11da']])caps.addColorStop(at,col)
  c.fillStyle=caps;c.fillRect(0,0,w,h)
}

// Debossed tooling with a dark impression and a warmer, slightly offset foil edge.
function tool(c,draw,width=2.5){
  c.beginPath();draw(c)
  c.lineJoin='round';c.lineCap='round'
  c.strokeStyle=shadow;c.lineWidth=width+2;c.stroke()
  c.strokeStyle=gold;c.lineWidth=width;c.stroke()
  c.save();c.translate(-.5,-.7);c.strokeStyle=light;c.lineWidth=width*.38;c.globalAlpha=.68;c.stroke();c.restore()
}
function band(c,w,y){
  const b=c.createLinearGradient(0,y-10,0,y+12)
  for(const [at,col] of [[0,'#351d18'],[.2,'#b88a59'],[.43,'#84513b'],[.73,'#613528'],[1,'#321a16']])b.addColorStop(at,col)
  c.fillStyle=b;c.fillRect(2,y-10,w-4,22)
  for(const dy of [-7,8])tool(c,p=>{p.moveTo(7,y+dy);p.lineTo(w-7,y+dy)},2)
}
function leaf(c,x,y,angle,size){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.56,-.22,-.4,-.73,0,-1)
  c.bezierCurveTo(.42,-.73,.5,-.27,0,0)
  c.fillStyle=shadow;c.fill()
  c.translate(-.02,-.025)
  c.fillStyle=gold;c.fill()
  c.beginPath();c.moveTo(0,-.08);c.quadraticCurveTo(-.14,-.53,0,-.87)
  c.strokeStyle=light;c.lineWidth=.044;c.stroke()
  c.restore()
}
function flower(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r)
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,-.12)
    c.bezierCurveTo(-.65,-.3,-.43,-1,-.1,-.87)
    c.lineTo(0,-.76);c.lineTo(.1,-.87)
    c.bezierCurveTo(.43,-1,.65,-.3,0,-.12)
    c.fillStyle=gold;c.fill()
    c.strokeStyle=shadow;c.lineWidth=.035;c.stroke()
    c.rotate(2*Math.PI/5)
  }
  c.beginPath();c.arc(0,0,.13,0,Math.PI*2);c.fillStyle=light;c.fill()
  c.restore()
}
function sprig(c,x,y,s,mirror=1){
  c.save();c.translate(x,y);c.scale(s*mirror,s)
  tool(c,p=>{p.moveTo(-16,110);p.bezierCurveTo(43,72,-43,22,4,-88)},3)
  leaf(c,3,77,.98,33);leaf(c,6,45,-1.03,34);leaf(c,-6,19,.94,35)
  leaf(c,-10,-11,-1.18,32);leaf(c,-2,-44,.94,28)
  tool(c,p=>{p.moveTo(-9,9);p.quadraticCurveTo(-42,-3,-43,-27)},2)
  flower(c,-43,-35,17);flower(c,6,-91,24)
  c.restore()
}
function frame(c,w,h,inset,width){
  const x=inset,y=inset
  tool(c,p=>p.roundRect(x,y,w-2*x,h-2*y,Math.min(12,w/18)),width)
}
function stamp(c,text,x,y,font){
  c.font=font;c.textAlign='center';c.textBaseline='alphabetic';c.letterSpacing='0px'
  c.fillStyle=shadow;c.fillText(text,x+.8,y+1.5)
  c.fillStyle=light;c.fillText(text,x,y)
}
function wear(c,w,h,spine){
  const rng=random(spine?94:27)
  // Uneven losses and exposed lighter grain over the tooling.
  for(let i=0;i<(spine?5500:15000);i++){
    const x=rng()*w,y=rng()*h
    const edge=Math.min(x,w-x,y,h-y)
    if(edge>15&&rng()>.43)continue
    c.fillStyle=edge<12?'#d0a57844':i%3?'#63372555':'#ecb77a2e'
    c.fillRect(x,y,.5+rng()*2.8,.7+rng()*3.5)
  }
}
export function spine(){
  const page=sheet(),{c}=page,w=172,h=1000
  c.save();c.scale(800/w,1)
  hide(c,w,h,true)
  frame(c,w,h,9,2.8);frame(c,w,h,17,1.2)
  for(const y of [45,216,412,776,955])band(c,w,y)
  flower(c,w/2,128,39)
  stamp(c,'Anime',w/2,320,'600 40px '+serif)
  tool(c,p=>{p.moveTo(37,342);p.lineTo(135,342)},1.6)
  sprig(c,w/2,592,1.19)
  flower(c,w/2,865,30)
  wear(c,w,h,true)
  c.restore()
  return page.finish()
}
export function board(){
  const page=sheet(),{c}=page,w=800,h=1000
  hide(c,w,h,false)
  frame(c,w,h,29,3.5);frame(c,w,h,43,1.8)
  // Corner flourishes and the same botanical stamp as on the spine.
  for(const [x,y,sx,sy] of [[76,76,1,1],[724,76,-1,1],[76,924,1,-1],[724,924,-1,-1]]){
    c.save();c.translate(x,y);c.scale(sx,sy)
    tool(c,p=>{p.moveTo(0,115);p.quadraticCurveTo(35,18,115,0)},3)
    leaf(c,20,64,.95,39);leaf(c,51,29,-.17,37);flower(c,8,9,17)
    c.restore()
  }
  sprig(c,400,320,1.35)
  stamp(c,'Anime',400,552,'600 126px '+serif)
  tool(c,p=>{p.moveTo(230,596);p.lineTo(365,596);p.moveTo(435,596);p.lineTo(570,596)},2)
  flower(c,400,596,16)
  stamp(c,'Duc Le',400,839,'500 45px '+serif)
  wear(c,w,h,false)
  return page.finish()
}
