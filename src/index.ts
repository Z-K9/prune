import { cac } from "cac";
import { intro, outro, text, isCancel, select } from "@clack/prompts";
import { formatRunSummary, runToConvergence } from "./core/runner";
import { detectPackageManager, runPackageManagerInstall } from "./core/package-manager";

export interface PruneOptions {
  entries: string[];
  projects: string[];
  production: boolean;
  strict: boolean;
  fix: boolean;
  allowRemoveFiles: boolean;
  verbose: boolean;
}

const PRUNE_VERSION = "0.0.0";
const cli = cac("prune");

cli
  .option("-e, --entry <entry>", "Entry file(s) or glob(s). Can be repeated.", { multiple: true } as any)
  .option("-p, --project <project>", "Project file patterns to analyze. Can be repeated.", { multiple: true } as any)
  .option("--production", "Run in production mode")
  .option("--strict", "Enable strict production analysis")
  .option("--fix", "Apply safe fixes automatically")
  .option("--allow-remove-files", "Allow file removals during fix")
  .option("--verbose", "Print diagnostic information")
  .version(PRUNE_VERSION)
  .help();

function toArray(value: string | string[] | undefined): string[] {
  if (value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function collectOptionValues(argv: string[], longName: string, shortName: string): string[] {
  const values: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === longName || token === shortName) {
      const next = argv[index + 1];
      if (next && !next.startsWith("-")) {
        values.push(next);
        index += 1;
      }

      continue;
    }

    if (token.startsWith(`${longName}=`)) {
      values.push(token.slice(longName.length + 1));
      continue;
    }

    if (token.startsWith(`${shortName}=`)) {
      values.push(token.slice(shortName.length + 1));
    }
  }

  return values;
}

function normalizeOptions(parsed: ReturnType<typeof cli.parse>, argv: string[]): PruneOptions {
  const entryValues = collectOptionValues(argv, "--entry", "-e");
  const projectValues = collectOptionValues(argv, "--project", "-p");

  return {
    entries: entryValues.length > 0 ? entryValues : toArray(parsed.options.entry),
    projects: projectValues.length > 0 ? projectValues : toArray(parsed.options.project),
    production: Boolean(parsed.options.production),
    strict: Boolean(parsed.options.strict),
    fix: Boolean(parsed.options.fix),
    allowRemoveFiles: Boolean(parsed.options.allowRemoveFiles),
    verbose: Boolean(parsed.options.verbose),
  };
}

async function chooseAction(): Promise<"show" | "fix" | undefined> {
  const result = await select({
    message: "Choose a prune command:",
    options: [
      { label: "Show issues", value: "show" },
      { label: "Fix issues", value: "fix" },
    ],
  });

  if (typeof result === "symbol") {
    return undefined;
  }

  return result as "show" | "fix";
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  const parsed = cli.parse(argv, { run: false });
  const options = normalizeOptions(parsed, argv);

  if (argv.includes("--help") || argv.includes("-h")) {
    cli.outputHelp();
    return 0;
  }

  if (argv.includes("--version") || argv.includes("-v")) {
    cli.outputVersion();
    return 0;
  }

  if (options.entries.length === 0 && options.projects.length === 0) {
    intro("prune");
    const entryInput = await text({
      message: "No entry patterns provided. Enter one or more entry globs:",
      placeholder: "src/index.ts",
    });

    if (isCancel(entryInput)) {
      outro("Aborted. No entry patterns were supplied.");
      return 1;
    }

    options.entries = String(entryInput)
      .split(/\s+/)
      .map((pattern) => pattern.trim())
      .filter(Boolean);
  }

  if (options.verbose) {
    console.log("prune CLI entrypoint initialized.");
    console.log("Parsed options:", JSON.stringify(options, null, 2));
  }

  const runnerOptions = {
    entries: options.entries,
    projects: options.projects,
    production: options.production,
    strict: options.strict,
    fix: false,
    allowRemoveFiles: options.allowRemoveFiles,
    verbose: options.verbose,
  };

  const selectedAction = options.fix ? "fix" : await chooseAction();

  if (isCancel(selectedAction)) {
    outro("Cancelled.");
    return 1;
  }

  const action = selectedAction ?? "show";
  const shouldFix = action === "fix";

  const initialResult = await runToConvergence({ ...runnerOptions, fix: false });
  const hadDependencyIssues = initialResult.issues.some((issue) => issue.kind === "dependency");

  const result = shouldFix
    ? await runToConvergence({ ...runnerOptions, fix: true })
    : initialResult;

  if (shouldFix) {
    console.log("Fix run summary:", formatRunSummary(result));
  } else {
    console.log(formatRunSummary(result));
  }

  if (result.issues.length > 0) {
    console.log("Issue details:");
    for (const issue of result.issues) {
      console.log(`- ${issue.file} [${issue.kind}] ${issue.message}`);
    }
  }

  if (shouldFix && hadDependencyIssues) {
    const packageManager = await detectPackageManager(process.cwd());

    if (packageManager === "unknown") {
      console.log(
        "Dependency issues were fixed, but the package manager could not be detected. Run npm install or yarn install manually if needed.",
      );
    } else {
      console.log(`Detected package manager: ${packageManager}. Running install...`);
      try {
        await runPackageManagerInstall(process.cwd(), packageManager);
        console.log("Package install complete.");
      } catch (error) {
        console.error("Package install failed:", error);
      }
    }
  }

  return 0;
}

export async function run(argv: string[] = process.argv.slice(2)): Promise<number> {
  return main(argv);
}

if (
  process.argv[1]?.endsWith("src/index.ts") ||
  process.argv[1]?.endsWith("index.ts") ||
  process.argv[1]?.endsWith("dist/index.js") ||
  process.argv[1]?.endsWith("index.js")
) {
  run().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
