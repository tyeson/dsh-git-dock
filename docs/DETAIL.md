# Git branch dock

A Git entry docked under the composer card, next to the workspace and context
usage line. It shows the session's current branch and opens a panel for
switching and creating branches.

## What it does

- **Current state at a glance** — branch name (or `detached HEAD`), ahead/behind
  counts against the upstream, a warning dot plus the changed-file count, and an
  in-progress merge/rebase badge in the chip's tooltip.
- **Switch branches** — the panel groups local branches (current first, then by
  most recent commit), remote branches and tags, with a filter box; a row shows
  author, short hash and relative time. Remote checkout creates a local tracking
  branch.
- **Create a branch** — pick a name and an optional start point (defaults to the
  current `HEAD`); the new branch is checked out immediately.
- **Review changes** — a native right-sidebar tab (also listed on the sidebar's
  guide page as *Git changes*) shows the working tree's changed files with
  `+/-` counts, or this branch against a base chosen from real refs (auto-picked
  from `origin/HEAD`, `origin/main`, `main`, `master`). Selecting a file renders
  its comparison as structured hunks: unified or side-by-side, optional line
  wrapping, binary and truncated output reported explicitly.
- **Check out anything** — the picker lists local branches, remote branches
  (with the local tracking branch created on checkout) and tags, each with
  author, short hash, subject and relative time. Checking out a tag or commit
  leaves a detached HEAD after a confirmation, and any ref can seed a new
  branch.
- **Stage, commit, amend** — the review tab stages or unstages one file or
  everything, discards paths into a recoverable `git stash` (plus a backup ref),
  and commits with a message. *Amend* is refused when `HEAD` is already
  contained in its upstream.
- **Convention-aware commit messages** — the **Draft message** button first
  applies a built-in default — `type(scope): 中文描述`, types
  `feat/fix/docs/style/refactor/perf/test/build/ci/chore/revert`, a required
  lowercase-or-kebab-case scope, a Chinese description about the staged changes
  only, no vague wording, no subject limit, total ≤500 characters — a longer
  change set becomes the subject, one blank line, then `- ` bullet lines — and
  then layers the repository's own convention on top: the last 40 commit
  subjects (types, scopes, examples), commitlint configuration
  (`commitlint.config.*`, `.commitlintrc*`, `.gitlint`, `package.json`
  `commitlint`), commitizen config, the configured `commit.template`, and an
  optional `.dsh-git-dock.json` override. A **Convention** button next to
  *Amend* edits the same settings (types, scope requirement, language, subject
  and total limits, vague words) and saves them for every session; closing it
  without saving changes nothing. Only the staged diff (bounded to 16 KB) and
  those rules go to the session's currently selected model; a draft that
  violates the rules is corrected once before it reaches the message box, and
  nothing is committed automatically. The total cap is also enforced when
  committing a hand-written message. A draft starts with a **2048-token output
  budget**; reasoning tokens count toward it (the old 300 left thinking models
  such as LongCat-2.6-Flash-Preview with no visible text at all). A draft that
  comes back empty, or is cut off by the cap (`finish: max-tokens`), is retried
  once at **4096**; a draft that is still empty then fails with
  `llm-empty-response`, and one that is still truncated after the correction
  pass fails with `llm-truncated` — both carry `finish`, `maxTokens` and token
  `usage` in `details`. Provider failures keep `llm-failed` (with the finish
  reason and usage). Every draft outcome is written to the audit log as
  `commit.draft` (`ok`, `llm-failed`, `llm-empty-response`, `llm-truncated`).
  For `llm-*` failures the error strip keeps the localized label and appends
  the server's reason, so 「模型生成失败」 no longer hides the real cause.
- **Fetch / push / sync** — fetch prunes remotes, push configures the upstream
  when missing and refuses non-fast-forward updates (never force), and *sync*
  composes commit (when a message and staged changes exist) → fetch →
  `pull --ff-only` → push. Authentication failures are reported verbatim.
- **Merge** — the review tab's **Merge** button (left of *Fetch*) picks a branch
  and merges it into the current one as `--no-ff` (default), `--ff-only`, or
  `--squash`. The branch picker in the composer dock only switches refs. A
  preflight (`git merge-tree`, no working-tree writes) reports the resulting
  kind, file and line counts, and conflicted paths before anything moves. A merge
  that conflicts stays open in the review tab: it lists the conflicted files,
  marks one resolved with `git add`, completes with `git commit --no-edit`, or
  aborts with `git merge --abort`. While conflicts remain, the **Merge** button
  becomes **Resolve conflicts**: one click wakes the live session model with the
  conflict list and asks it to merge both sides and `git add` each resolved file,
  explicitly forbidding commit, abort and push. Completing the merge and pushing
  stay manual. Commit-message drafting has its own model and reasoning-effort
  picker in the commit bar: it defaults to the conversation's current choice and
  remembers the last pick in `localStorage`, and the chosen route is sent with the
  `commitMessage` request. The draft walks the **entire** staged index (falling
  back to the working tree when nothing is staged) and lists every changed file
  sorted by path and deduplicated by final state, so re-staging one file cannot
  hide the rest; the response returns that path-sorted file list and the tab shows
  it above the commit bar for review before submitting.
