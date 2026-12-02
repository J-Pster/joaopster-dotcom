# Syndication

One file per post, `syndication/<key>.md`, where `<key>` is the post's file name in `src/content/blog/<lang>/`.
**Committing it is the go-ahead to publish.** Once the post is live in every language (and for the 30 days after its
pubDate), the site Worker's hourly cron trigger (`src/worker.ts`, code in `src/lib/syndicate/`) publishes it on
the platforms the file names, checks each platform first so it never posts twice, and opens one issue with the
post's calendar, the X Article slot and the Hacker News link.

## Calendar

Every run plans all the posts of the last 30 days together (`scripts/syndicate/schedule.ts`, research in
`plans/syndication-scheduler.md`), so a day never gets more than each channel's slots, however many posts go live
at once. The slots are in America/Sao_Paulo:

| Channel | Slots (one piece each) | How it goes out |
|---|---|---|
| X (link posts and thread) | Mon to Fri 10:00, 14:00, 18:00 | Buffer, scheduled ahead on the first run |
| X Article | Mon to Fri 11:00, 16:00 (at most 2 a day) | by hand, on the slot the issue gives |
| LinkedIn | Tue to Fri 16:00 | Buffer, scheduled ahead on the first run |
| Instagram (PT carousel) | Mon 19:00, Tue 19:00, Wed 12:00, Thu 09:00 | Buffer, scheduled ahead on the first run |
| Bluesky | Mon to Fri 19:00, 21:00, Sat 17:00, Sun 10:00 | the hourly run that reaches the slot |
| Dev.to, TabNews | Mon to Fri 09:00 | the hourly run that reaches the slot |

Inside one post, its X pieces go out on different days (first link post, thread 24h later, then each other link post
24h after the one before), so the post is in For You more than once. The X Article comes at least 96h after the
first X post. When a day is full, the piece moves to the next free slot. Posts that did not come from the script
(a tweet scheduled by hand in Buffer, an old Dev.to article) take their slot too. Once the issue exists, Buffer is
done for the post: a piece João deletes in Buffer is never recreated.

## Flow

1. Write and publish the post (`write-blog-post` skill), then deploy.
2. Run the `republish-blog-post` skill. It writes the texts and carousels to `republish/<key>/` (outside git).
3. Review them there and ask for changes until they are right.
4. `npm run syndicate:build -- <key>` writes this folder's file from the approved texts and copies the LinkedIn
   carousel to `public/syndication/<key>/carousel-en.pdf`. Then `npm run syndicate -- --dry-run <key>` shows
   exactly what goes out.
5. Commit both and deploy: the Worker reads the syndication files bundled into the deploy, so the texts, the PDF
   and the slides always go live together. The next hourly run (at :17) publishes. A failed run comments on the
   `[syndication] failed runs` issue, which emails João.

## Format

Each platform is a `## ` heading with one fenced block. Leave a heading out to skip that platform. The build writes
it, so editing it by hand is only for a last-minute fix.

````md
## Dev.to

```
ai, career, programming
```

## TabNews

~~~~~
The PT summary, in markdown. The script adds the footer with the three links.
~~~~~

## Bluesky EN

```
The EN text, without the link. The script adds the link (300 graphemes in total).
```

## X EN

```
One X link post, without the link. The script adds the link with ?utm_source=x (280 characters, link counted as 23).
```

```
Another link post for the same blog post, different from the first (X refuses identical posts). Each one goes out
on its own day.
```

## X Fio EN

```
First post of the thread, no link.
```

```
Last post. The script adds the link here, with ?utm_source=x-thread.
```

## LinkedIn

```
The EN post text, without the link. The script adds the EN URL as the last line.
```

## LinkedIn comentário

```
The first comment, exactly as it goes out: one extra fact, then the PT and ES links.
```

## LinkedIn documento

```
Title of the carousel PDF, which goes in public/syndication/<key>/carousel-en.pdf
```

## Instagram

```
The PT caption, exactly as it goes out. No link: Instagram does not make it clickable, so it says "link na bio".
```

## Instagram alt

```
Alt text of slide 01, public/syndication/<key>/instagram/01.png
```

```
Alt text of slide 02, and one block per slide after it (2 to 10 slides, 4:5)
```
````

`## Bluesky PT`, `## X PT` and `## X Fio PT` exist too, but X and Bluesky go out in English only (João's decision of
2026-11-30, the audience is American). X, LinkedIn and Instagram go through Buffer, on the slots of the calendar above. The Instagram API takes
only 4:5 to 1.91:1 images and at most 10 per carousel, which `npm run syndicate:build` checks. The bio link stays
manual: João points it at the post on the day the carousel goes out.

## X Article (by hand, on the slot the issue gives)

X shows a post in For You for up to 48h, so the article comes at least 96h after the first X post, on a
weekday slot (at most 2 articles a day). Each X piece carries its own `utm_source` (`x`, `x-thread`,
`x-article`), so the clicks can be told apart. Buffer cannot post an article, so João publishes it by hand.
`npm run syndicate:x-article -- <key> [revised.md]` writes `republish/<key>/x-article.md` (paste the rendered preview
into the X editor) and `x-article-cover.png` (5:2); the skill also writes `x-article-caption.md` (256 characters at
most). The issue the Action opens gives its slot.

Dev.to gets the full EN post, with `canonical_url` to the blog and the images from the live page.
