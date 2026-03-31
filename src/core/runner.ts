import { runKnip } from "./knip";
import type { KnipResult, PruneRunnerOptions } from "./types";

export async function runToConvergence(
  options: PruneRunnerOptions,
  maxPasses = 5,
): Promise<KnipResult> {
  let previousCount = Infinity;
  let pass = 0;
  let result: KnipResult = {
    counters: {
      total: 0,
    },
    issues: [],
  };

  while (pass < maxPasses) {
    pass += 1;
    result = await runKnip(options);
    const currentCount = result.counters.total;

    if (options.verbose) {
      console.log(`Pass ${pass}: ${currentCount} issue(s) reported by Knip.`);
    }

    if (!options.fix || currentCount === 0 || currentCount === previousCount) {
      break;
    }

    previousCount = currentCount;
  }

  return result;
}

export function formatRunSummary(result: KnipResult): string {
  return `Prune run summary: ${result.counters.total} issue(s) found`;
}
