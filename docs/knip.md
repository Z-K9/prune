# Knip

Knip is a powerful static analysis tool that finds and fixes unused dependencies, exports, and files in JavaScript and TypeScript projects. It helps developers maintain clean codebases by identifying dead code, unreferenced dependencies, and orphaned files that can be safely removed. Knip supports monorepos, workspaces, and includes an extensive plugin system for popular frameworks and tools like Next.js, Astro, Vitest, ESLint, and many more.

The tool works by analyzing entry files (starting points) and building a module graph through import/export statements. It then compares this resolved graph against project files and package.json dependencies to identify what's actually used versus what's declared. Knip provides auto-fix capabilities to automatically remove unused code and dependencies, multiple output reporters for CI integration, and production mode for stricter analysis of shipped code only.

## Installation

Install Knip using the create config helper for the easiest setup.

```bash
# Using npm (recommended)
npm init @knip/config

# Using pnpm
pnpm create @knip/config

# Using yarn
yarn create @knip/config

# Using bun
bun create @knip/config
```

## Basic Usage

Run Knip to analyze your project and report unused code.

```bash
# Run knip via npm script
npm run knip

# Run directly with npx
npx knip

# Run with pnpm
pnpm knip

# Run with bun
bun knip

# Limit output in large codebases
knip --max-show-issues 5

# Run without installation
npx knip
pnpm dlx knip
bunx knip
```

## Configuration File

Create a `knip.json` configuration file to customize entry points and project files.

```json
{
  "$schema": "https://unpkg.com/knip@5/schema.json",
  "entry": ["src/index.ts", "scripts/{build,create}.js"],
  "project": ["src/**/*.ts", "scripts/**/*.js"]
}
```

## Configuration with Workspaces

Configure Knip for monorepos with multiple workspaces.

```json
{
  "$schema": "https://unpkg.com/knip@5/schema.json",
  "workspaces": {
    ".": {
      "entry": "scripts/*.js",
      "project": "scripts/**/*.js"
    },
    "packages/*": {
      "entry": "{index,cli}.ts",
      "project": "**/*.ts"
    },
    "packages/cli": {
      "entry": "bin/cli.js"
    }
  }
}
```

## Plugin Configuration

Configure plugins to customize tool-specific behavior and entry patterns.

```json
{
  "$schema": "https://unpkg.com/knip@5/schema.json",
  "mocha": {
    "config": "config/mocha.config.js",
    "entry": ["**/*.spec.js"]
  },
  "playwright": true,
  "webpack": false,
  "eslint": {
    "config": [".eslintrc.json", "eslint.config.js"]
  },
  "vitest": {
    "entry": ["**/*.test.ts", "**/*.spec.ts"]
  }
}
```

## Ignore Configuration

Configure patterns to ignore specific dependencies, files, binaries, and unresolved imports.

```json
{
  "$schema": "https://unpkg.com/knip@5/schema.json",
  "ignore": ["!src/dir/**"],
  "ignoreFiles": ["src/generated/**", "fixtures/**"],
  "ignoreBinaries": ["zip", "docker-compose", "pm2-.+"],
  "ignoreDependencies": ["hidden-package", "@org/.+"],
  "ignoreMembers": ["render", "on.+"],
  "ignoreUnresolved": ["ignore-unresolved-import", "#virtual/.+"],
  "ignoreWorkspaces": ["packages/legacy", "packages/experimental/*"]
}
```

## Path Aliases Configuration

Configure import path aliases for custom module resolution.

```json
{
  "$schema": "https://unpkg.com/knip@5/schema.json",
  "paths": {
    "@lib": ["./lib/index.ts"],
    "@lib/*": ["./lib/*"],
    "@components/*": ["./src/components/*"],
    "@utils/*": ["./src/utils/*"]
  }
}
```

## Production Mode

Run Knip in production mode to analyze only shipped code, excluding test files and devDependencies.

```bash
# Basic production mode
knip --production

# Strict mode (implies --production)
knip --strict

# Production mode excluding types
knip --production --exclude types
```

