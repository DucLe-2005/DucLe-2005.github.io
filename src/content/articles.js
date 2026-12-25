// Preview dates until Duc publishes these drafts. Each body lives here once.
const drafts=[
    ['database-index','What an index buys you','2026-12-12',`
    <p><em>Dear future me,</em></p>
    <p>Imagine looking for a letter from May in a drawer of ten thousand envelopes. If they’re piled up in the order you found them, you might have to check every postmark.</p>
    <p>Now imagine a separate notebook, sorted by date. Next to each date is the number of the drawer and the position of the envelope. That notebook is an index.</p>
    <h2>Finding the first letter</h2>
    <pre>CREATE INDEX letters_sent
ON letters (sent_at);

SELECT * FROM letters
WHERE sent_at &gt;= '2026-05-01'
  AND sent_at &lt;  '2026-06-01';</pre>
    <p>A B-tree index lets the database follow a short path through sorted keys to the first matching date. It can then scan neighboring entries until it reaches June. The half-open range includes even the last fraction of a second in May.</p>
    <h2>The extra work</h2>
    <p>Every new letter needs a new line in the notebook. Changing a date means moving that line. And if nearly every letter arrived in May, walking through the drawer once might be cheaper than looking up thousands of positions.</p>
    <p>That’s the question to ask next time you see a sequential scan. How much of the drawer did you ask for?</p>`],
    ['clock','Two kinds of time','2026-12-05',`
    <p><em>Dear future me,</em></p><p>A clock on the wall can tell you when the kettle went on. A stopwatch can tell you how long it took to boil. Try setting the wall clock back an hour while you wait.</p>
    <p>The distinction matters in a browser too. Use a calendar timestamp for a journal entry. For a short measurement, use a monotonic clock.</p>
    <pre>const start = performance.now()
await loadPage()
const elapsed = performance.now() - start</pre>
    <p>The starting number has little meaning on its own. What matters is the difference, measured without jumps from adjustments to the system clock.</p>`]
,
    ['depth','Creating depth from a painting','2026-12-16',`
      <p>Watch the edge of the desk as you move toward the window. It slides past the books faster than the bell tower moves across the sky. That difference in apparent motion is called parallax.</p>
      <h2>Keep the first frame intact</h2>
      <p>Start with a grid over the painting. Give every point a distance from the camera. The desktop sits close, the wall farther back and the town farthest away.</p>
      <p>For a camera facing down the negative z-axis, take a point on the image plane at z = −1. Multiply all three coordinates by the same positive distance.</p>
      <pre><code>const point = new THREE.Vector3(
  x * distance,
  y * distance,
  -distance
)</code></pre>
      <p>The point stays on its original viewing ray. Perspective divides its horizontal and vertical positions by distance, cancelling that multiplication. From the doorway, every brushstroke stays in place.</p>
      <h2>Test the edges</h2>
      <p>Move the camera sideways a little. Look for bends in the window bars. If a bar bows, reduce the depth change across it. A single painting gives us no view behind the bar, so a short path often holds up better than a long one.</p>`],
    ['hinge','Giving a page a realistic hinge','2026-12-19',`
      <p>Try turning a sheet by pinching one corner. The edge follows your hand while the paper beside the binding barely moves. A single rotating rectangle misses that bend.</p>
      <h2>Start at the spine</h2>
      <p>Divide the sheet into forty vertical strips. Keep the first edge fixed at the spine. Each subsequent edge starts where the previous strip ended.</p>
      <pre><code>const step = width / strips
const curl = 0.82 * Math.sin(Math.PI * t)
let x = 0, z = 0
for (let i = 0; i &lt; strips; i++) {
  const u = (i + 0.5) / strips
  const angle = Math.PI * t + curl * (0.5 - u)
  x += step * Math.cos(angle)
  z += step * Math.sin(angle)
}</code></pre>
      <p>Here t runs from zero to one. Use each new pair of coordinates for the top and bottom of the next edge. Every strip keeps the same width because the sine and cosine form a unit vector.</p>
      <h2>Check both faces</h2>
      <p>The curl vanishes at the start and finish. At halfway, the back of the page comes into view. Give it its own printed surface and reverse the horizontal texture coordinate so the words face the reader.</p>`],
    ['sunlight','Simulating sunlight across the desk','2026-12-22',`
      <p>The afternoon sun was already painted onto the desk. To make the light move, I needed to keep the grain of the wood still.</p>
      <h2>Anchor the light to the desk</h2>
      <p>Sample the painting at its original coordinates. Use those same coordinates to calculate a soft band of light. If you use screen coordinates instead, the bright patch follows the camera as you lean toward the typewriter.</p>
      <pre><code>float stripe = uv.x + 0.62 * uv.y;
float sun = sin(stripe * 18.0 + time * 0.3);
float gain = 1.0 + 0.08 * sun * deskMask;
vec3 lit = paint * gain;</code></pre>
      <p>This simplified shader changes brightness by up to eight percent. The mask is one on the desk and fades to zero near the edges. Multiplication keeps dark ink dark even when the light passes over it.</p>
      <h2>Watch a single key</h2>
      <p>Pick a highlight on the brass rim. Its position should stay fixed while its intensity changes. Then try the camera move again. If the highlight swims across the key, check which coordinate system drives the light.</p>`]
]
export const articles=drafts.map(([id,title,date,body])=>({id,title,date,body,url:'#blog/'+id}))
  .sort((a,b)=>b.date.localeCompare(a.date))
export const chapters=['depth','sunlight','hinge'].map(id=>articles.find(article=>article.id===id))
