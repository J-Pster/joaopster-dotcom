# Syndication

One file per post, `syndication/<key>.md`, where `<key>` is the post's file name in `src/content/blog/<lang>/`.
**Committing it is the go-ahead to publish.** Once the post is live in every language (and for the 7 days after its
pubDate), the hourly GitHub Action (`.github/workflows/syndicate.yml`, script in `scripts/syndicate/`) publishes it on
the platforms the file names, checks each platform first so it never posts twice, and opens one issue with the
Hacker News link. Once that issue exists, the post is done and later runs skip it.

## Flow

1. Write and publish the post (`write-blog-post` skill), then deploy.
2. Run the `republish-blog-post` skill. It writes the texts and carousels to `republish/<key>/` (outside git).
3. Review them there and ask for changes until they are right.
4. `npm run syndicate:build -- <key>` writes this folder's file from the approved texts and copies the LinkedIn
   carousel to `public/syndication/<key>/carousel-en.pdf`. Then `npm run syndicate -- --dry-run <key>` shows
   exactly what goes out.
5. Commit both, push and deploy (Buffer fetches the PDF from the site). The next hourly run publishes.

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
The X link post, without the link. The script adds the link with ?utm_source=x (280 characters, link counted as 23).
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
````

`## Bluesky PT`, `## X PT` and `## X Fio PT` exist too, but X and Bluesky go out in English only (João's decision of
2026-11-30, the audience is American). X and LinkedIn go through Buffer: LinkedIn and the X link post on day 0, the
X thread 48h later.

## X Article (by hand, 96h after the link post)

X ranks a post only in its first 48h, so each X piece gets that whole window before the next one reaches the same
followers: link post on day 0, thread at +48h, article at +96h. Each carries its own `utm_source` (`x`, `x-thread`,
`x-article`), so the clicks can be told apart. Buffer cannot post an article, so João publishes it by hand.
`npm run syndicate:x-article -- <key> [revised.md]` writes `republish/<key>/x-article.md` (paste the rendered preview
into the X editor) and `x-article-cover.png` (5:2); the skill also writes `x-article-caption.md` (256 characters at
most). The issue the Action opens says from when to publish it.

Dev.to gets the full EN post, with `canonical_url` to the blog and the images from the live page.