- **Toolbar priority** — the review tab's remote toolbar keeps the two
  highest-frequency actions visible: **Merge** (start a merge) and **Sync** (plus
  the conflict actions while a merge is open). Low-frequency **Fetch**, **Push**
  (including "push and set upstream") and the **Sync details** toggle live in the
  **More** menu at the end of the row, so the toolbar stays short without losing
  any action.
- **Sync** runs as two reported phases (`syncPull` then `syncPush`): fetch, then
  fast-forward or merge the upstream, then push. Merge conflicts end the pull
  phase with the conflicted files typed by their porcelain XY code (content,
  both-added, both-deleted, added, deleted/modified, other); the tab shows a
  phase-coloured banner (amber pull, red push) with a copyable file list, a
  per-file link that opens its diff, and a **Later** action that keeps a badge
  with the unresolved count on the Sync button. Once the conflict markers are
  gone and no operation remains, the interrupted push resumes automatically.
  `syncPush` refuses while conflicts or an operation remain, and every phase
  result is appended to `<DSH_HOME>/dsh-git-dock/sync-log.json`; the tab's
  **Sync details** button reads the newest entries back. Switching continues to
  record `HEAD` under `refs/dsh/backup/…` (20 newest kept per repository).
- **Preview** — double-clicking a changed file opens a full-screen comparison
  window (side-by-side by default, unified/wrap toggles) with lightweight
  dependency-free syntax highlighting for common languages. `Esc` closes it,
  `↑/↓` or `J/K` switch between the changed files; because the list stays mounted,
  closing returns to the same scroll position.
- **Partial staging (A3)** — the working-tree tab diffs the index against the
  worktree, and the staged tab (`git diff --cached`) diffs HEAD against the index;
  each change line can be toggled, a hunk header offers whole-hunk selection, and
  the selection bar applies it through `git apply --cached` (reversed for
  unstage). The request carries the index blob hash and worktree blob hash taken
  from the loaded diff, so an external editor or agent edit refuses with
  `patch-stale` instead of staging the wrong bytes.
- **Three-way conflict editor (A3)** — `conflictInfo` reads the `:1:`/`:2:`/`:3:`
  blobs plus the worktree result for every conflicted path; the conflict row
  expands into Base / Current / Incoming / Result panes, offers Accept current and
  Accept incoming (`git checkout --ours|--theirs` + `git add`), and lets the user
  edit the result before saving and marking it resolved. Resolving never commits:
  the merge still completes only on explicit confirmation.
- **One-click conflict handoff (A5)** — beside the copy-conflict-list action, the
  blue **AI 辅助解决** button sends the conflict file that is currently selected
  (or every remaining conflict when none is selected) straight to the live session
  agent via `agent.followup`, which wakes the model without any copy/paste step.
  The prompt names the chosen files, lists the remaining ones, and repeats the
  rules: resolve, `git add`, never commit/abort/push. Unknown paths are refused
  (`not-conflicted`); the conflict list, marker counts and manual resolve/abort
  actions stay exactly as before.
- **Commit-message history (A6)** — the message box remembers recent subjects
  (`history`, newest first, merge commits removed, deduplicated). With the caret
  at the very start, `↑` replaces the box content in place with the newest subject
  (no dropdown list); `↑` steps to older entries and `↓` back to newer ones,
  `Enter` keeps the current text, and `Esc` restores exactly what was typed
  before. The box stays focused with the caret at the end during browsing, and
  the list refreshes whenever the repository state reloads.
- **History and advanced Git (A4)** — a fourth tab lists commits (path-filtered
  history supported) with author, date and subject; selecting a commit shows its
  changed files and, per file, the `git show` diff. A compare mode reports
  ahead/behind plus file changes between two refs. The branch-actions menu offers
  rename and delete (current branch protected, forced delete needs confirmation),
  rebase onto a ref, and cherry-pick; interrupted sequences expose
  continue/abort. The advanced menu covers stash save/apply/pop/drop, tag
  create/delete, revert and reset (`--soft`/`--mixed`/`--hard`, hard requires a
  backup ref plus confirmation). Every one of these writes an audit record. The
  **Advanced Git** popup groups its actions by function — merge, branch, stash,
  tags, history — as grid-aligned buttons with a single header refresh, and shows
  stash/tag entries as bordered rows with their actions underneath (message and
  short sha on top).
