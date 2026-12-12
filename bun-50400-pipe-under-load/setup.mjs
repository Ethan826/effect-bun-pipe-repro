// Builds the two patched copies of effect that run.mjs compares against
// the published one: "cached-len" (args.length read once) and "switch"
// (effect 4.1.7's unrolled pipeArguments). Run once after `bun install`.
import { cpSync, readFileSync, writeFileSync } from "node:fs"
const shipped = `export const pipeArguments = (self, args) => {
  let ret = self;
  for (let i = 0; i < args.length; i++) ret = args[i](ret);
  return ret;
};`
const variants = {
  "cached-len": `export const pipeArguments = (self, args) => {
  let ret = self;
  for (let i = 0, len = args.length; i < len; i++) ret = args[i](ret);
  return ret;
};`,
  switch: `export const pipeArguments = (self, args) => {
  switch (args.length) {
    case 0: return self;
    case 1: return args[0](self);
    case 2: return args[1](args[0](self));
    case 3: return args[2](args[1](args[0](self)));
    case 4: return args[3](args[2](args[1](args[0](self))));
    case 5: return args[4](args[3](args[2](args[1](args[0](self)))));
    case 6: return args[5](args[4](args[3](args[2](args[1](args[0](self))))));
    case 7: return args[6](args[5](args[4](args[3](args[2](args[1](args[0](self)))))));
    case 8: return args[7](args[6](args[5](args[4](args[3](args[2](args[1](args[0](self))))))));
    case 9: return args[8](args[7](args[6](args[5](args[4](args[3](args[2](args[1](args[0](self)))))))));
    default: { let ret = self; for (let i = 0, len = args.length; i < len; i++) ret = args[i](ret); return ret; }
  }
};`,
}
const source = readFileSync("node_modules/effect/dist/Pipeable.js", "utf8")
if (!source.includes(shipped)) throw new Error("node_modules/effect is not 4.2.0's pipeArguments")
const repro = readFileSync("repro.mjs", "utf8")
for (const [name, body] of Object.entries(variants)) {
  cpSync("node_modules/effect", `variants/${name}/effect`, { recursive: true })
  writeFileSync(`variants/${name}/effect/dist/Pipeable.js`, source.replace(shipped, body))
  writeFileSync(`repro-${name}.mjs`, repro.replaceAll('from "effect"', `from "./variants/${name}/effect/dist/index.js"`))
}
console.log("built variants:", Object.keys(variants).join(", "))