Configuration with production patterns (suffix with `!`):

```json
{
  "$schema": "https://unpkg.com/knip@5/schema.json",
  "entry": ["src/index.ts!", "build/script.js"],
  "project": ["src/**/*.ts!", "build/*.js", "!src/test-helpers/**!"]
}
```

## Auto-Fix

Use auto-fix to automatically remove unused exports and dependencies.

```bash
# Fix unused exports and dependencies
knip --fix

# Fix and allow file removal
knip --fix --allow-remove-files

# Fix specific issue types only
knip --fix-type exports,types
knip --fix-type dependencies

# Fix and format modified files
knip --fix --format
```

Example of what auto-fix does:

```diff
# Removes export keyword from unused exports
-export const unused = 1;
-export default class MyClass {}
+const unused = 1;
+class MyClass {}

# Removes unused dependencies from package.json
 {
   "dependencies": {
-    "rimraf": "*",
-    "unused-dependency": "*"
+    "rimraf": "*"
   }
 }
```

## Filter Workspaces

Filter analysis to specific workspaces in a monorepo.

```bash
# By directory path
knip --workspace packages/my-lib

# By package name
knip --workspace @myorg/my-lib

# Using glob patterns
knip --workspace '@myorg/*'
knip --workspace './apps/*'

# Combine include and exclude
knip --workspace @myorg/* --workspace '!@myorg/legacy'
knip --workspace './apps/*' --workspace '@shared/utils'
```

## Include/Exclude Issue Types

Filter the report to specific issue types.

```bash
# Include only specific types
knip --include files,dependencies
knip --include exports

# Exclude specific types
knip --exclude classMembers,enumMembers

# Shortcut flags
knip --files        # Same as --include files
knip --dependencies # Include all dependency issues
knip --exports      # Include all export issues

# Include class members (not included by default)
knip --include classMembers
```

## Tags for Export Filtering

Use JSDoc/TSDoc tags to include or exclude specific exports from the report.

Source code with tags:

```typescript
/**
 * @internal Important internal function
 * @lintignore
 */
export const myExport = 1;

/**
 * @public Public API export
 */
export const publicApi = () => {};
```

Filter by tags:

```bash
# Exclude exports tagged with @lintignore or @internal
knip --tags=-lintignore,-internal

# Include only exports tagged with @custom
knip --tags=+custom

# Report exports tagged with @lintignore or @internal
knip --tags @lintignore --tags @internal
```

Configuration:

```json
{
  "tags": ["-lintignore", "-internal"]
}
```

## Reporters

Use different output formats for various use cases.

```bash
# Default symbols reporter
knip

# Compact reporter
knip --reporter compact

# JSON output for tooling
knip --reporter json

# GitHub Actions annotations
knip --reporter github-actions

# Markdown report
knip --reporter markdown

# Code Climate format
knip --reporter codeclimate

# Collapsible disclosure format
knip --reporter disclosure

# CODEOWNERS reporter with options
knip --reporter codeowners --reporter-options '{"path":".github/CODEOWNERS"}'

# Multiple reporters
knip --reporter compact --reporter json
```

## Custom Reporter

Create a custom reporter to output results in any format.

```typescript
// my-reporter.ts
import type { Reporter } from 'knip';

const reporter: Reporter = function (options) {
  const { issues, counters, cwd, isProduction } = options;

  console.log(`Knip analysis for: ${cwd}`);
  console.log(`Production mode: ${isProduction}`);
  console.log(`Total issues: ${counters.total}`);

  // Output unused files
  if (issues.files.size > 0) {
    console.log('\nUnused files:');
    for (const file of issues.files) {
      console.log(`  - ${file}`);
    }
  }

  // Output unused dependencies
  for (const [filePath, fileIssues] of Object.entries(issues.dependencies)) {
    console.log(`\nUnused dependencies in ${filePath}:`);
    for (const dep of fileIssues) {
      console.log(`  - ${dep.name}`);
    }
  }
};

export default reporter;
```

