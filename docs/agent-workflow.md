# Agent workflow for current and future projects

## What prompted this change

The [reel by Aiden Johnston](https://www.instagram.com/reel/DhKKeycz8wB/) discusses [Anthropic's December 16 guidance](https://claude.dev/blog/rethinking-claude-code-best-practices/). Its defensible lesson is to reduce redundant instructions and rely on observable verification. The creator's memory-file deletion and spending are anecdotes, not measured improvements. Necessary domain constraints remain useful.

## Default for future work

- Start from the desired behavior, scope and completion criteria.
- Keep AGENTS.md concise: non-obvious constraints and exact verification commands. Let CLAUDE.md import it with `@AGENTS.md`.
- For meaningful behavior changes, add a small regression or acceptance check; retain existing checks. Avoid tests that merely repeat implementation.
- Run the same relevant checks locally and on pull requests. Keep slow or platform-specific checks explicit, and report missing evidence.
- Preserve user work, secrets and existing permission boundaries. Use isolated environments and scoped access for unattended work. Instructions and command patterns alone are not security boundaries.
- Delegate only when explicitly requested and the work benefits from it. Token spending and agent count are not quality metrics.
- Revisit instructions after project or model changes; remove stale duplicates without deleting valuable design decisions or operational knowledge.

## Rollout on December 20, 2026

All 20 repositories visible through the connected account received project-specific AGENTS.md guidance. Existing survey privacy boundaries were retained and condensed; the Wasp documentation rule was scoped to relevant tasks. Claude imports share one source of guidance, including the existing Wasp symlink.

Six repositories with runnable tests and no CI gained verification workflows: material-self-assembly-simulation, Credit-Card-Validator, motion-injection, motion-injection-client, access-relay and window-test. Existing verification workflows were retained. Starters and static pages explicitly state where automated coverage is absent.

These files do not activate account-wide branch protection, machine-wide permissions, sandboxes, paid review services or background agents. Both Desktop Commander computers were offline during this rollout. Those settings require a supported connected environment and separate verification.

New repositories do not inherit these files automatically. Use this document and the template below when creating them.

## Minimal starting template

```markdown
# Repository guidance

[Non-obvious domain constraints, with their reasons.]

## Verification

[Exact install and test/build commands, plus any manual acceptance check.]
[Known platform or coverage limitations; distinguish executed checks from assumptions.]
```
