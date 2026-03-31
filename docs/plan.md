# prune 🔪

> An opinionated CLI wrapper around [Knip](https://knip.dev) that turns raw dead code reports into an interactive, AI-assisted, iterative removal workflow.

## The Core Problem Knip Doesn't Solve

Knip *finds* dead code well, but it leaves several hard problems unsolved:

- **Dead code is layered** — removing one file reveals more orphans, requiring multiple passes until convergence
- **Not all dead code is equally safe** to delete (dynamic imports, platform-specific code, reflection-based usage)
- **Teams need human review checkpoints** before auto-deleting anything
- **No impact quantification** — you don't know how much bundle size you'll save

## Project Architecture

prune/
├── core/ ← Programmatic Knip runner + iterative loop
├── analyzer/ ← Risk scorer, git blame enricher, bundle estimator
├── ui/ ← Interactive TUI or web dashboard
└── cli/ ← Entry point


## Feature 1: Iterative Convergence Runner

Knip requires multiple passes to fully surface dead code. `prune` automates this loop:

```typescript
// core/iterate.ts
import { main } from 'knip/session';

async function runToConvergence(opts: SurgeonOptions) {
  let previousCount = Infinity;
  let pass = 0;

  while (true) {
    const results = await main({ cwd: opts.cwd, isFix: false });
    const currentCount = results.counters.total;
    console.log(`Pass ${++pass}: ${currentCount} issues found`);

    if (currentCount === 0 || currentCount === previousCount) break;

    // Auto-fix safe removals, stage the rest for review
    await applyRiskFilteredFix(results, opts.riskThreshold);
    previousCount = currentCount;
  }
}
```

## Feature 2: Risk Scorer

Before removing anything, each Knip issue is enriched with a risk score:

| Risk Factor | Score Weight | Detection Method |
|---|---|---|
| File has no git history touches in 1yr | Low risk | `git log --since` |
| Export name matches dynamic pattern (`require(variable)`) | High risk | AST regex scan |
| File is in a `/generated/` path | Very low risk | Path pattern |
| Export referenced in a `.d.ts` declaration | Medium risk | TypeScript compiler API |
| Dependency used only in one removed file | Low risk | Knip `dependencies` report |

```typescript
// analyzer/riskScorer.ts
type RiskLevel = 'safe' | 'review' | 'dangerous';

function scoreIssue(issue: KnipIssue, gitMeta: GitMeta): RiskLevel {
  if (issue.file.includes('/generated/')) return 'safe';
  if (gitMeta.lastTouched > 365) return 'safe';
  if (hasDynamicImportPattern(issue)) return 'dangerous';
  return 'review';
}
```

## Feature 3: Interactive TUI with Grouped Review

Issues are grouped by risk tier with keyboard-driven approval:

prune

╔══════════════════════════════════════════╗
║ prune | Pass 1/3 | 47 issues ║
╠══════════════════════════════════════════╣
║ 🟢 SAFE (23) → auto-fixable ║
║ 🟡 REVIEW (18) → needs approval ║
║ 🔴 DANGER (6) → manual only ║
╚══════════════════════════════════════════╝

[SAFE] src/utils/oldHelper.ts (last touched: 14 months ago)
└─ exported: formatDate, parseISO (+2 more)
[A]pprove [S]kip [V]iew diff [?]explain

## Feature 5: Bundle Impact Estimator

After each pass, estimate the bytes saved:

```typescript
// analyzer/bundleImpact.ts
import { gzipSync } from 'zlib';

function estimateImpact(filePaths: string[]): ImpactReport {
  return filePaths.map(f => ({
    file: f,
    rawBytes: fs.statSync(f).size,
    gzipBytes: gzipSync(fs.readFileSync(f)).length,
  }));
}
```

## Feature 6: Git PR Automation *(Hackathon Bonus)*

Creates small, reviewable PRs per risk tier rather than one giant cleanup PR:

```bash
prune --pr-mode \
  --branch "chore/dead-code-$(date +%Y-%m-%d)" \
  --risk safe \
  --auto-commit \
  --push
```

## Suggested Stack

| Concern | Package |
|---|---|
| CLI / TUI framework | `@clack/prompts` or `ink` (React for terminals) |
| Knip integration | `knip/session` programmatic API |
| Git integration | `simple-git` |
| AI explainer | `ollama` (local, works offline) |
| Bundle estimation | `gzip-size` + static file reads |