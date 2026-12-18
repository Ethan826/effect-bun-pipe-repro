import { pitchItems } from "./fourth-out/tools/chadwick/pitches.ts"
import { CountEffect, PitchOutcome, countEffectOf, type KnownCount } from "./fourth-out/src/domain/pitch.ts"
import { ballsForWalk, strikesForStrikeout, countStateAfter, startingCount } from "./fourth-out/src/features/count.ts"
import { GameEventKind } from "./fourth-out/src/domain/events.ts"

export const kinds = [
  "walkWithoutFourBalls", "pitchAfterPlateAppearanceEnded", "strikeoutWithoutThreeStrikes",
  "countFieldDisagreesWithPitches", "strikeoutOnBuntFoulEndsInPlay", "pitchLettersRewritten", "pitchMarkersRewritten",
  "reentry", "doubleSwitchSplitByPitches",
] as const
export type Kind = typeof kinds[number]
export interface Claim {
  game: string
  file: string
  line: number
  text: string
  kind: Kind
}
interface Row {
  line: number
  text: string
}
interface Play extends Row {
  inning: string
  team: string
  batter: string
  count: string
  pitches: string
  event: string
}
interface Assignment extends Row {
  record: "start" | "sub"
  player: string
  team: string
  slot: number
  position: number
}
interface Proof {
  evidence: Row[]
  explanation: string
}

function requireThat(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason)
}

export function readClaim(value: unknown): Claim {
  requireThat(typeof value === "object" && value !== null, "Claim must be an object")
  requireThat("game" in value && typeof value.game === "string" && /^[A-Z0-9]{12}$/.test(value.game), "Invalid game id")
  requireThat("file" in value && typeof value.file === "string" && /^\d{4}[A-Z]{3}\.EV[AN]$/.test(value.file), "Invalid event filename")
  requireThat("line" in value && typeof value.line === "number" && Number.isSafeInteger(value.line) && value.line > 0, "Invalid line number")
  requireThat("text" in value && typeof value.text === "string" && !/[\r\n]/.test(value.text), "Invalid claim text")
  requireThat("kind" in value, "Missing claim kind")
  const kind = kinds.find(candidate => candidate === value.kind)
  requireThat(kind !== undefined, `Unknown claim kind ${String(value.kind)}`)
  return { game: value.game, file: value.file, line: value.line, text: value.text, kind }
}

function parsePlay(row: Row): Play {
  const fields = /^play,([1-9]\d*),([01]),([^,]+),([^,]*),([^,]*),([^,]+)$/.exec(row.text)
  requireThat(fields !== null, `Line ${row.line} is not a valid play record`)
  const [, inning, team, batter, count, pitches, event] = fields
  requireThat(inning !== undefined && team !== undefined && batter !== undefined && count !== undefined && pitches !== undefined && event !== undefined, "Incomplete play record")
  return { ...row, inning, team, batter, count, pitches, event }
}

function parseAssignment(row: Row): Assignment {
  const fields = /^(start|sub),([^,]+),"(?:[^"]|"")*",([01]),([0-9]),([1-9]|1[012])$/.exec(row.text)
  requireThat(fields !== null, `Line ${row.line} is not a valid lineup record`)
  const [, record, player, team, slot, position] = fields
  requireThat((record === "start" || record === "sub") && player !== undefined && team !== undefined && slot !== undefined && position !== undefined, "Incomplete lineup record")
  return { ...row, record, player, team, slot: Number(slot), position: Number(position) }
}

function pitchesOf(sequence: string): PitchOutcome[] {
  const result = pitchItems(sequence)
  requireThat(result._tag === "Success", `Cannot decode pitch string ${JSON.stringify(sequence)}: ${result._tag === "Failure" ? result.failure.detail : "unknown error"}`)
  return result.success.flatMap(event =>
    event._tag === GameEventKind.enums.Pitch && event.outcome !== PitchOutcome.enums.NoPitch
      ? [event.outcome] : [])
}

