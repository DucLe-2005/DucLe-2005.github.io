# The Writing Room

Use this guide when deciding what belongs in Duc Le’s personal website, where it lives, and how visitors discover it. Update it when a decision changes. The table describes the intended experience. The [implementation notes](#implementation-notes) track differences in the current site.

[Product and audience](PRODUCT.md) · [Visual design](DESIGN.md)

## The visitor’s first minute

Imagine arriving in a sunlit study. Duc has left a sealed letter for you on the left side of the desk. Open it to meet him. The typewriter sits in the center because technical writing is a focus of the site. To the right, an open notebook invites you to read something more personal.

Visitors who know what they want can open a compact **Index** and go straight to any section. A recruiter should be able to find the résumé and projects without knowing which drawer to open.

## Object map

The first five destinations are the core of the room. Projects and Library give longer work and reading notes their own homes. The opening motions are design ideas that can evolve as we test them.

| Object and location | Destination | What belongs here | Suggested interaction |
| --- | --- | --- | --- |
| Wax-sealed letters, left desk | **About Me** | Who I am, what I care about, and where to start | Break the seal and unfold a welcome letter addressed to the visitor. |
| Open notebook, right desk | **Journal** | Dated reflections, memories, and everyday observations | Turn through handwritten-style entries with a readable text view. |
| Center desk drawer | **Résumé** | Experience, education, skills, and a downloadable CV | Slide the drawer open to reveal a clean, printable document. |
| Typewriter, center desk | **Technical Blog** | All technical articles, newest first | Roll up a table of contents, then feed in the selected article. |
| Piano, right wall | **Hobbies** | Piano practice and other interests outside work | Lift the key cover and browse notes by interest. |
| Stacked books, behind the notebook | **Projects** | One book per project, with lessons arranged as chapters | Open a volume to see the project overview and chapter list. |
| Bookshelf, left wall | **Library** | Anime reflections and database notes | Pull a book from the shelf to read my notes. |

## Two ways to read technical writing

**Browse by date at the typewriter.** The first sheet lists article titles and publication dates, newest first. Readers can turn to older index sheets. Choosing a title ejects the index sheet and feeds in the article. Long articles can flow across multiple sheets or open in a continuous reading view. Keep the text and code selectable.

**Follow a project through its book.** Each book opens with what Duc built, why, and how it turned out. Its chapters tell the story in the order that makes the project easiest to follow, independent of publication dates. Readers can move between chapters or return to the book’s contents.

For example, *Building the Writing Room* might include these chapters in order.

1. Creating depth from a painting
2. Simulating sunlight across the desk
3. Giving a page a realistic hinge

If the sunlight article was published last, it appears first at the typewriter and second in the book. Both open the same article at the same URL. Back returns the reader to the index sheet or book they came from.

**Publish each article once.** Give it a stable ID, title, publication date, URL, and body. Build the typewriter index from all technical articles. Store an ordered list of article IDs in each project book so edits appear everywhere. Standalone articles such as *What an index buys you* appear at the typewriter without needing a project.

## Where should a new post go?

Choose the format based on what the reader comes away with. A technical lesson can also be a project chapter.

- **Journal** asks “What did this mean to me?” A reflection on the afternoon light that inspired this room belongs here.
- **Projects** asks “What did I build and why?” The story of building this room, including the choices behind the page turns, belongs here.
- **Technical Blog** asks “How can someone else do this?” Publish a tutorial on animating a page around a hinge here and include it as a chapter in the Writing Room book.

Use the same distinction for other overlaps. A practice log belongs in Hobbies. A reflection on impatience while learning piano could go in Journal. Notes on a database book belong in Library. A standalone explanation of database indexes belongs in Technical Blog.

## Details to explore later

Keep a few objects purely atmospheric. These ideas are optional and do not add destinations to the Index by default.

- **Light and weather** — Let the green lamp control desk lighting and the window change the time of day or weather.
- **Small signs of life** — Change flowers with the seasons and let plants respond gently to touch.
- **Personal discoveries** — Use framed paintings for a gallery, the brass globe for places lived or visited, and a separate locked drawer for a hidden page. Keep the résumé drawer easy to open.
- **Correspondence** — The wax stamp could open contact details and the fountain pen could lead to a guestbook.

## Before shipping a change

- Check that the object, its accessible name, the Index label, and the page title point to the same destination.
- Test mouse, keyboard, and touch. Make sure nearby objects such as the notebook and stacked books can be selected independently on mobile.
- Keep direct links, browser Back, and a clear return to the room working. Restore focus to the object or link that opened the page.
- With reduced motion enabled, let visitors reach the same content immediately. Keep long text readable, selectable, and zoomable.
- Update the object map when a destination changes. Move an optional idea into the map only when it becomes a section.

## Implementation notes

The current site predates this map. Use the following as a migration checklist and retire each item once verified.

- [x] Move About Me from the left cabinet to the letters. Preserve the existing technical letters under Technical Blog, including links such as `#letters/database-index`.
- [x] Move Journal from the typewriter to the notebook, Projects from the notebook to the stacked books, and Technical Blog to the typewriter.
- [x] Build the paginated typewriter index and project chapter lists from shared articles. Verify that a standalone post appears in the index and that a project lesson opens at the same URL from both paths. Test Back from each path.
- [ ] Add Résumé to the center desk drawer and provide a direct Index link. Use Duc’s actual CV when available.
- [ ] Broaden Piano to Hobbies while preserving practice notes. Keep Library on the bookshelf.
- [ ] Check all seven destinations in the Index, the painted room, and the experimental 3D studio. Verify old bookmarks still open the intended content.

### Direct object navigation

Selecting a content-bearing object or marker approaches it and opens the reader automatically, using the same URL as its Index entry. Legacy `#visit/<section>` links still resolve directly to their readers. The window remains a scenery stop, and the piano retains its separate playable sheet-music interaction.

### Journal

Open `#journal` to read the latest entry or `#journal/YYYY-MM-DD` to open another specific entry. The notebook uses facing pages on wider screens and stacks them on narrow screens. **Text view** switches the handwriting to conventional typography without changing the passage. Add entries in the journal section of [sections.js](src/content/sections.js). Put the newest entry first. Each entry pairs a date in YYYY-MM-DD format with the HTML paragraphs for that day.

### Sealed letter

Open `#about` to approach the desk. The wax splits, the flap lifts, and the letter unfolds automatically. **Read letter** skips the opening animation. The open page uses `#about/duc` so visitors can bookmark it or return from a link without breaking the seal again.

Edit the three folds in the About entry in [sections.js](src/content/sections.js). The [letter interaction](src/letter/letter.js) uses [sculpted wax](src/letter/wax.js) and a [separate desk painting](public/letter-desk.png). The room painting stays intact.

### Typewriter and chapters

Open `#blog` for the newest sheet. Add each article once to [articles.js](src/content/articles.js) with an ID, title, ISO date and HTML body. Append its ID to the chapter list only if it belongs in the project book. The index sorts posts by date and shows three per sheet. The dates are samples pending publication. The old `#letters/<id>` URLs redirect to `#blog/<id>`.

[Typewriter behavior](src/typewriter/typewriter.js) and [styles](src/typewriter/typewriter.css) control the paper feed and continuous reading view. In the project book, **Chapters** opens `#projects/chapters`. The [overview spreads](src/content/spreads.js) supply both printed pages and the text view.

### Anime

Visit `#library` to approach the shelf and automatically pull out and open the Anime volume. **Room** returns directly to the study. Arrow keys, swipes and page edges turn pages. Phones show one page at a time. The last completed spread is saved in the browser. **Text view** is also available without WebGL. Existing database notes live at `#library/trees`.

Add a spread in [commonplace.js](src/content/commonplace.js). Keep each ID unique and stable, group related entries together and use `#library/<id>` to open a specific spread. Put web-ready pictures in `public/` and use the path starting with `/`. Credit each anime still and link to its source. Keep notes short enough to fit a printed page and verify in the reader.

[Library controls](src/library/library.js) use the same [3D binding](src/notebook/binding.js) as Projects. The [aged leather cover and spine](src/library/cover.js) use muted oxblood, botanical gilding and worn raised bands to match the shelf painting. The [page designs](src/library/print.js) are specific to the Anime volume. The painted slot is centered at 50.3% of the [shelf painting](public/shelf.png).

### Source guide

Run `npm run dev` for local development and `npm run build` for production.

Start with [sections.js](src/content/sections.js) for entries and positions, [main.js](src/main.js) for navigation and reading views, [artwork.js](src/room/artwork.js) for painted hit areas, and [studio.js](src/room/studio.js) for 3D targets and motion. The [book reader](src/notebook/notebook.js) opens from the stacked books. The journal opens directly into a handwritten, selectable notebook with an entry index and an optional text view.
