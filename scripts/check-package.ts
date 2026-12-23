/**
 * check-package installs this package from Git at a full commit SHA, as a
 * consumer does, and uses it: it counts a few small texts on Node.js, Bun and
 * Deno, and the types compile without `skipLibCheck`. The source tests cannot
 * see a file that is missing from the install or a wrong `exports` path.
 *
 * Usage: `bun scripts/check-package.ts [owner/repo#sha]`. Without an argument,
 * it installs the last commit of this checkout, so commit your changes first.
 */
import { deepStrictEqual } from "node:assert/strict";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { runTool } from "./run-tool.ts";

/** VALUES and TYPES are every name the package must export. */
const VALUES = ["DEFAULT_WORDS_PER_MINUTE", "readingTime"];
const TYPES = ["ReadingTime", "ReadingTimeOptions"];

const repository = resolve(import.meta.dirname, "..");
const { name } = JSON.parse(
  readFileSync(join(repository, "package.json"), "utf8"),
) as { name: string };
const temporary = mkdtempSync(join(tmpdir(), "check-package-"));

/** installWith installs the target in a new project and returns its folder. */
function installWith(tool: "npm" | "bun", target: string): string {
  const project = join(temporary, tool);
  mkdirSync(project);
  writeFileSync(
    join(project, "package.json"),
    '{"private":true,"type":"module"}',
  );
  runTool(project, tool, ["install", target]);
  const source = join(repository, "scripts/package-probe.mjs");
  copyFileSync(source, join(project, "probe.mjs"));
  return project;
}

/** assertTypes compiles an import of every exported name, with strict settings. */
function assertTypes(project: string): void {
  writeFileSync(
    join(project, "types.ts"),
    `import type { ${[...VALUES, ...TYPES].join(", ")} } from "${name}";
import * as api from "${name}";
const options: api.ReadingTimeOptions = { wordsPerMinute: 200 };
export const time: api.ReadingTime = api.readingTime("one", options);
`,
  );
  const flags =
    "--noEmit --strict --module nodenext --target es2022 --lib es2022 --skipLibCheck false --ignoreConfig";
  const compiler = join(repository, "node_modules/typescript/bin/tsc");
  runTool(project, "node", [compiler, ...flags.split(" "), "types.ts"]);
  runTool(project, "deno", ["check", "types.ts"]);
}

function check(argument: string | undefined): void {
  const target =
    argument === undefined
      ? `git+${pathToFileURL(repository)}#${runTool(repository, "git", ["rev-parse", "HEAD"])}`
      : `github:${argument}`;
  const withNpm = installWith("npm", target);
  const withBun = installWith("bun", target);
  assertTypes(withNpm);

  const probe = ["probe.mjs", name];
  const expected = runTool(withNpm, "node", probe);
  const { exports } = JSON.parse(expected) as { exports: string[] };
  deepStrictEqual(exports, VALUES, "the package's exports changed");
  const seen: Record<string, string> = {
    bun: runTool(withBun, "bun", probe),
    deno: runTool(withNpm, "deno", ["run", ...probe]),
  };
  if (argument !== undefined) {
    // Deno can't install from Git, so its users import the file by URL.
    const url = `https://raw.githubusercontent.com/${argument.replace("#", "/")}/src/mod.js`;
    const flags = ["run", "--no-config", "--allow-import"];
    seen["deno (URL)"] = runTool(temporary, "deno", [
      ...flags,
      join(withNpm, "probe.mjs"),
      url,
    ]);
  }
  for (const [runtime, output] of Object.entries(seen)) {
    if (output === expected) continue;
    throw new Error(`${runtime} differs from node:\n${output}\n${expected}`);
  }
  console.log(expected);
  console.log(
    `${target}: the types compile, and node, ${Object.keys(seen).join(", ")} agree.`,
  );
}

try {
  check(process.argv[2]);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