- **Delete branch (in-panel flow)** — the Advanced Git **删除分支** button opens a
  dedicated view inside the popup instead of `window.prompt`: a searchable list of
  local branches (the current branch is shown but disabled), and a preview card for
  the selected branch with its short HEAD, merge state and ahead count
  (`git rev-list --left-right --count HEAD...branch`), upstream, worktree occupancy
  (`git worktree list --porcelain`) and protection. A merged branch is deleted with
  `git branch -d`; an unmerged branch requires ticking "I understand N unmerged
  commits will be discarded" and uses `git branch -D` after writing a backup ref
  `refs/dsh/backup/<stamp>/delete-<branch>`; `main`/`master` and the remote default
  branch need a second acknowledgement (`allowProtected`). A branch checked out in
  another worktree is refused with `branch-in-worktree`; the current branch with
  `current-branch`; an unmerged branch without force with `branch-not-merged`
  (carrying `head` and `unmergedCount`). Only the local branch is deleted — the
  upstream/remote branch stays — and a successful delete shows a notice with the
  backup ref, reloads the state and audits `branch.delete` (`ok`/`forced`).
  `branchDeletePreview` returns the same facts for the preview card.
- **Repository registry (A1)** — repositories are registered under
  `<DSH_HOME>/dsh-git-dock/repositories.json` (canonical real path, id, timestamps)
  and the review tab's repository menu switches the session's active repository or
  returns to the session directory. Routes resolve the active repository first and
  fall back to the session cwd, so existing session-bound calls keep working.
- **Repository discovery (recursive scan)** — the repository menu scans the
  session's working directory for Git repositories: breadth-first, up to
  **`maxDepth` = 4** levels, skipping an ignored-directory list
  (`node_modules`, `.git`, `dist`, `build`, `out`, `target`, `coverage`,
  `.next`, `.nuxt`, `.turbo`, `.cache`, `vendor`, `venv`, `.venv`,
  `__pycache__`, `.idea`, `.vscode`) and symbolic links (no cycles). A directory
  that carries a `.git` entry (directory, or the `.git` file of a linked
  worktree) is listed and **not** descended into, so nested repositories are
  never listed twice. An unreadable directory is logged
  (`[dsh-git-dock] repository scan skipped unreadable directory: <path>`) and
  reported in `denied[]`; it never aborts the scan. Each hit shows its relative
  path, name and current branch (`symbolic-ref`, falling back to `@<short sha>`)
  and opens the repository in one click (registered + activated). Results are
  sorted by relative path; the panel shows a scanning state, an empty state
  ("未找到 Git 仓库", with the depth used), and a header refresh button.
  Settings can be overridden in `<DSH_HOME>/dsh-git-dock/scan-config.json`
  (`maxDepth`, `ignoreDirs`, `cacheTtlMs`) or by the environment variables
  `DSH_GIT_DOCK_SCAN_DEPTH`, `DSH_GIT_DOCK_SCAN_IGNORE` (comma separated) and
  `DSH_GIT_DOCK_SCAN_TTL_MS`. Scan results are cached in a `Map` keyed by
  `[scan root, maxDepth, ignoreDirs, cacheTtlMs]` with a **30 s TTL**
  (`cacheTtlMs`); the cache is cleared by manual refresh, by registry
  add/select/remove/use-session changes, and by any serialized Git write
  (`withRepoLock`).
- **Request ids, error codes and audit (A0)** — every API response carries a
  `requestId`; `docs/ERROR-CODES.md` groups the codes and remedies. Dangerous
  operations (discard/undo, amend, merge abort/complete, push) append records to
  `<DSH_HOME>/dsh-git-dock/audit.jsonl`. Deliberate deviations from the GitFlow
  Studio plan are recorded in `docs/DEVIATIONS.md`.
- **Change list (A2)** — files expose both index and worktree status, the list
  toggles between a flat list and a directory tree, files over 80 rows are
  virtualized, rows reveal quick actions on hover, right-click opens a context
  menu (preview / stage / discard / copy path), and diffs above 1200 rendered rows
  collapse behind a "Show all" action.
- **Safety and layout** — discarding is confirmed and can be undone (the newest
  `dsh-git-dock discard` stash entry is reapplied), aborting a merge needs an
  explicit confirmation, and the tab groups its status (changes, sync, operation)
  into labelled chips. Buttons show hover/press/disabled feedback with inline
  spinners for loading, and a ResizeObserver switches the tab to a narrow layout
  (wrapped toolbars, shorter file list) below ~520px. All colours come from theme
  tokens or `color-mix` over them, so dark mode keeps the same contrast.
