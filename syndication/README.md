# Syndication

One file per post, `syndication/<key>.md`, where `<key>` is the post's file name in `src/content/blog/<lang>/`.
**Committing it is the go-ahead to publish.** Once the post is live in every language (and for the 30 days after its
pubDate), the site Worker's hourly cron trigger (`src/worker.ts`, code in `src/lib/syndicate/`) publishes it on
the platforms the file names, checks each platform first so it never posts twice, and opens one issue with the
post's calendar, the X Article slot and the Hacker News link.

## Calendar

Every run plans all the posts of the last 30 days together (`src/lib/syndicate/schedule.ts`, `POLICY`), so a day
never gets more than each channel's slots, however many posts go live at once. There is no weekly cap: only the slots
of each day (all 7 days of the week) and the minimum gap between pieces on the channel. The slots are in
America/Sao_Paulo.

Each blog post makes several pieces per channel:

| Channel | Pieces of one post, in order | Gap between pieces of the same post |
|---|---|---|
| X (EN) | short, thread, short, thread | 24h |
| X Article (by hand) | 1 | 96h after the post's first X piece |
| Bluesky (EN) | short, thread, short, thread | 24h |
| LinkedIn (EN) | carousel, text, carousel, text | 48h |
| Instagram (PT) | carousel, carousel | 48h |
| Dev.to, TabNews | 1 | none |

PT on X and Bluesky is accepted when the file has it, but the skill writes EN only.

| Channel | Mon to Fri | Sat | Sun | Minimum gap on the channel | How it goes out |
|---|---|---|---|---|---|
| x | 11:00, 14:00 | 11:00 | 11:00 | 4h | Buffer, scheduled ahead on the first run |
| x-article | 11:00, 16:00 | 16:00 | 16:00 | 4h | by hand, on the slot the issue gives |
| bluesky | 09:30, 19:30 | 19:30 | 19:30 | 4h | the hourly run that reaches the slot |
| linkedin | 12:00 | 12:00 | 12:00 | 20h | Buffer, scheduled ahead on the first run |
| instagram | Mon 19:00, Tue 12:00, Wed 12:00, Thu 08:30, Fri 19:00 | 19:00 | 19:00 | 20h | Buffer, scheduled ahead on the first run |
| devto | 10:00 | 10:00 | 10:00 | 20h | the hourly run that reaches the slot |
| tabnews | 09:00 | 09:00 | 09:00 | 20h (the ranking only separates posts of the same author after 12h) | the hourly run that reaches the slot |

When a day is full, the piece moves to the next free slot. Posts that did not come from the script (a tweet scheduled
by hand in Buffer, an old Dev.to article) take their slot too. Once the issue exists, Buffer is done for the post: a
piece João deletes in Buffer is never recreated. What already went out is matched by text without links (the same blog
URL is in several posts), so no two pieces of a channel and language may start with the same text.

## Flow

1. Write and publish the post (`write-blog-post` skill), then deploy.
2. Run the `republish-blog-post` skill. It writes the texts and carousels to `republish/<key>/` (outside git).
3. Review them there and ask for changes until they are right.
4. `npm run syndicate:build -- <key>` writes this folder's file from the approved texts and copies the LinkedIn
   carousel PDFs and the Instagram slides to `public/syndication/<key>/`. Then `npm run syndicate -- --dry-run <key>` shows
   exactly what goes out.
5. Commit both and deploy: the Worker reads the syndication files bundled into the deploy, so the texts, the PDF
   and the slides always go live together. The next hourly run (at :17) publishes. A failed run comments on the
   `[syndication] failed runs` issue, which emails João.

## Format

Each platform is a `## ` heading with fenced blocks. Leave a heading out to skip that platform. A heading can repeat:
each occurrence is one piece, and the order of the occurrences is the order of the sequence on the channel (X and
Bluesky go short, thread, short, thread; LinkedIn goes in the order they appear in the file). The build writes the
file, so editing it by hand is only for a last-minute fix.

````md
## Dev.to

```
ai, career, programming
```

## TabNews

~~~~~
The PT summary, in markdown. The script adds the footer with the three links.
~~~~~

## X EN

```
One short X post, without the link. The script adds the link with ?utm_source=x (280 characters, link counted as 23).
```