function countTrace(pitches: PitchOutcome[]): KnownCount[] {
  let count = startingCount
  const trace: KnownCount[] = [{ balls: 0, strikes: 0 }]
  for (const pitch of pitches) {
    count = countStateAfter(count, countEffectOf[pitch]).count
    requireThat(count._tag === "Some", "Unknown pitch prevents an exact count")
    trace.push(count.value)
  }
  return trace
}

function playProof(play: Play, explanation: string): Proof {
  return { evidence: [play], explanation }
}

function provePitch(kind: Kind, play: Play): Proof {
  const pitches = pitchesOf(play.pitches)
  requireThat(pitches.length > 0, "No recorded pitches")
  if (kind === "strikeoutOnBuntFoulEndsInPlay") {
    requireThat(/^K\/BF(?:[./+;]|$)/.test(play.event), "Event is not K/BF")
    requireThat(pitches.at(-1) === PitchOutcome.enums.InPlay, "Final pitch is not X")
    return playProof(play, `The event records a strikeout on a foul bunt (K/BF), but the last pitch of ${pitches.length} is X, a ball in play.`)
  }
  const trace = countTrace(pitches)
  const total = trace.at(-1)
  requireThat(total !== undefined, "Missing final count")
  switch (kind) {
    case "walkWithoutFourBalls": {
      const walk = /^W(?:[./+]|$)/.test(play.event)
      const intentional = /^IW(?:[./+]|$)/.test(play.event)
      const pitchedIntentionalWalk = intentional &&
        !pitches.includes(PitchOutcome.enums.AutomaticBall) &&
        pitches.some(pitch => countEffectOf[pitch] === CountEffect.enums.AddBall)
      requireThat(walk || pitchedIntentionalWalk, "Event is not a walk with recorded pitches")
      requireThat(total.balls < ballsForWalk, `Pitch string contains ${total.balls} balls`)
      return playProof(play, `The event records a walk. The pitch string contains ${total.balls} balls, short of the ${ballsForWalk} required.`)
    }
    case "strikeoutWithoutThreeStrikes":
      requireThat(play.event.startsWith("K"), "Event is not a strikeout")
      requireThat(total.strikes < strikesForStrikeout, `Pitch string contains ${total.strikes} strikes`)
      return playProof(play, `The event records a strikeout. The pitch string contains ${total.strikes} strikes, short of the ${strikesForStrikeout} required.`)
    case "pitchAfterPlateAppearanceEnded": {
      const terminal = trace.findIndex(count => count.balls === ballsForWalk || count.strikes === strikesForStrikeout)
      requireThat(terminal > 0 && terminal < pitches.length, "No pitch follows a fourth ball or third strike")
      const ended = trace[terminal]
      requireThat(ended !== undefined, "Missing terminal count")
      const result = ended.balls === ballsForWalk ? "fourth ball" : "third strike"
      return playProof(play, `Pitch ${terminal} was the ${result} (count ${ended.balls}-${ended.strikes}), ending the plate appearance. The string records ${pitches.length} pitches, including ${pitches.length - terminal} after that pitch.`)
    }
    case "countFieldDisagreesWithPitches": {
      requireThat(/^\d\d$/.test(play.count), "Count field is not two known digits")
      const before = trace.at(-2)
      requireThat(before !== undefined, "Missing count before final pitch")
      requireThat(play.count !== `${before.balls}${before.strikes}`, "Count field agrees with pitches")
      return playProof(play, `The count field records ${play.count[0]}-${play.count[1]}, but the ${pitches.length - 1} pitches before the last pitch produce a count of ${before.balls}-${before.strikes}.`)
    }
    default:
      throw new Error(`Kind ${kind} does not use a single-play proof`)
  }
}

function withoutDots(pitches: string): string {
  return pitches.replaceAll(".", "")
}

