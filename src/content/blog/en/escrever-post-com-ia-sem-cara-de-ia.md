---
slug: writing-blog-posts-with-ai-without-sounding-like-ai
title: 'I stopped asking AI for blog posts and built a skill that interviews me'
description: 'I built a Claude Code skill that interviews me before writing and tests every post against 75 rules with a linter and an AI judge, with the studies behind each decision, and it is open on GitHub for you to use or fork.'
pubDate: '2026-12-02T20:57:30-03:00'
tags: ['ai', 'claude-code', 'workflow']
---

If you ask AI to write a post about something, it writes with an AI voice, and people notice and don't want to read it, that was the problem I wanted to solve when I started writing more on this blog, at the end of November, because before that I barely wrote at all, it took so long that I was lazy about it (that's the truth).

So, instead of writing posts with AI like an idiot, I built a Claude Code skill that writes the post my way, and it became the `blog-writing` plugin, open on [pster-plugins](https://github.com/J-Pster/pster-plugins), on my GitHub, and the way of thinking works for any text you ask an AI to write, not only posts.

## Why does AI write generic posts?

Because nobody told it exactly what to do and how to do it, so it does it the generic way, and if in code that already causes problems, in a post it turns to shit, because people who read dev blogs use LLMs every day and spot the pattern from far away.

In the study by [Russell, Karpinska and Iyyer (ACL 2025)](https://arxiv.org/abs/2501.15654), five people who use LLMs often read 300 articles and, by majority vote, got only 1 wrong when saying which one was AI, even among the ones that had gone through a "humanizer", so swapping words doesn't fix it, the clues they cited most were formulaic structure and lack of originality.

And the generic comes built in, in the experiment by [Doshi and Hauser (Science Advances, 2024)](https://www.science.org/doi/10.1126/sciadv.adn5290) people who wrote with GPT-4 ideas made stories rated as more original, but the stories ended up more similar to each other, each text gets better on its own and everyone converges to the same place, which is the place this reader is already tired of seeing.

I knew this could be solved in a structured way, so we ran more than 300 agents in a workflow (a Claude Code script that coordinates many agents in parallel) researching writing rules and tips, the result became a `research.md` with 211 links and about 14 thousand words, and from that research came the piece that changed my posts the most, the interview.

![Flow of the write-blog-post skill, from the post request to publishing, with the interview before the draft, and the lint, the judge and the humanizer in a correction loop, with each correction of mine saved in corrections.md](../../../assets/blog/escrever-post-com-ia-sem-cara-de-ia/fluxo-da-skill-en.svg)

## The skill interviews me before writing

When I ask for a post, the skill doesn't write anything yet, first it reads the sources (the repository, the tool's docs) to get the right numbers and command names, and then it analyzes the post I want to make, works out what is missing for each section of the outline to have something only I know and asks me questions about that, as many rounds as it needs, and the questions change from post to post, in a post about a tool I dropped it asks the reason and when it happened, in a tutorial it asks what broke along the way, and if nothing went wrong it doesn't ask me what bothers me just because the question exists.

It makes sense given what the reader looks for, in a study with 4,600 people ([Jakesch, Hancock and Naaman, PNAS 2023](https://arxiv.org/abs/2206.07271)) 40% of the reasons they gave for calling a text human were about content, like family and life experience, and Google has asked for the same thing since [December 2022](https://developers.google.com/search/blog/2022/12/google-raters-guidelines-e-e-a-t), when it added the E for Experience to E-E-A-T, so the detail only I know is exactly what no other text has.

But those people got about 50% right, same as guessing, and the same study shows AI can exploit those clues to look more human than a human, so the interview only works because the detail is true, the skill can't invent any, and if I don't know something it goes into the text as a doubt.

In my posts this changed the result more than any style rule, I answer by voice and my sentences go into the post the way I said them, the skill only fixes transcription errors ("Claude" turns into "Cloud" all the time), so most of the AI's work is putting together and ordering what I said.

## AI skips rules written in prose, so every rule has a test

I learned this at my company, when I implemented the AI trust pyramid (turning written rules into checks that run on their own, like lint and tests), because a rule in prose, the kind that lives in a `.md`, in a skill and so on, is a direction for the AI, and it can skip that direction if it wants, so some things you have to force.

People are measuring this, in [IFScale (Jaroslawicz et al., 2025)](https://arxiv.org/abs/2507.11538) with 500 instructions at once the best model followed 68% of them and dropped the rest without telling anyone, and even though my catalog has 75 rules and not 500, the problem is the same, I don't know which rule the AI dropped until I read the whole post looking for it.

In the plugin, each rule lives in a catalog with a bad example, a good example and the way it is tested, six of them are mine from the start, like no semicolons and colons only before a list, and each rule falls into one of three layers.

| Layer | How it runs | What it catches |
|---|---|---|
| Lint | 103 regexes, via a hook after every Write or Edit | semicolons, em dashes, "it's not X, it's Y" |
| Judge | 16 yes or no questions sent to `claude -p` | a title that doesn't state the conclusion, text that narrates instead of proving |
| Manual | `measure_voice.py` measures the text | first person, sentences chained by "and" versus "because" and "so" |

Prose linting already exists on documentation teams, GitLab runs [Vale](https://docs.gitlab.com/development/documentation/testing/vale/) (a prose linter, which checks text the way ESLint checks code) in CI and says to add a new rule as a warning until the existing text is fixed, and my baseline does something similar, it stores the violations the old posts already had and can only shrink, when I turned "no period in the middle of a paragraph" into a lint it found 318 cases in the 6 Portuguese posts that were already live, they stayed frozen there and a new post doesn't pass with that error.

## The judge catches what regex can't, but it also makes mistakes

Regex doesn't know whether the title states the conclusion or whether a section only narrates, so the judge (another Claude reading the post with the list of rules in hand) answers 16 yes or no questions, each with the excerpt that justifies the answer, and I distrust it because the [MT-Bench paper (Zheng et al., NeurIPS 2023)](https://arxiv.org/abs/2306.05685) showed AI judges preferring the longer answer and the one that appears first, and it showed the remedy too, with the right answer in hand GPT-4 accepted a wrong answer in 3 of 20 cases, against 14 of 20 without it, so each question of my judge comes with a good example and a bad one for each rule, but the models in that paper are from 2023 and I still don't have a number for how often my judge is wrong.

The lint and the judge run in a loop until they pass, and then the [humanizer](https://github.com/blader/humanizer) (a skill that looks for the tics of AI text) goes through twice only pointing out problems, without rewriting, because AI review loves to "polish" the text and remove exactly my way of writing, and after each pass the skill measures first person and rhythm again, and what disappeared comes back.

```
node writing-rules/scripts/cli.ts src/content/blog/pt/<slug>.md
node writing-rules/scripts/judge.ts src/content/blog/pt/<slug>.md
```

## The voice comes from my words, never from the published posts

It's the same vicious cycle as when you write an application with AI without any reinforcement, because the AI uses your prompt to do what you asked, but it pulls context from the repository, and your prompt will always be smaller than the code it pulls, so if the code is wrong it replicates the wrong thing thinking that's the standard.

This is measured in code, in [Dinh et al. (NeurIPS 2023)](https://arxiv.org/abs/2306.03438) a single bug in the context code dropped a model's accuracy from 54.9% to 3.1%, worse than with no context at all, and with posts it's the same, the published posts were drafted with AI and may have mistakes, so if the skill uses them as a voice reference, the AI starts repeating its own tics thinking that's my way of writing.

The voice comes, in this order, from my sentences in the interview, from a `profile.md` with the habits I confirmed, from text samples I wrote and from `corrections.md`, where each sentence I rewrite becomes a before and after pair (three corrections of the same kind become a rule in the catalog).

Samples help, but little, in a study with more than 400 real authors ([Wang et al., 2025](https://arxiv.org/abs/2509.14543)) GPT-4o imitating bloggers went from 8% to 19% on the authorship test with five examples from the author, more than doubled and still stayed low, so what holds the voice is the sentence I said in the interview, and since the samples and the corrections are still almost empty, I'm still improving the plugin, this will take time.

## How to use the plugin on your blog

I split it into four skills so each one is easy to use, because if I put everything in a single skill it would be too big, fill the AI's context and confuse it (in [Lost in the Middle](https://arxiv.org/abs/2307.03172) accuracy dropped more than 20% when the information was in the middle of a long context), and if you only want to write the post you don't need to load the republishing part.

- `write-blog-post` interviews, researches, writes, reviews and publishes the post in PT, EN and ES.
- `republish-blog-post` makes the carousel and the versions for LinkedIn, Instagram, TabNews, Dev.to, X and Bluesky.
- `write-like-human` uses the same process for any text that isn't a post (email, README, bio).
- `writing-rules` is the catalog, the lint and the judge.

I left Reddit out on purpose, almost no subreddit accepts what I try to post, most of them ban you for anything and call it AI slop (generic text made by AI) without even reading the post, the place is garbage, Hacker News I submit by hand, because it's just a link.

```
/plugin marketplace add J-Pster/pster-plugins
/plugin install blog-writing@pster-plugins
```

It needs Node 22.18 or newer, Python 3 and the `claude` CLI logged in (the judge calls `claude -p`), and by my numbers each post costs about 1 dollar, but since I use the Claude Code Ultra plan I don't even see that cost.

The plugin comes with my style and my platforms, so the right move is to fork it and swap the rule catalog and the networks for yours, and if you create a good rule, send a PR!

Until today nobody has told me that a post of mine is AI slop, and the feedback I got was good, with nobody mentioning AI, you can tell I use a bit of AI (but who doesn't these days?), and what matters is that the text has personality, but that's my experience, with no test behind it.

If you copy only one thing from here, copy the interview, because without the detail only you have no rule saves the post.
