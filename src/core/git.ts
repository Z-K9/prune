import { execSync } from "child_process";
import type { GitMeta } from "./types";

export function collectGitMeta(filePath: string): GitMeta {
  const normalized = filePath.replace(/\\/g, "/");

  if (normalized.includes("/generated/")) {
    return { isGenerated: true };
  }

  try {
    const stdout = execSync(`git log -1 --format=%ct -- "${filePath}"`, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();

    const lastCommit = Number(stdout);
    if (!Number.isFinite(lastCommit) || lastCommit === 0) {
      return { isGenerated: normalized.includes("/generated/") };
    }

    const ageDays = Math.round((Date.now() / 1000 - lastCommit) / 86400);
    return {
      lastTouchedDays: ageDays,
      isGenerated: normalized.includes("/generated/"),
    };
  } catch {
    return { isGenerated: normalized.includes("/generated/") };
  }
}