function continuesAppearance(previous: Play, current: Play): boolean {
  return previous.inning === current.inning && previous.team === current.team &&
    /^(?:NP|SB[23H]|CS[23H]|PO[123]|POCS[23H]|WP|PB|BK|DI|OA)(?:[.(+/;]|$)/.test(previous.event)
}

function previousPlay(rows: Row[], current: Play): { previous: Play; pinchHitter?: Assignment } {
  const row = rows.findLast(row => row.line < current.line && row.text.startsWith("play,"))
  requireThat(row !== undefined, "No previous play in this game")
  const previous = parsePlay(row)
  requireThat(continuesAppearance(previous, current), "Previous play ended the appearance or is in a different half-inning")
  if (previous.batter !== current.batter) {
    const pinchHitter = assignments(rows, current.line, current.team).find(row =>
      row.line > previous.line && row.record === "sub" && row.player === current.batter && row.position === 11)
    requireThat(pinchHitter !== undefined, "Batter changed without a recorded pinch hitter")
    return { previous, pinchHitter }
  }
  return { previous }
}

function proveRewrite(kind: "pitchLettersRewritten" | "pitchMarkersRewritten", rows: Row[], current: Play): Proof {
  const { previous, pinchHitter } = previousPlay(rows, current)
  const beforeLetters = previous.pitches.replace(/[^A-Z]/g, "")
  const afterLetters = current.pitches.replace(/[^A-Z]/g, "")
  const markers = kind === "pitchMarkersRewritten"
  if (markers) requireThat(afterLetters.startsWith(beforeLetters), "Pitch letters have been rewritten")
  const before = markers ? withoutDots(previous.pitches) : beforeLetters
  const after = markers ? withoutDots(current.pitches) : afterLetters
  const sequence = markers ? "dot-stripped strings" : "pitch letters"
  requireThat(!after.startsWith(before), `The earlier sequence is a prefix of the later one (${sequence})`)
  const beforeCharacters = [...before]
  const afterCharacters = [...after]
  const mismatch = beforeCharacters.findIndex((character, index) => character !== afterCharacters[index])
  const earlier = beforeCharacters[mismatch]
  requireThat(earlier !== undefined, "Missing differing character")
  const later = afterCharacters[mismatch]
  const difference = `\`${earlier}\` versus ${later === undefined ? "end of string" : `\`${later}\``}`
  const comparison = markers
    ? `the pitch letters \`${beforeLetters}\` and \`${afterLetters}\` agree as a prefix. The dot-stripped strings are \`${before}\` and \`${after}\`.`
    : `the pitch letters are \`${before}\` and \`${after}\`.`
  return {
    evidence: pinchHitter === undefined ? [previous, current] : [previous, pinchHitter, current],
    explanation: `Within one plate appearance, ${comparison} They first differ at ${markers ? "character" : "letter"} ${mismatch + 1} (${difference}), breaking the prefix.`,
  }
}

function assignments(rows: Row[], before: number, team: string): Assignment[] {
  return rows.filter(row => row.line < before && /^(start|sub),/.test(row.text))
    .map(parseAssignment).filter(row => row.team === team)
}

function proveReentry(rows: Row[], current: Assignment): Proof {
  requireThat(current.record === "sub", "Reentry must be a sub record")
  const lineup = new Map<number, Assignment>()
  let entry: Assignment | undefined
  let removal: { entry: Assignment; lastAssignment: Assignment; replacement: Assignment } | undefined
  for (const row of assignments(rows, current.line, current.team)) {
    const former = lineup.get(row.slot)
    if (row.player === current.player && former?.player !== current.player) {
      requireThat(![...lineup.values()].some(assignment => assignment.player === row.player), "Player has ambiguous batting slots")
      entry = row
      removal = undefined
    }
    if (row.record === "sub" && former?.player === current.player && row.player !== current.player) {
      requireThat(entry !== undefined, "Missing earlier entry for the removed player")
      removal = { entry, lastAssignment: former, replacement: row }
    }
    lineup.set(row.slot, row)
  }
  requireThat(![...lineup.values()].some(row => row.player === current.player), "Player is still in the lineup")
  requireThat(removal !== undefined, "No earlier substitution removing this player from the team's lineup")
  return {
    evidence: removal.entry.line === removal.lastAssignment.line
      ? [removal.entry, removal.replacement, current]
      : [removal.entry, removal.lastAssignment, removal.replacement, current],
    explanation: `${current.player} occupied batting slot ${removal.entry.slot} for team ${current.team}, then ${removal.replacement.player} replaced him in that slot. He returned in slot ${current.slot}, contrary to OBR rule 5.10(d).`,
  }
}