Usage:

```bash
knip --reporter ./my-reporter.ts
```

## Custom Preprocessor

Create a preprocessor to filter or transform results before reporting.

```typescript
// preprocess.ts
import type { Preprocessor } from 'knip';

const preprocess: Preprocessor = function (options) {
  // Filter out issues in generated files
  const filteredIssues = { ...options.issues };

  // Remove files matching pattern from unused files report
  filteredIssues.files = new Set(
    [...options.issues.files].filter(file => !file.includes('/generated/'))
  );

  // Update counters
  const filteredCounters = { ...options.counters };
  filteredCounters.files = filteredIssues.files.size;

  return {
    ...options,
    issues: filteredIssues,
    counters: filteredCounters,
  };
};

export default preprocess;
```

Usage:

```bash
knip --preprocessor ./preprocess.ts
knip --preprocessor ./preprocess.ts --preprocessor-options '{"key":"value"}'
```

## JSON Reporter Output

The JSON reporter provides structured output for integration with other tools.

```bash
knip --reporter json
```

Output structure:

```json
{
  "files": ["src/unused.ts"],
  "issues": [
    {
      "file": "package.json",
      "owners": ["@org/admin"],
      "dependencies": [{ "name": "jquery", "line": 5, "col": 6, "pos": 71 }],
      "devDependencies": [{ "name": "lodash", "line": 9, "col": 6, "pos": 99 }],
      "unlisted": [{ "name": "react" }],
      "exports": [],
      "types": [],
      "duplicates": []
    },
    {
      "file": "src/Registration.tsx",
      "owners": ["@org/owner"],
      "dependencies": [],
      "devDependencies": [],
      "unresolved": [{ "name": "./unresolved", "line": 8, "col": 23, "pos": 407 }],
      "exports": [{ "name": "unusedExport", "line": 1, "col": 14, "pos": 13 }],
      "types": [{ "name": "unusedType", "line": 8, "col": 14, "pos": 145 }],
      "enumMembers": {
        "MyEnum": [{ "name": "unusedMember", "line": 13, "col": 3, "pos": 167 }]
      },
      "classMembers": {
        "MyClass": [{ "name": "unusedMember", "line": 40, "col": 3, "pos": 687 }]
      },
      "duplicates": ["Registration", "default"]
    }
  ]
}
```

## TypeScript Dynamic Configuration

Use TypeScript for dynamic configuration with full type support.

```typescript
// knip.ts
import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  entry: ['src/index.ts', 'scripts/*.ts'],
  project: ['src/**/*.ts'],
  ignore: ['**/*.test.ts'],
  ignoreDependencies: [/@org\/.*/, /^lib-.+/],
  ignoreBinaries: [/^pm2-.+/],
  workspaces: {
    'packages/*': {
      entry: '{index,cli}.ts',
      project: '**/*.ts',
    },
  },
  eslint: {
    config: ['eslint.config.js'],
  },
  vitest: {
    entry: ['**/*.{test,spec}.ts'],
  },
};

export default config;
```

## Watch Mode

Run Knip in watch mode for continuous feedback during development.

```bash
knip --watch
```

## Caching

Enable caching for faster consecutive runs.

```bash
# Enable caching
knip --cache

# Custom cache location
knip --cache --cache-location ./my-cache-dir

# Default location: ./node_modules/.cache/knip
```

## Debugging and Troubleshooting

Use debug and trace options to understand Knip's analysis.

```bash
# Debug mode - verbose output
knip --debug

# Trace exports to see where they're imported
knip --trace

# Trace specific file
knip --trace-file src/utils.ts

# Trace specific export name
knip --trace-export myFunction

# Trace specific dependency
knip --trace-dependency lodash

# Memory profiling
knip --memory
knip --memory-realtime

# Performance profiling
knip --performance
knip --performance-fn resolveSync
```

## CI Integration with GitHub Actions

Configure Knip in a GitHub Actions workflow.

