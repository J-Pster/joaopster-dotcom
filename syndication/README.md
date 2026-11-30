# Syndication

One file per post, `syndication/<key>.md`, where `<key>` is the post's file name in `src/content/blog/<lang>/`.
Commit it with the post. Once the post is live in every language (and for the 7 days after its pubDate), the hourly GitHub Action
(`.github/workflows/syndicate.yml`, script in `scripts/syndicate/`) publishes it on the platforms the file names,
checks each platform first so it never posts twice, and opens one issue with the Hacker News link and the Buffer reminder.

Each platform is a `## ` heading with one fenced block. Leave a heading out to skip that platform.

````md
## Dev.to

```
ai, career, programming
```

## TabNews

~~~~
The PT summary, in markdown. The script adds the footer with the three links.
~~~~

## Bluesky PT

```
The PT text, without the link. The script adds the link with ?utm_source=bluesky (300 graphemes in total).
```

## Bluesky EN

```
The same in English.
```

## X PT

```
The X link post, without the link. The script adds the link with ?utm_source=x (280 characters, link counted as 23).
```

## X Fio PT

```
First post of the thread, no link.
```

```
Last post. The script adds the link here.
```

## LinkedIn

```
The EN post text, no link. The script writes the first comment with the three links.
```

## LinkedIn documento

```
Title of the carousel PDF, which goes in public/syndication/<key>/carousel-en.pdf
```
````

`## X EN` and `## X Fio EN` work the same way. X and LinkedIn go through Buffer, scheduled in 48h slots: PT link post now, PT thread +48h, EN link post +96h, EN thread +144h, LinkedIn now.

Dev.to gets the full EN post, with `canonical_url` to the blog and the images from the live page. Check a file before
committing with `npm run syndicate -- --dry-run <key>`.