- **Upstream association** — Fetch, Pull and Sync stay disabled while the checked-out
  branch has no upstream, with a hover title explaining how to fix it; Push stays
  enabled as **Push and track** and runs `git push -u` (creating the remote branch
  when missing). The repo poll compares `upstream`, so a branch switch or a
  successful push re-enables the three buttons and clears the tooltip without a
  manual refresh. Pull and sync-pull refuse an unassociated branch on the Host side
  too, and sync reports it as a `no-upstream` pull phase.
- **Guards** — switching and creating are refused while a merge, rebase,
  cherry-pick, revert, or bisect is in progress; while the session's turn is
  open both require an explicit second confirmation; a stale panel (the
  repository moved since it opened) is refused and refreshed instead of
  overwriting newer work.

## How it works

The browser calls one same-origin route prefix,
`/plugins/dsh-git-dock/api/*`, behind the Harness browser-trust fence. The Host
resolves the working directory from the Session id — the browser never supplies
a path — runs `git` with an argument vector (no shell), bounds every command by
a timeout and an output cap, and serializes mutating commands per repository.

| Action | Git commands |
|---|---|
| read state | `rev-parse --show-toplevel`, `rev-parse --absolute-git-dir`, `status --porcelain=v2 -z --branch` |
| list branches | `for-each-ref` over `refs/heads` and `refs/remotes` |
| switch | `switch --no-guess --end-of-options <branch>` |
| create | `check-ref-format --branch`, `show-ref --verify`, `switch -c <name> [start]` |
| worktree changes | `status --porcelain=v2 -z`, `diff --numstat -z HEAD` |
| branch changes | `diff --name-status -z <base>...HEAD`, `diff --numstat -z <base>...HEAD` |
| one comparison | `diff -U3 HEAD -- <path>`; untracked files use `diff --no-index /dev/null <path>` |
| merge preflight | `merge-base`, `merge-tree --write-tree --name-only`, `diff --numstat` |
| merge | `merge --no-ff --no-edit`, `merge --ff-only`, `merge --squash` |
| conflicts | `merge --abort`, `add -- <path>`, `commit --no-edit` |
| backup | `update-ref refs/dsh/backup/<stamp>/<label> HEAD` |
| checkout | `switch --no-guess`, `switch -c <name> --track <remote>/<name>`, `switch --detach` |
| stage | `add -- <paths>` / `add -A`; `restore --staged` (fallback `reset`) |
| discard | `stash push --include-untracked -m dsh-git-dock-discard -- <paths>` |
| commit | `commit -m <message>`, `commit --amend -m <message>` |
| remote | `fetch --all --prune`, `pull --ff-only`, `push [-u <remote> <branch>]` |

A mutation carries the `HEAD` the panel displayed; a mismatch answers
`409 stale` with the fresh state, so the UI never applies a decision to a
repository it has not seen.

## Usage

Install the bundle (Plugins → Add plugin → this directory, or
`plugin_manager install_bundle`), then refresh the page. The chip appears to the
left of the composer's status line. If the session's directory is not a Git
repository, no chip is rendered.

## Limits of this version

- **Merges are never auto-resolved** — conflicts are surfaced and the user marks
  each file resolved; the plugin never edits the conflicted content itself.
- **Squash does not commit** — `--squash` leaves the changes staged; the merge
  dialog says so instead of inventing a commit message.
- **Discard is a stash, not a delete** — tracked and untracked paths specified
  for discard are stored in a `dsh-git-dock discard <timestamp>` stash, so they
  can be recovered with `git stash list` / `git stash pop`.
- **Amend is disabled after push** — when `HEAD` is contained in its upstream,
  the Host refuses the amend instead of rewriting published history.
- **Push is never forced** — non-fast-forward updates are rejected with a
  message to sync first.
- **`pull` is fast-forward only** — a diverged branch is reported, not merged;
  use the plugin's branch merge or resolve it in a terminal.
- **Suggestions are editable text** — the model drafts one line; the user edits
  and commits it. Only the staged diff (bounded to 16 KB) is sent.
- **Remote branches are read-only in the branch-vs-base picker** — the branch
  picker checks them out (as tracking branches), but the comparison base list
  only names refs.
- **No fetch/pull/push** — remote synchronisation stays out of scope.
- **Local branches only** — the panel operates on the branch checked out in the
  session's own working tree, not on other worktrees.
- **`git` must be on the Host's `PATH`** — otherwise the chip reports that Git
  is unavailable.
- **Detached `HEAD`** is shown and can be left by switching to a branch, but the
  plugin does not create commits, so it never reattaches a detached head itself.
