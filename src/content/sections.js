// Each entry has a stable URL. Body markup is authored locally.
export const sections = {
  resume:['Résumé','Keyboard',[.488,.65],[]],
  projects:['Projects','NotebookPen',[.682,.637],[
    ['writing-room','Selected projects','Engineering notebook']
  ]],
  journal:['Journal','PenLine',[.667,.717],[
    // Newest first. Each date is also the entry’s URL.
    ['2026-12-25', `
      <p>It’s Christmas, and I don’t have anything special planned. I’ll keep watching Hyouka, practice a bit of LeetCode, and work on this website.</p>
      <p>I hope I keep trying my best next year. More than anything, I hope my family stays healthy.</p>
      <p>(And maybe an internship, pleasee.)</p>`]
  ]],
  library:['Library','Library',[.119,.35],[
    ['trees','B-trees, one page at a time','Database notes',`
    <p>A useful way to picture a B-tree is to draw each node as a page. A page can hold many separator keys and pointers to child pages.</p><pre>          [ 20 | 50 ]
          /    |    &#92;
       &lt; 20  20–49  50+</pre><p>To find 37, read the middle child. Repeat until you reach a leaf. A high branching factor keeps the number of page reads small even when the tree contains millions of keys.</p><p>Related article · <a href="#blog/database-index">What an index buys you</a></p>`]
  ]],
  piano:['Piano','Piano',[.902,.594],[
    ['practice','The awkward bar','Sample practice note',`
    <p>It’s tempting to begin at the beginning every time. By the end of a practice session the first eight bars have had twenty chances. The difficult transition has had three.</p><p>Try starting one beat before the transition. Play through to the first comfortable landing on the other side. When that feels familiar, move the starting point back a little.</p>`]
  ]],
  about:['About me','Mail',[.28,.704],[
    ['duc','Duc Le','About me',[
      `<p>I’m Duc. I left this letter on the desk so you’d have somewhere to start. I’m glad you found it.</p>`,
      `<p>I like figuring out how things work. Take this room. I wanted to know how a painting could feel like a place you could step into. That question led me to camera angles, the way light falls across wood, and how a page bends when you turn it.</p>
       <p>My <a href="#resume">résumé is in the typewriter</a>. You’ll find the things I’ve built in <a href="#projects">my project book</a> and my technical notes on <a href="#blog">the blog</a>.</p>`,
      `<p>For a quieter moment, there’s <a href="#journal/2026-12-25">a page from my journal</a> or a seat at the piano. Make yourself at home.</p>`
    ]]
  ]]
}