```yaml
name: Lint project

on: push

jobs:
  lint:
    runs-on: ubuntu-latest
    name: Knip Analysis
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Install dependencies
        run: npm install --ignore-scripts
      - name: Run knip
        run: npm run knip
      - name: Run knip with GitHub Actions reporter
        run: npm run knip -- --reporter github-actions
```

## Exit Codes

Handle Knip exit codes in scripts and CI.

```bash
# Exit codes:
# 0 - Knip ran successfully, no lint issues
# 1 - Knip ran successfully, but lint issues were found
# 2 - Knip did not run successfully due to error

# Always exit with 0 (useful for non-blocking CI)
knip --no-exit-code

# Set maximum issues before non-zero exit
knip --max-issues 10

# Treat configuration hints as errors
knip --treat-config-hints-as-errors
```

## Include Entry Exports

Report unused exports in entry files (disabled by default).

```bash
knip --include-entry-exports
```

Configuration:

```json
{
  "includeEntryExports": true
}
```

## Include External Library Types

Analyze external library type definitions for better export detection.

```bash
knip --include-libs
```

## Programmatic API

Use Knip programmatically in your own tools.

```typescript
import { main } from 'knip/session';

const results = await main({
  cwd: process.cwd(),
  isProduction: false,
  isStrict: false,
  isFix: false,
  isWatch: false,
  isCache: true,
  // ... other options
});

console.log('Unused files:', results.issues.files.size);
console.log('Total issues:', results.counters.total);
```

## Compilers for Non-Standard Files

Configure custom compilers for non-standard file types.

```typescript
// knip.ts
import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  compilers: {
    // Custom compiler for .mdx files
    mdx: (text: string) => {
      // Extract imports from MDX
      const imports = text.match(/^import .+ from ['"].+['"]/gm) || [];
      return imports.join('\n');
    },
    // Custom compiler for .vue files
    vue: (text: string) => {
      // Extract script content from Vue SFC
      const scriptMatch = text.match(/<script[^>]*>([\s\S]*?)<\/script>/);
      return scriptMatch ? scriptMatch[1] : '';
    },
  },
};

export default config;
```

## Ignore Exports Used in File

Ignore exports that are only used internally within the same file.

```json
{
  "ignoreExportsUsedInFile": true
}
```

Fine-grained control:

```json
{
  "ignoreExportsUsedInFile": {
    "interface": true,
    "type": true
  }
}
```

## Ignore Specific Issues by Pattern

Ignore specific issue types for specific file patterns.

```json
{
  "ignoreIssues": {
    "src/generated/**": ["exports", "types"],
    "**/*.generated.ts": ["exports", "classMembers"]
  }
}
```

## Rules and Filters

Configure rules to control issue severity and filtering.

```json
{
  "rules": {
    "files": "error",
    "dependencies": "error",
    "devDependencies": "warn",
    "unlisted": "error",
    "exports": "warn",
    "types": "off",
    "classMembers": "off",
    "enumMembers": "warn"
  },
  "include": ["files", "dependencies", "exports"],
  "exclude": ["classMembers"]
}
```

## Bun Runtime

Run Knip with Bun runtime for improved performance.

```bash
# Using knip-bun binary
knip-bun

# Using bunx
bunx --bun knip

# Install with bun
bun add -D knip typescript @types/node
```

Knip is an essential tool for maintaining healthy JavaScript and TypeScript codebases. It integrates seamlessly into development workflows through its CLI, supports CI/CD pipelines with various reporters and exit codes, and provides extensive configuration options for complex monorepo setups. The plugin system automatically detects and analyzes configuration files for popular tools, reducing manual configuration overhead.

For teams working on large projects, Knip's production mode and strict mode help ensure only necessary code is shipped, while the auto-fix feature enables safe, automated cleanup of unused code. The trace and debug capabilities make it easy to understand why something is reported as unused, facilitating informed decisions about code removal. Whether used locally during development or as part of continuous integration, Knip helps teams maintain lean, efficient codebases with confidence.
