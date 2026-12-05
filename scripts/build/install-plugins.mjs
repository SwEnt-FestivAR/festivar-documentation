// Step 5: link this repository's own Quartz plugins (plugins/) into the checkout.
//
// Quartz links a local plugin into .quartz/plugins/ itself, with a symbolic link that
// Windows refuses without extra rights. A directory junction needs none, so the links are
// made here first (a junction on Windows, a symbolic link elsewhere), then Quartz installs
// and pins every plugin of the config. The default plugins ship with Quartz as npm
// packages, already installed by `npm ci`.

import { existsSync, lstatSync, mkdirSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { log, quartz } from "./run.mjs";

/**
 * @param {string} root this repository
 * @param {string} quartzDir the Quartz checkout
 */
export function installPlugins(root, quartzDir) {
  log("Installing site plugins");
  const source = path.join(root, "plugins");
  const target = path.join(quartzDir, ".quartz", "plugins");
  mkdirSync(target, { recursive: true });
  for (const name of existsSync(source) ? readdirSync(source) : []) {
    const link = path.join(target, name);
    if (existsSync(link) || isBrokenLink(link)) rmSync(link, { recursive: true, force: true });
    symlinkSync(path.join(source, name), link, process.platform === "win32" ? "junction" : "dir");
  }
  quartz(quartzDir, ["plugin", "install", "--from-config"]);
}

function isBrokenLink(file) {
  try {
    return lstatSync(file).isSymbolicLink();
  } catch {
    return false;
  }
}
