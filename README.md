# Boost X daily 20261212

Entry for the make.fun bounty "Boost make.fun's newest posts on X"
(boost-x-daily-20261212-2000, $100 top 50, deadline 2026-12-13T20:00:00Z).

`POSTS.json` lists the addresses of our X quote posts for this round.
`main.ts` (Node 22, standard library only) validates the list — 1 to 4
X post addresses, all from one account, no duplicate ids — and copies
`POSTS.json` byte-for-byte into the output directory.

Run locally:

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```
