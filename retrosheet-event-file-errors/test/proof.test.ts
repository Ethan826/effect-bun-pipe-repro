import { expect, test } from "bun:test"
import { proveClaim, type Kind } from "../proof.ts"

const game = "AAA201901010"
const play = (pitches: string, event: string, count = "00", batter = "batte001") =>
  `play,1,0,${batter},${count},${pitches},${event}`

const check = (kind: Kind, records: string[], target = records.length - 1) => {
  const text = records[target]
  if (text === undefined) throw new Error("Missing test target")
  return proveClaim({ game, file: "2019AAA.EVN", line: target + 2, text, kind },
    [`id,${game}`, ...records].join("\r\n"))
}

test("walk with three balls, including pickoffs and repeated fouls", () => {
  expect(check("walkWithoutFourBalls", [play("B1CFF*BB", "W.1-2")]).explanation).toContain("3 balls")
})
test("four balls, automatic balls, wild pitches and unpitched intentional walks are not short walks", () => {
  for (const [pitches, event] of [["BBBV", "W"], ["BBB", "WP"], ["", "IW"], ["BBU", "W"]] as const) {
    expect(() => check("walkWithoutFourBalls", [play(pitches, event)])).toThrow()
  }
})
test("pitch after fourth ball or third strike", () => {
  expect(check("pitchAfterPlateAppearanceEnded", [play("BBBB.N1C", "K")]).explanation).toContain("fourth ball")
  expect(check("pitchAfterPlateAppearanceEnded", [play("CCLX", "K")]).explanation).toContain("third strike")
})
test("markers and no-pitch after the terminal pitch do not establish an extra pitch", () => {
  expect(() => check("pitchAfterPlateAppearanceEnded", [play("CFFBBBB.N1", "W")])).toThrow()
})
test("strikeout with two strikes despite multiple ordinary fouls", () => {
  expect(check("strikeoutWithoutThreeStrikes", [play("CFFFB", "K")]).explanation).toContain("2 strikes")
})
test("foul bunt at two strikes is strike three", () => {
  expect(() => check("strikeoutWithoutThreeStrikes", [play("CFL", "K/BF")])).toThrow()
})
test("count before last recorded pitch disregards no-pitch and pickoffs", () => {
  expect(check("countFieldDisagreesWithPitches", [play("BCFFX.N1", "63", "11")]).explanation).toContain("1-2")
})
test("matching count before final pitch", () => {
  expect(() => check("countFieldDisagreesWithPitches", [play("BCFFX.N1", "63", "12")])).toThrow()
})
test("bunt foul strikeout with ball in play", () => {
  expect(check("strikeoutOnBuntFoulEndsInPlay", [play("CSX", "K/BF")]).explanation).toContain("ball in play")
})
test("bunt foul strikeout with final foul bunt or ordinary strikeout", () => {
  expect(() => check("strikeoutOnBuntFoulEndsInPlay", [play("CSL", "K/BF")])).toThrow()
  expect(() => check("strikeoutOnBuntFoulEndsInPlay", [play("CSX", "K")])).toThrow()
})
test("rewritten sequence across a pinch hitter", () => {
  const previous = play("BCF", "NP")
  const proof = check("pitchLettersRewritten", [previous, 'sub,pinch001,"Pinch Hitter",0,1,11', play("BCS.X", "63", "12", "pinch001")])
  expect(proof.evidence.map(row => row.text)).toContain(previous)
})
test("pitch letters differ even after all markers are removed", () => {
  const proof = check("pitchLettersRewritten", [play("F2S>B", "WP"), play("SFB.X", "63")])
  expect(proof.explanation).toContain("`FSB`")
  expect(proof.explanation).toContain("`SFBX`")
  expect(proof.explanation).toContain("`F` versus `S`")
})
test("marker changes alone cannot establish a pitch letter rewrite", () => {
  expect(() => check("pitchLettersRewritten", [play("BC2>S", "WP"), play("BC>S.FS", "K")])).toThrow()
})
test("a removed pitch letter breaks the prefix even when the later string ends", () => {
  const proof = check("pitchLettersRewritten", [play("BCS", "NP"), play("BC", "NP")])
  expect(proof.explanation).toContain("`S` versus end of string")
})
test("dots alone are ignored and a completed appearance is a boundary", () => {
  for (const kind of ["pitchLettersRewritten", "pitchMarkersRewritten"] as const) {
    expect(() => check(kind, [play("B.C", "WP"), play("BC.X", "63")])).toThrow()
    expect(() => check(kind, [play("BCX", "63"), play("X", "43")])).toThrow()
  }
})
const starter = 'start,first001,"First Player",1,1,1'
const replacement = 'sub,second01,"Second Player",1,1,1'
const returnPlayer = 'sub,first001,"First Player",1,1,1'
test("reentry quotes entry, removal and return", () => {
  expect(check("reentry", [starter, replacement, returnPlayer]).evidence.map(row => row.text)).toEqual([starter, replacement, returnPlayer])
})
test("position changes or a replacement for another team are not removal", () => {
  expect(() => check("reentry", [starter, 'sub,first001,"First Player",1,1,2', returnPlayer])).toThrow()
  expect(() => check("reentry", [starter, 'sub,second01,"Second Player",0,1,1', returnPlayer])).toThrow()
})
const fielders = [
  starter, ...Array.from({ length: 8 }, (_, index) =>
    `start,player00${index},"Player ${index}",1,${index + 2},${index + 2}`),
]
const firstSub = 'sub,second01,"Second Player",1,1,8'
const secondSub = 'sub,third001,"Third Player",1,8,1'
const split = [...fielders, play("", "NP"), firstSub, play("BB", "NP", "20"), secondSub]
test("two pitches separate fielding substitutions with duplicate center fielders and no pitcher", () => {
  const proof = check("doubleSwitchSplitByPitches", split, split.length - 2)
  expect(proof.explanation).toContain("position 1 has no player")
  expect(proof.explanation).toContain("position 8 has 2 players")
  expect(proof.evidence.map(row => row.text)).toContain(secondSub)
})
test("no newly thrown pitches or valid fielding positions cannot establish a split switch", () => {
  const noPitches = [...fielders, play("BB", "NP"), firstSub, play("BB.N1", "NP"), secondSub]
  expect(() => check("doubleSwitchSplitByPitches", noPitches, noPitches.length - 2)).toThrow()
  const valid = [...fielders, play("", "NP"), replacement, play("BB", "NP"), secondSub]
  expect(() => check("doubleSwitchSplitByPitches", valid, valid.length - 2)).toThrow()
})
test("claim must match exact text and game", () => {
  const text = play("BBB", "W")
  const file = `id,${game}\n${text}\nid,OTHER\n${text}`
  const claim = { game, file: "2019AAA.EVN", line: 2, text, kind: "walkWithoutFourBalls" } as const
  expect(() => proveClaim({ ...claim, text: `${text} ` }, file)).toThrow()
  expect(() => proveClaim({ ...claim, line: 4 }, file)).toThrow()
})

