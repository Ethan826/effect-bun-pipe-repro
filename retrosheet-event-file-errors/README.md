# Retrosheet event file errata

This folder checks 59 suspected errors in Retrosheet's 2010–2019 and 2023 play-by-play event files. Each claim in `errata.json` names a game, event file, one-based line number, exact line text and kind of inconsistency. The prover verifies the line and game before checking the inconsistency from the event records themselves.

## Reproduce the report

Install [Bun](https://bun.sh/) and ensure `curl`, `unzip`, and either `shasum` or `sha256sum` are available. If cloning with submodules, use `git clone --recurse-submodules`, or initialize the submodule in an existing checkout with `git submodule update --init`. Install fourth-out's pinned dependencies with `cd fourth-out && bun install --frozen-lockfile && cd ..` if they are missing.

```sh
./download.sh
bun prove.ts
```

`download.sh` verifies the two archives against their pinned SHA-256 hashes before extracting them into `data/events/`. A changed hash stops the script because Retrosheet may have corrected its files. The prover prints the Markdown report and writes it to [report.md](report.md). It exits with status 1 and lists the failed claims if any cannot be established.

The synthetic tests and strict TypeScript check can be run with the existing fourth-out dependencies.

```sh
bun test
fourth-out/node_modules/.bin/tsc -p tsconfig.json
```

The folder pins the [fourth-out](https://github.com/Ethan826/fourth-out/tree/a2e65e9e589cd846306ecab2e3a8ed1a63f87250) submodule at commit `a2e65e9e589cd846306ecab2e3a8ed1a63f87250`. The prover imports its Retrosheet pitch decoder, pitch vocabulary and count transitions directly. No additional npm dependencies are required.

## Claim kinds

| Kind | Evidence required |
| --- | --- |
| `walkWithoutFourBalls` | A walk with fewer than four balls in the recorded pitch string, excluding an automatic intentional walk. |
| `pitchAfterPlateAppearanceEnded` | A recorded pitch follows the pitch that produced the fourth ball or third strike. |
| `strikeoutWithoutThreeStrikes` | A strikeout event with fewer than three strikes in the pitch string. Ordinary fouls stop adding strikes at two. A foul bunt can add strike three. |
| `countFieldDisagreesWithPitches` | The two digits in the count field disagree with the count obtained from pitches before the final recorded pitch. |
| `strikeoutOnBuntFoulEndsInPlay` | A `K/BF` event whose last pitch is `X` (ball in play). |
| `pitchLettersRewritten` | The previous play of the same plate appearance has pitch letters that are not a prefix of the current pitch letters after removing every character outside `A`–`Z` from both strings. |
| `pitchMarkersRewritten` | The pitch letters agree as a prefix within the same plate appearance, but the earlier pitch string is not a prefix of the later one after removing dots. A pickoff digit, `>`, `*` or another marker was dropped, added or moved. |
| `reentry` | A substitution brings back a player previously replaced in the same team's lineup, contrary to OBR rule 5.10(d). |
| `doubleSwitchSplitByPitches` | An `NP` play adds pitches between fielding-team substitutions while the lineup records leave a fielding position vacant or assign multiple players to it. |

Unknown pitches prevent an exact count. Runner-only plays and `NP` records can continue a plate appearance, even through a pinch hitter. The proof quotes both pitch strings for a rewrite, the applicable substitution records for a reentry, and the lineup assignments for a split double switch. The report establishes the specified inconsistencies in the recorded lines. The intended corrections need to be determined from other evidence.

## Retrosheet notice

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at 20 Sunset Rd., Newark, DE 19711.
