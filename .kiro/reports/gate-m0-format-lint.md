# Gate M0 format and lint cleanup (outside apps/)

## .prettierignore diff (added lines)

```diff
@@ after "AGENTS.md" @@
+# Copies of plan/ whose output a check compares byte for byte, and our evidence reports.
+docs/architecture.md
+docs/data-model.md
+docs/protocol.md
+docs/ux.md
+.kiro/specs/
+.kiro/reports/
+
```

Existing lines kept.

## Formatting

`bunx prettier --write docs/threat-model.md`: done.

## eslint --fix on scripts/copy-specs.test.ts

Only two non-null `!` assertions were removed. The checks are unchanged.

```diff
-            if (!(await tryWrite(join(source, n), (sourceFiles as Record<string, Files>)[n]!)))
+            if (!(await tryWrite(join(source, n), (sourceFiles as Record<string, Files>)[n])))
-            await tryWrite(join(target, n), (staleFiles as Record<string, Files>)[n]!);
+            await tryWrite(join(target, n), (staleFiles as Record<string, Files>)[n]);
```

## Step 4

- `bunx prettier --check .`: exit 0. "All matched files use Prettier code style!"
- `bunx eslint .`: exit 0, no output.

## Step 5

`bun test scripts/copy-specs.test.ts`: exit 0. 1 pass, 0 fail, 200 expect() calls.