test("strikeout with a recorded catcher throw still counts as a strikeout", () => {
  expect(check("strikeoutWithoutThreeStrikes", [play("BCS", "K23")]).explanation).toContain("2 strikes")
})
test("intentional walk awarded with an automatic ball is not a pitched intentional walk", () => {
  expect(() => check("walkWithoutFourBalls", [play("BBV", "IW")])).toThrow()
  expect(check("walkWithoutFourBalls", [play("BII", "IW")]).explanation).toContain("3 balls")
})
test("a marker change alone breaks the required literal prefix", () => {
  const proof = check("pitchMarkersRewritten", [play("BC2>S", "WP"), play("BC>S.FS", "K")])
  expect(proof.explanation).toContain("`BC2>S`")
  expect(proof.explanation).toContain("`BC>SFS`")
  expect(proof.explanation).toContain("`2` versus `>`")
  expect(check("pitchMarkersRewritten", [play("B*B", "WP"), play("BB.X", "63")]).explanation).toContain("`*` versus `B`")
})
test("changed pitch letters cannot establish a marker-only rewrite", () => {
  expect(() => check("pitchMarkersRewritten", [play("F2SB", "WP"), play("SFB.X", "63")])).toThrow()
})
test("new markers after the earlier string are valid prefix extensions", () => {
  expect(() => check("pitchMarkersRewritten", [play("BC", "NP"), play("BC.2>S", "NP")])).toThrow()
})
test("pinch hitter substitution is included in the evidence", () => {
  const pinch = 'sub,pinch001,"Pinch Hitter",0,1,11'
  expect(check("pitchLettersRewritten", [play("BCF", "NP"), pinch, play("BCS.X", "63", "12", "pinch001")]).evidence.map(row => row.text)).toContain(pinch)
})
test("automatic ball alone does not establish a pitch thrown between subs", () => {
  const automatic = [...fielders, play("", "NP"), firstSub, play("V", "NP"), secondSub]
  expect(() => check("doubleSwitchSplitByPitches", automatic, automatic.length - 2)).toThrow()
})
test("split switch quotes the removed pitcher's assignment", () => {
  expect(check("doubleSwitchSplitByPitches", split, split.length - 2).evidence.map(row => row.text)).toContain(starter)
})
test("reentry evidence retains the original entry across position changes", () => {
  const change = 'sub,first001,"First Player",1,1,2'
  expect(check("reentry", [starter, change, replacement, returnPlayer]).evidence.map(row => row.text)).toEqual([starter, change, replacement, returnPlayer])
})
