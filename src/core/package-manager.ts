import fs from "fs";
import path from "path";
import { spawn } from "child_process";

export type PackageManager = "npm" | "yarn" | "pnpm" | "bun" | "unknown";

function parsePackageManagerField(value: unknown): PackageManager {
  if (typeof value !== "string") {
    return "unknown";
  }

  const [manager] = value.split("@");

  if (manager === "npm" || manager === "yarn" || manager === "pnpm" || manager === "bun") {
    return manager;
  }

  return "unknown";
}

export async function detectPackageManager(cwd: string): Promise<PackageManager> {
  const packageJsonPath = path.join(cwd, "package.json");

  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
      const detected = parsePackageManagerField(packageJson.packageManager);
      if (detected !== "unknown") {
        return detected;
      }
    } catch {
      // ignore malformed package.json
    }
  }

  const lockFiles: Array<[string, PackageManager]> = [
    ["pnpm-lock.yaml", "pnpm"],
    ["yarn.lock", "yarn"],
    ["package-lock.json", "npm"],
    ["bun.lockb", "bun"],
  ];

  for (const [file, manager] of lockFiles) {
    if (fs.existsSync(path.join(cwd, file))) {
      return manager;
    }
  }

  return "unknown";
}

export async function runPackageManagerInstall(cwd: string, packageManager: PackageManager): Promise<void> {
  const command =
    packageManager === "yarn"
      ? "yarn install"
      : packageManager === "pnpm"
      ? "pnpm install"
      : packageManager === "bun"
      ? "bun install"
      : "npm install";

  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, {
      shell: true,
      stdio: "inherit",
      cwd,
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} failed with exit code ${code}`));
      }
    });
  });
}
