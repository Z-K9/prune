export interface PruneRunnerOptions {
  cwd?: string;
  entries: string[];
  projects: string[];
  production?: boolean;
  strict?: boolean;
  fix?: boolean;
  allowRemoveFiles?: boolean;
  verbose?: boolean;
}

export interface KnipIssue {
  id: string;
  file: string;
  kind: "export" | "dependency" | "file" | "unresolved" | "unknown";
  message: string;
  symbolType?: string;
  line?: number;
  col?: number;
}

export interface KnipResult {
  counters: {
    total: number;
  };
  issues: KnipIssue[];
}

export interface GitMeta {
  lastTouchedDays?: number;
  isGenerated?: boolean;
  hasDynamicImport?: boolean;
  referencedInDts?: boolean;
}
