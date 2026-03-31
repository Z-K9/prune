import { createOptions } from "knip/session";
import type { PruneRunnerOptions, KnipIssue, KnipResult } from "./types";

function mapIssueKind(issueType: string): KnipIssue["kind"] {
  if (["files"].includes(issueType)) {
    return "file";
  }

  if (["unresolved"].includes(issueType)) {
    return "unresolved";
  }

  if (["dependencies", "devDependencies", "optionalPeerDependencies", "unlisted", "binaries"].includes(issueType)) {
    return "dependency";
  }

  if (["exports", "types", "nsExports", "nsTypes", "duplicates", "enumMembers", "namespaceMembers"].includes(issueType)) {
    return "export";
  }

  return "unknown";
}

function formatIssueMessage(issue: any): string {
  if (issue.type === "files") {
    return `Unused file${issue.symbol ? `: ${issue.symbol}` : ""}`;
  }

  const parts = [issue.type, issue.symbol, issue.symbolType].filter(Boolean);
  const details = parts.join(" ");
  const location = issue.line != null && issue.col != null ? `at ${issue.line}:${issue.col}` : "";
  const extras = [details, location].filter(Boolean).join(" ");

  return extras || `Knip issue of type ${issue.type}`;
}

function collectIssues(issues: Record<string, Record<string, Record<string, any>>>): KnipIssue[] {
  return Object.entries(issues).flatMap(([issueType, fileMap]) =>
    Object.entries(fileMap).flatMap(([filePath, itemMap]) =>
      Object.values(itemMap).map((issue) => ({
        id: issue.symbol ? `${issue.type}:${issue.symbol}:${filePath}` : `${issue.type}:${filePath}`,
        file: filePath,
        kind: mapIssueKind(issueType),
        message: formatIssueMessage(issue),
        symbolType: issue.symbolType,
        line: issue.line,
        col: issue.col,
      })),
    ),
  );
}

export async function runKnip(options: PruneRunnerOptions): Promise<KnipResult> {
  const args: Record<string, unknown> = {
    entry: options.entries.length > 0 ? options.entries : undefined,
    project: options.projects.length > 0 ? options.projects : undefined,
    production: options.production,
    strict: options.strict,
    fix: options.fix,
    "allow-remove-files": options.allowRemoveFiles,
    dependencies: true,
    exports: true,
    files: true,
    types: true,
    watch: false,
  };

  const knipOptions = await createOptions({ cwd: options.cwd ?? process.cwd(), args });
  const knipModule = await import("knip");
  const knipMain = (knipModule as any).main;
  const results = await knipMain(knipOptions);

  const issues = collectIssues(results.issues as Record<string, Record<string, Record<string, any>>>);
  const total = issues.length;

  return {
    counters: {
      total,
    },
    issues,
  };
}
