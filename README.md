# THE WORLD TODAY — 29 November 2026

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/yashlive2002-sudo/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/yashlive2002-sudo/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

Entry for the [make.fun](https://make.fun/bounty/news-image-20261129) bounty news-image-20261129.

A newspaper front page summing up the world's news of Sunday 29 November 2026: masthead, date, a lead story with three big numbers, a five-story grid, a six-line index and a footer.

- `news.json` — the day's stories
- `build.mjs` — renders `entry.png` (1024×1024, < 1 MiB) from `news.json` with headless Edge: `node build.mjs`
- `main.ts` — the entry: copies `entry.png` to `/output/entry.png` (deterministic)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