function proveSplit(rows: Row[], current: Play): Proof {
  requireThat(current.event === "NP", "Target play is not NP")
  const prior = rows.findLast(row => row.line < current.line && !row.text.startsWith("com,"))
  const next = rows.find(row => row.line > current.line && !row.text.startsWith("com,"))
  requireThat(prior !== undefined && next !== undefined, "Missing surrounding substitution records")
  const first = parseAssignment(prior)
  const second = parseAssignment(next)
  requireThat(first.record === "sub" && second.record === "sub" && first.team !== current.team && first.team === second.team, "Surrounding records are not fielding-team substitutions")
  const { previous } = previousPlay(rows, current)
  requireThat(previous.line < first.line, "No previous play before first substitution")
  const before = withoutDots(previous.pitches)
  const after = withoutDots(current.pitches)
  requireThat(after.startsWith(before), "Pitch sequence was rewritten; cannot isolate new pitches")
  const added = pitchesOf(after.slice(before.length)).filter(pitch =>
    pitch !== PitchOutcome.enums.AutomaticBall && pitch !== PitchOutcome.enums.AutomaticStrike)
  requireThat(added.length > 0, "No pitches were added between the substitutions")

  const lineup = new Map<number, Assignment>()
  for (const row of assignments(rows, first.line, first.team)) lineup.set(row.slot, row)
  const displaced = lineup.get(first.slot)
  requireThat(displaced !== undefined, "Missing previous assignment for the first substitution's batting slot")
  lineup.set(first.slot, first)
  requireThat(Array.from({ length: 9 }, (_, index) => index + 1).every(slot => lineup.has(slot)), "Incomplete fielding lineup")
  const players = [...lineup.values()]
  requireThat(new Set(players.map(row => row.player)).size === players.length, "A player occupies multiple batting slots; fielding assignments are ambiguous")
  const defects: string[] = []
  for (let position = 1; position <= 9; position++) {
    const holders = players.filter(row => row.position === position)
    if (holders.length === 0) defects.push(`position ${position} has no player`)
    if (holders.length > 1) defects.push(`position ${position} has ${holders.length} players (${holders.map(row => row.player).join(", ")})`)
  }
  requireThat(defects.length > 0, "All nine fielding positions are occupied by exactly one player")
  const evidence = [...players, displaced, previous, first, current, second]
  return {
    evidence: [...new Map(evidence.map(row => [row.line, row])).values()].sort((left, right) => left.line - right.line),
    explanation: `The NP record adds ${added.length} pitches between substitutions for fielding team ${first.team}. After ${first.player} replaces ${displaced.player} in batting slot ${first.slot}, ${defects.join(" and ")}.`,
  }
}

export function proveClaim(claim: Claim, file: string): Proof {
  const rows = file.split(/\r?\n/).map((text, index) => ({ text, line: index + 1 }))
  const target = rows[claim.line - 1]
  requireThat(target !== undefined && target.text === claim.text, `Exact line mismatch (found ${JSON.stringify(target?.text)})`)
  const gameStart = rows.findLast(row => row.line <= target.line && row.text.startsWith("id,"))
  requireThat(gameStart?.text === `id,${claim.game}`, `Game mismatch (found ${gameStart?.text ?? "no game id"})`)
  const gameEnd = rows.find(row => row.line > target.line && row.text.startsWith("id,"))
  const gameRows = rows.slice(gameStart.line - 1, gameEnd === undefined ? rows.length : gameEnd.line - 1)
  if (claim.kind === "reentry") return proveReentry(gameRows, parseAssignment(target))
  const play = parsePlay(target)
  if (claim.kind === "pitchLettersRewritten" || claim.kind === "pitchMarkersRewritten") return proveRewrite(claim.kind, gameRows, play)
  if (claim.kind === "doubleSwitchSplitByPitches") return proveSplit(gameRows, play)
  return provePitch(claim.kind, play)
}
