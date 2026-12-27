# Guests maintenance

Guest facts and published reading links are maintained in [Open Context](https://github.com/sunyuzheng/lizheng-open-context). Read [the data flow](guest-data.md) for the source contract.

## Page behavior

`/guests` lists canonical profiles. `/guests/:slug` displays the selected featured programme, all associated programmes, social links and companion reading. Old slugs open the canonical profile.

The featured programme is an explicit editorial choice. Programmes are listed newest first, with their date and stored view count; dates use UTC. The catalog line is labelled 简介 and comes first, on the page, in its description and in its crawler HTML; introductions quoted from a programme follow, labelled 节目中的介绍 with that programme and year. Community resources are separate from programme counts. Historical programme introductions retain their context. Structured data uses Person for people and Thing for groups or virtual characters.

## Update and verify

1. Update and validate Open Context's catalog and release manifest, then push its main.
2. `.github/workflows/sync-guests.yml` regenerates the snapshot and pin from that release within half an hour, checks and builds them, and commits them to main; run it on demand from GitHub Actions to go sooner. A manual refresh (`guest-data.md`) remains for local work.
3. Vercel deploys the commit.
5. Verify the changed canonical pages, old links, featured programme, episode order, reading links and structured data on the live site.

Page code lives in `client/src/pages/Guests.tsx` and `GuestDetail.tsx`; shared selectors in `shared/guest-data.ts` and `guest-insights.ts`; static output in `scripts/prerender-guests.ts`. Generated snapshots are replaced by the sync command.

## Interview transcripts

`content/transcripts/youtube-<id>.json` is a reading copy of the public captions in Open Context (`corpus/dialogues`). Captions carry almost no punctuation, so `scripts/transcripts/punctuate.py` asks a local model which mark, if any, follows each caption line. The model never writes text, and the script stops if a letter differs from the captions. A conversation captioned in both languages yields a second file, `youtube-<id>.en.json`.

```sh
# After Open Context publishes captions for a new programme. Finished files whose captions have not changed are skipped.
uv run --no-project --with mlx-lm --with opencc-python-reimplemented python scripts/transcripts/punctuate.py \
  --context /absolute/path/to/open-context --out content/transcripts --scores /somewhere/outside/the/repo
```

It needs an Apple silicon Mac and about 3 GB of memory. The build does not run it: a programme without a file simply has no transcript page. To change how marks are chosen, edit `choose()` and rerun with `--retune`, which reuses the kept scores.

Some captions put a comma after nearly every phrase and hardly ever a full stop. `only_commas()` spots them, takes the commas off, and lets the model judge each of those places. What a caption file says to a player (speaker labels, `[music]`, `>>`) and a word the recogniser repeated dozens of times are left out on the page, in `heard()` in `text.ts`; the reading copy keeps them.

- `plan.ts` decides addresses, language and which clips point at a full recording. `text.ts` groups lines into turns and chapters. `page.ts` is the page.
- `links.ts` writes `shared/transcript-links.generated.ts`, which the guest pages read. The build and the half-hourly catalog sync both regenerate it, and the sync commits it.
- Addresses come from the guest's slug and the programme's date. If either changes after publication, add a redirect.
- Correct a caption in Open Context, then rerun the script. `text.ts` only fixes the programme's own name and removes two editor's notes.
- English editions live in `shared/english-guests.ts` (Jinjing Liang's in `shared/orca.ts`). A new one also needs its line in `client/src/lib/language-url.ts` and its route in `client/src/App.tsx`; `pnpm test:transcripts` fails when they disagree.

## Guest appearance archive

The creator page imports `shared/guest-appearances-snapshot.ts`, generated from Open Context's `catalog/guest-appearances.jsonl`. That catalog owns dates, shows, titles, links and formats. The website's guest directory consumes only the guest entities from the shared name table; external hosts remain in the upstream name table without acquiring guest pages here.

`shared/guest-appearances-pin.json` records the source path, upstream commit, manifest/catalog/snapshot hashes and row count. A local candidate explicitly uses `source_status: local-draft`; its commit identifies the base checkout, and `catalog_matches_manifest` records whether the in-progress catalog already matches that checkout's current manifest. Draft provenance is not an immutable release pin.

```sh
# Review a local candidate; add --apply to replace its generated snapshot and pin.
pnpm sync:guest-appearances --source-root /absolute/path/to/open-context --draft
# After the upstream release is approved and committed, omit --draft.
pnpm sync:guest-appearances --source-root /absolute/path/to/open-context --apply
# Or use an exact published commit and manifest hash.
pnpm sync:guest-appearances --commit COMMIT_SHA --manifest-sha256 MANIFEST_SHA256 --apply
# Build runs this offline integrity check; supply source arguments to also check the canonical projection.
pnpm sync:guest-appearances --check
```

An unchanged display payload produces the same snapshot bytes when its draft provenance is promoted to a committed release. The sync command defaults to dry-run and does not commit, push or deploy.

## Finding and citing interviews

- Profile spellings are selected from the pinned public catalog. Keep the display name and slug stable. A spelling marked 拼音 is a reading aid. The professional-name selector only returns a name if that exact alias remains on that person. Do not extrapolate from a slug, group or pseudonym.
- The original listening guide lives in one place. An editorial question or exercise may precede it. Keep the featured programme, historical introductions, outbound timestamps, old video fragments and language switch working. For an update to a previous interview, keep the date, source, attribution and disclosure with each claim. Distinguish a new recording from an edit of an older one.
- The chapter fragment uses the original video ID and start in seconds. A shared chapter always includes the canonical profile and the direct timestamp. Test a cold open, directory search, reload, clipboard denial and Back. Verify source dates and availability before promoting a link. Add topics only where the material supports a separate task for the reader. Include the original source and the link back in the reading registry.
- Read the fixed-action Guest Reading events in the existing analytics alongside the Search Console checks in seo-geo.md. Count copy only on successful clipboard writes, and a click to YouTube as a link click. Never send search text, clipboard text or an inferred playback duration. Separate independent editorial references from syndicated copies, name searches from questions, and changes on the guest page from changes on related pages.
