# my-notes

A personal engineering knowledge base, written for the version of me who has forgotten the topic six months from now.

Plain HTML, CSS and JavaScript. No build step, no dependencies, no backend — open a file and it works, online or offline.

**Live:** _add your Vercel URL here after the first deploy_

---

## Quick start

Clone it and open `index.html` in a browser. That's the whole setup.

```bash
git clone https://github.com/AkashKumarKhatri/my-notes.git
```

Double-clicking the file works because every path is relative — there is nothing to install and no server to start.

---

## What's inside

| Topic | Pages |
|---|---|
| **SOLID principles** | [Overview + combined test](solid/index.html), and one page each for [SRP](solid/srp.html), [OCP](solid/ocp.html), [LSP](solid/lsp.html), [ISP](solid/isp.html), [DIP](solid/dip.html) |

Each principle page carries a full explanation, a static diagram, a six-step animated walkthrough, and a 20-question test — about 60 KB of self-contained HTML per page.

---

## How a topic is structured

Every topic follows the same 21 sections, so revision always feels the same and you never hunt for where the Java example lives.

| # | Sections | What you get |
|---|---|---|
| 1–4 | What Is It · In Very Simple Words · Real-Life Analogy · Why Does It Exist | The plain-English idea before any jargon |
| 5–6 | Core Concept · Transition Diagram | The technical explanation, plus a before/after picture |
| 7–11 | Simple Example · Java Example · Bad Design · Improved Design · How the Design Changed | Real code — the wrong way first, then the fix |
| 12–14 | Real-World Usage · Common Mistakes · Common Misconceptions | Where you've already met it, and where people go wrong |
| 15–16 | Interview Questions · Interview Answer | What gets asked, and a ready answer |
| 17–18 | Quick Revision · Deep Revision | A 30-second refresher and a fuller one |
| 19 | Related Topics | Links to everything connected |
| 20–21 | Knowledge Test · Test Review | 15–20 MCQs, a score, and a full review of your mistakes |

### Writing rules

- Simple English, technically accurate. Never academic for its own sake.
- Every technical term is defined in plain words the first time it appears.
- One canonical definition per concept, reused across pages — never two conflicting wordings.
- The test: *would someone who forgot this topic understand it quickly?*

---

## The two interactive pieces

### Knowledge test (`assets/js/quiz.js`)

Answers stay hidden until you submit each question, then you get ✓/✗ plus the explanation immediately. Once all questions are answered, **Show Result** gives a score, a band, and an answer-by-answer review. Every wrong answer links back to the section that explains it.

Options are **shuffled on every attempt**, so the correct answer is never predictable from its position and you can't pass by memorising "it's usually B".

| Score | Band |
|---|---|
| 90–100% | Excellent |
| 75–89% | Good |
| 60–74% | Needs Revision |
| below 60% | Review the Topic Again |

Nothing is stored anywhere. Reload the page and the test is fresh.

### Visual walkthrough (`assets/js/scene.js`)

A step-by-step animated diagram in section 6 of every page. Each step supplies the whole picture; boxes that keep the same `id` between steps **glide** to their new position instead of disappearing — that morph is what makes a bad → good refactor readable. Captions, bullets and a Java panel with highlighted lines stay in sync.

Every walkthrough ends with a **Real-world shape** step: the topic's own analogy drawn with emoji, plus a panel mapping the analogy's words onto the class names.

Drive it with the buttons, the dots, or the ← → arrow keys. It honours `prefers-reduced-motion`.

---

## Project structure

```
my-notes/
├─ index.html              home — topic cards, how to use the tests
├─ assets/
│  ├─ css/style.css        all styling, light + dark themes
│  └─ js/
│     ├─ site.js           theme toggle, mobile menu, TOC highlighting
│     ├─ quiz.js           the MCQ engine
│     └─ scene.js          the animated walkthrough engine
└─ solid/
   ├─ index.html           overview + combined test
   ├─ srp.html
   ├─ ocp.html
   ├─ lsp.html
   ├─ isp.html
   └─ dip.html
```

---

## Adding a new topic

Copy an existing page from `solid/` — it already carries the shell, the shared assets, the section ids, the diagram conventions and both data formats. Then replace the content.

**A quiz question:**

```js
{
  level:   'Concept',                       // badge shown on the card
  q:       'Question text',
  code:    '<span class="k">class</span> A {}',   // optional snippet
  options: ['...', '...', '...', '...'],
  answer:  1,                               // index of the correct option
  why:     'Explanation in simple English.',
  review:  { label: 'SRP → Core Concept', href: '#core' },
  fixedOrder: true                          // optional — see below
}
```

Set `fixedOrder: true` **only** when the option text refers to a labelled code block (`A`, `B`, `C`, `D`), since shuffling would break the reference. And never let an explanation refer to an option by its letter — it will be wrong after the shuffle.

**A walkthrough step:**

```js
{
  title:   'The bad design',
  tone:    'bad',                           // 'bad' | 'good' | ''
  caption: 'One sentence saying what to look at.',
  bullets: ['...', '...'],
  nodes:   [ n('svc', 40, 60, 260, 70, { l: 'OrderService', sub: 'does everything' }) ],
  edges:   [ e('svc', 'db', { s: 'bad', label: 'JDBC' }) ],
  code:    { file: 'OrderService.java', tone: 'bad', marks: { bad: [3, 4] }, src: '...' }
}
```

- **Node** — `t`: `class` `container` `iface` `db` `note` `chip` `zone` `real` · `s`: `bad` `break` `good` `abs` `dim` `new` · `l` label, `sub` sub-line, `tag` tiny caps line, `em` emoji
- **Edge** — `k`: `dep` `impl` · `s`: `bad` `break` `good` `dim` · `label`

Keep nodes inside the canvas, give adjacent boxes a gap of ~50px so the arrows read as lines rather than squashed arrowheads, and reuse a node's `id` across steps whenever you want it to move rather than vanish.

---

## Design constraints

These are deliberate, and worth keeping:

- **No build step, no dependencies.** The notes must still work years from now with no toolchain to reinstall and nothing to rot.
- **Opens from `file://`.** Every asset path is relative and nothing calls the network.
- **Theme-aware.** Light and dark are both first-class, including the diagrams and scrollbars.
- **Nothing is stored.** No accounts, no analytics, no local storage beyond the theme choice.

---

## Deploying

It's a static site, so any host works. On Vercel: import the repo, set **Framework Preset: Other**, and leave the build command and output directory **empty** — there is nothing to build. Every push to `main` then redeploys automatically.

Don't add long `Cache-Control` headers for `assets/`: the filenames aren't content-hashed, so an aggressive cache serves a stale stylesheet after every edit.

---

Personal study notes. Take anything useful.