```
Another short post for the same blog post, different from the first (X refuses identical posts). One block per post,
one per day.
```

## X Fio EN

```
First post of a thread, no link.
```

```
Last post. The script adds the link here, with ?utm_source=x-thread. At least 2 blocks.
```

## X Fio EN

```
The heading repeats: this is the second thread.
```

```
Its last post.
```

## Bluesky EN

```
One short Bluesky post (one block each), the same text as the X post, without the link (300 graphemes). The link goes only in the link card.
```

## Bluesky Fio EN

```
First post of a Bluesky thread, the same as the X thread. Repeatable, at least 2 blocks, 300 graphemes each. The next posts are replies chained to it.
```

```
Last post. No link in the text: the link card (?utm_source=bluesky) goes only on this one.
```

## LinkedIn carrossel

```
The EN post text, without the link. The script adds the EN URL as the last line.
```

```
The first comment, exactly as it goes out: one extra fact, then the PT and ES links.
```

```
Title of the carousel PDF. Carousel 1 is public/syndication/<key>/carousel-en.pdf, carousel N is carousel-en-N.pdf
```

## LinkedIn texto

```
The EN post text, text only (no document), without the link. The script adds the EN URL as the last line.
```

```
Optional first comment, exactly as it goes out.
```

## Instagram

```
The PT caption, exactly as it goes out. No link: Instagram does not make it clickable, so it says "link na bio".
```

```
Alt text of slide 01. Carousel 1 is public/syndication/<key>/instagram/01.png, carousel N is instagram-N/01.png
```

```
Alt text of slide 02, and one block per slide after it (2 to 10 slides, 4:5)
```
````

`## Bluesky PT`, `## Bluesky Fio PT`, `## X PT` and `## X Fio PT` exist too, but X and Bluesky go out in English only
(João's decision of 2026-11-30, the audience is American). X, LinkedIn and Instagram go through Buffer, on the slots
of the calendar above. A Bluesky thread is published as its first post plus replies (`reply.root` is the first post,
`reply.parent` the one before). A LinkedIn text post is text only, with the link on its last line and the optional
first comment. The Instagram API takes only 4:5 to 1.91:1 images and at most 10 per carousel, which
`npm run syndicate:build` checks. The bio link stays manual: João points it at the post on the day a carousel goes out.

`republish/<key>/` holds what the skill generates and `npm run syndicate:build -- <key>` reads:

- `x.md` feeds X and Bluesky with the same texts: `## Post EN` (one block per short post, URL on the last line), `## Fio EN 1`, `## Fio EN 2`... (one
  block per post of the thread, URL on the last line of the last post). PT is optional with the same names. Each text
  fits X (280, the URL counted as 23) and Bluesky (300 graphemes, without the URL line). `short-posts.md` has no Bluesky.
- `linkedin.md`: `## Carrossel N` with `### Post` (EN URL on the last line), `### Primeiro comentário`,
  `### Título do documento`; `## Texto N` with `### Post` and an optional `### Primeiro comentário`.
- `instagram.md`: `## Carrossel N` with `### Legenda` and `### Alt text` (lines "NN: text").
- Files: `carousel-en.pdf`, `carousel-en-2.pdf` (LinkedIn); `carousel-pt/NN.png`, `carousel-pt-2/NN.png` (Instagram, 4:5). Carousel N is
  one deck: the LinkedIn PDF (EN) and the Instagram PNGs (PT) have the same slides, translated.
  The build copies them to `public/syndication/<key>/` as `carousel-en.pdf`, `carousel-en-2.pdf`, `instagram/`, `instagram-2/`.

## X Article (by hand, on the slot the issue gives)

X shows a post in For You for up to 48h, so the article comes at least 96h after the first X post, on a
slot of the calendar (at most 2 articles a day on weekdays). Each X piece carries its own `utm_source` (`x`, `x-thread`,
`x-article`), so the clicks can be told apart. Buffer cannot post an article, so João publishes it by hand.
`npm run syndicate:x-article -- <key> [revised.md]` writes `republish/<key>/x-article.md` (paste the rendered preview
into the X editor) and `x-article-cover.png` (5:2); the skill also writes `x-article-caption.md` (256 characters at
most). The issue the Action opens gives its slot.

Dev.to gets the full EN post, with `canonical_url` to the blog and the images from the live page.
