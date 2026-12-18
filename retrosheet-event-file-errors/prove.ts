import { proveClaim, readClaim } from "./proof.ts"

const notice = "The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at 20 Sunset Rd., Newark, DE 19711."
const root = import.meta.dir
const input: unknown = JSON.parse(await Bun.file(`${root}/errata.json`).text())
if (!Array.isArray(input) || input.length === 0) throw new Error("errata.json must contain a nonempty array of claims")

const claims: readonly unknown[] = input
const sections: string[] = []
const failures: string[] = []
const files = new Map<string, string>()
for (const [index, raw] of claims.entries()) {
  let label = `Claim ${index + 1}`
  try {
    const claim = readClaim(raw)
    label = `${claim.game} — ${claim.file}:${claim.line} (${claim.kind})`
    let file = files.get(claim.file)
    if (file === undefined) {
      file = await Bun.file(`${root}/data/events/${claim.file}`).text()
      files.set(claim.file, file)
    }
    const proof = proveClaim(claim, file)
    const quotes = proof.evidence.map(row => `> Line ${row.line}: \`${row.text}\``).join("\n>\n")
    sections.push(`## ${label}\n\n${quotes}\n\n${proof.explanation}`)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    failures.push(`${label}: ${reason}`)
    sections.push(`## FAILED — ${label}\n\n${reason}`)
  }
}

const summary = `${claims.length - failures.length} of ${claims.length} claims proved. ${failures.length} failed.`
const report = [
  "# Retrosheet event file errata",
  summary,
  "The claims below are checked against the pinned event archives using the pitch vocabulary and count rules from fourth-out. See the [reproduction instructions](README.md).",
  ...sections,
  ...(failures.length > 0 ? ["## Failed claims\n\n" + failures.map(failure => `- ${failure}`).join("\n")] : []),
  notice,
].join("\n\n") + "\n"
await Bun.write(`${root}/report.md`, report)
console.log(report)
if (failures.length > 0) process.exitCode = 1
