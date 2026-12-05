// Running commands and printing progress, for the build steps.

import { spawnSync } from "node:child_process";
import path from "node:path";

/** Prints a step title. */
export function log(message) {
  console.log(`\x1b[35m==>\x1b[0m ${message}`);
}

/**
 * Runs a program and waits for it; its output goes to the terminal. Throws if it fails.
 * No shell is involved, so arguments are passed as they are.
 *
 * @param {string} program
 * @param {string[]} args
 * @param {{ cwd?: string, quiet?: boolean }} [options] quiet: capture the output and return it
 * @returns {string} the trimmed output when quiet, else ""
 */
export function run(program, args, { cwd, quiet = false } = {}) {
  const result = spawnSync(program, args, {
    cwd,
    encoding: "utf8",
    stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = quiet ? `\n${result.stderr}` : "";
    throw new Error(`${program} ${args.join(" ")} failed (exit ${result.status})${detail}`);
  }
  return quiet ? result.stdout.trim() : "";
}

/** Runs git. */
export const git = (args, options) => run("git", args, options);

/**
 * Runs npm. Under `npm run`, npm gives the path of its own script in npm_execpath, which
 * runs with this Node; otherwise npm is called by name (npm.cmd on Windows).
 */
export function npm(args, options) {
  const npmScript = process.env.npm_execpath;
  if (npmScript && path.basename(npmScript).startsWith("npm")) {
    return run(process.execPath, [npmScript, ...args], options);
  }
  return process.platform === "win32"
    ? run("cmd.exe", ["/d", "/s", "/c", "npm", ...args], options)
    : run("npm", args, options);
}

/** Runs the Quartz command line of the checkout in `quartzDir`, like `npx quartz`. */
export function quartz(quartzDir, args) {
  return run(process.execPath, [path.join(quartzDir, "quartz", "bootstrap-cli.mjs"), ...args], {
    cwd: quartzDir,
  });
}
