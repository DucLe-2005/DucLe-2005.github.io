// C·H postal die, drawn in a 200-unit square. Keep the small cuts wide
// enough to catch the window light when the seal is only 75px across.
export function postalMark(g){
  g.save()
  g.scale(2.56,2.56)
  g.translate(100,100)
  g.fillStyle=g.strokeStyle='white'
  g.lineCap=g.lineJoin='round'
  const fill=d=>g.fill(new Path2D(d))
  const stroke=(d,w=4)=>{g.lineWidth=w;g.stroke(new Path2D(d))}
  stroke('M-78 0 A78 78 0 1 0 78 0 A78 78 0 1 0 -78 0',4)
  for(const x of [-34,0,34]){
    g.save()
    g.translate(x,x?-51:-60)
    g.rotate(x*.011)
    fill('M0 -9 L2.6 -3 9 -2 4 2 5.5 9 0 5 -5.5 9 -4 2 -9 -2 -2.6 -3Z')
    g.restore()
  }
  for(const mirror of [1,-1]){
    g.save()
    g.scale(mirror,1)
    fill('M19 -18 L64 -33 Q62 -23 51 -21 L24 -13Z M25 -8 L63 -20 Q60 -10 50 -8 L27 -2Z M27 3 L54 -5 Q51 3 29 9Z')
    stroke('M6 51 Q48 54 60 10',2.5)
    for(let i=0;i<7;i++){
      g.save()
      const a=i*.216
      g.translate(10+51*Math.sin(a),51*Math.cos(a))
      g.rotate(-a)
      fill('M0 0 Q-6 -4 -4 -12 Q3 -9 0 0 M0 0 Q6 2 10 9 Q0 10 0 0')
      g.restore()
    }
    fill('M1 48 Q10 41 16 47 L7 52 15 64 Q6 63 1 48')
    g.restore()
  }
  // Bird and the letter beneath its outstretched wings.
  stroke('M-47 11 L-25 32 5 23 25 30 47 9 M5 23 L27 10 M-43 8 L-21 0 -13 -23 Q-9 -32 3 -31 L17 -36 8 -27 Q7 -18 -5 -18')
  fill('M-4 48 Q0 43 4 48 L0 65Z')
  g.font='bold 29px Georgia,serif'
  g.textAlign='center'
  g.fillText('C',-5,6)
  g.fillText('H',8,17)
  g.restore()
}
