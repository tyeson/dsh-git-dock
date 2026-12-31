/**
 * Standalone smoke test for dsh-git-dock's Host half.
 *
 * Drives the registered route handler with a mocked Cordis context and a real
 * temporary git repository, so the porcelain parser, branch listing, switch,
 * create and every guard are exercised without booting DSH.
 *
 * Usage: npm test   (node test/smoke.mjs)
 */
import { execFileSync } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PLUGIN = new URL('../index.js', import.meta.url).href
const SESSION = 'session-smoke'

const failures = []

// Isolate the plugin-owned convention store from the real DSH home.
const SMOKE_DSH_HOME = mkdtempSync(join(tmpdir(), 'dgd-home-'))
process.env.DSH_HOME = SMOKE_DSH_HOME

function check(name, condition, extra) {
  if (condition) {
    console.log(`  ok   ${name}`)
  } else {
    console.log(`  FAIL ${name}${extra === undefined ? '' : ` -> ${JSON.stringify(extra)}`}`)
    failures.push(name)
  }
}

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
}

/** Create a repository with `main` and one feature branch. */
function makeRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'dgd-'))
  git(dir, 'init', '-q', '-b', 'main')
  git(dir, 'config', 'user.email', 'smoke@test.local')
  git(dir, 'config', 'user.name', 'smoke')
  writeFileSync(join(dir, 'a.txt'), 'a\n')
  git(dir, 'add', 'a.txt')
  git(dir, 'commit', '-qm', 'first')
  git(dir, 'switch', '-qc', 'feature-1')
  writeFileSync(join(dir, 'b.txt'), 'b\n')
  git(dir, 'add', 'b.txt')
  git(dir, 'commit', '-qm', 'second')
  git(dir, 'switch', '-q', 'main')
  writeFileSync(join(dir, 'dirty.txt'), 'dirty\n')
  return dir
}

/** Mock Cordis context with just the services the Host half reads. */
function makeContext(cwd, state) {
  const handlers = new Map()
  const tools = []
  const agents = {
    turnBoundaryOf: () => ({ openTurnStartSeq: state.running ? 1 : null }),
    get: (id) => (id === SESSION
      ? { followup: async (message) => { agentPrompts.push(message) } }
      : undefined),
  }
  const agentPrompts = []
  const toolsService = {
    register(definition) {
      tools.push(definition)
      return () => {
        const index = tools.indexOf(definition)
        if (index >= 0) tools.splice(index, 1)
      }
    },
  }
  const llm = {
    script: [],
    calls: [],
    stream(options) {
      llm.calls.push(options)
      const prompt = options.messages?.[0]?.content?.[0]?.text ?? ''
      let text = 'feat(core): 新增测试功能'
      let plan = null
      if (prompt.includes('ai-merge.txt')) {
        text = JSON.stringify({ 'ai-merge.txt': 'main\nside\n' })
      } else if (prompt.includes('editor.txt')) {
        text = JSON.stringify({ 'editor.txt': 'main\nside\n' })
      } else if (llm.script.length > 0) {
        const next = llm.script.shift()
        if (next !== null && typeof next === 'object') plan = next
        else text = next
      }
      return (async function* chunks() {
        if (plan !== null) {
          if (typeof plan.reasoning === 'string' && plan.reasoning !== '') {
            yield { type: 'reasoning-delta', index: 0, text: plan.reasoning }
          }
          if (typeof plan.text === 'string' && plan.text !== '') {
            yield { type: 'text-delta', index: 0, text: plan.text }
          }
          if (plan.usage !== undefined) yield { type: 'usage', usage: plan.usage }
          yield { type: 'finish', reason: plan.reason ?? { kind: 'stop' } }
          return
        }
        yield { type: 'text-delta', index: 0, text }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
    listProviders() {
      return [
        {
          provider: 'mock',
          name: 'Mock',
          models: undefined,
        },
      ]
    },
    listModels(provider) {
      if (provider !== 'mock') return []
      return [
        {
          id: 'mock',
          name: 'Mock Chat',
          reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] },
        },
      ]
    },
    async resolveModelInfo(provider, model) {
      if (provider !== 'mock' || model !== 'mock') throw new Error('unknown model')
      return {
        provider,
        id: model,
        name: 'Mock Chat',
        reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'low' },
      }
    },
  }
  const ctx = {
    sessions: {
      get: (id) => (id === SESSION
        ? { header: { cwd }, requestContext: () => ({ provider: 'mock', model: 'mock' }) }
        : undefined),
    },
    get(name) {
      if (name === 'workingDirectory') return { get: () => cwd }
      if (name === 'connection') return { requestRejection: () => undefined }
      if (name === 'agents') return agents
      if (name === 'tools') return toolsService
      if (name === 'llm') return llm
      return undefined
    },
    inject(_deps, callback) {
      callback({
        effect: (factory) => factory(),
        get: (name) => (name === 'tools' ? toolsService : undefined),
        webServer: { register: (route) => handlers.set(route.path, route.handler) },
      })
    },
    effect: (factory) => factory(),
  }
  return { ctx, handlers, tools, llm, agentPrompts }
}

/** Call one API method through the real route handler. */
function callApi(handler, method, payload) {
  const req = {
    method: 'POST',
    url: `/plugins/dsh-git-dock/api/${method}`,
    headers: {},
    async *[Symbol.asyncIterator]() {
      yield Buffer.from(JSON.stringify(payload))
    },
  }
  return new Promise((resolve) => {
    let status = 0
    let text = ''
    const res = new EventEmitter()
    res.headersSent = false
    res.writeHead = (code) => {
      status = code
      res.headersSent = true
    }
    res.end = (chunk) => {
      text = chunk ?? ''
      resolve({ status, body: JSON.parse(text) })
    }
    res.destroy = () => {}
    handler(req, res)
  })
}

function unwrap(result) {
  if (result.status !== 200) throw new Error(`HTTP ${result.status}: ${JSON.stringify(result.body)}`)
  return result.body.value
}

const repoDir = makeRepo()
const state = { running: false }
const { ctx, handlers, tools, llm, agentPrompts } = makeContext(repoDir, state)
const plugin = await import(PLUGIN)
plugin.apply(ctx)

const route = [...handlers.keys()].find((path) => path.startsWith('/plugins/dsh-git-dock/api'))
check('route registered', typeof handlers.get(route) === 'function', [...handlers.keys()])
const handler = handlers.get(route)

console.log('repo state')
const repo = unwrap(await callApi(handler, 'repo', { sessionId: SESSION })).repo
check('branch is main', repo.branch === 'main', repo.branch)
check('repo root matches', repo.repoRoot.replace(/\\/g, '/').endsWith(repoDir.replace(/\\/g, '/')), repo.repoRoot)
check('detached is false', repo.detached === false)
check('untracked dirty file counted', repo.changes.untracked === 1 && repo.changes.changed === 1, repo.changes)
check('no in-progress operation', repo.operation === 'none', repo.operation)
check('running reported', repo.running === false)

console.log('branch listing')
const listed = unwrap(await callApi(handler, 'branches', { sessionId: SESSION }))
check('two local branches', listed.local.length === 2, listed.local.map((b) => b.name))
check('current branch first', listed.local[0].current === true && listed.local[0].name === 'main', listed.local[0])
check('feature branch has a subject', listed.local.some((b) => b.name === 'feature-1' && b.subject === 'second'))

console.log('guards')
const stale = await callApi(handler, 'switch', { sessionId: SESSION, branch: 'feature-1', expectHead: 'deadbeef' })
check('stale head rejected', stale.status === 409 && stale.body.error.code === 'stale', stale.body)
const unknown = await callApi(handler, 'switch', { sessionId: SESSION, branch: 'nope', expectHead: repo.head })
check('unknown branch rejected', unknown.status === 404 && unknown.body.error.code === 'unknown-branch', unknown.body)
const badCreate = await callApi(handler, 'create', { sessionId: SESSION, name: 'bad name', expectHead: repo.head })
check('invalid name rejected', badCreate.status === 400 && badCreate.body.error.code === 'invalid-name', badCreate.body)

state.running = true
const busy = await callApi(handler, 'switch', { sessionId: SESSION, branch: 'feature-1', expectHead: repo.head })
check('running session needs confirmation', busy.status === 409 && busy.body.error.code === 'running', busy.body)
check('busy refusal carries fresh state', busy.body.error.details?.state?.running === true, busy.body.error.details)
const busyCreate = await callApi(handler, 'create', { sessionId: SESSION, name: 'feature-x', expectHead: repo.head })
check('create needs confirmation while running', busyCreate.status === 409 && busyCreate.body.error.code === 'running', busyCreate.body)
state.running = false

console.log('switch')
const switched = unwrap(await callApi(handler, 'switch', {
  sessionId: SESSION, branch: 'feature-1', expectHead: repo.head, confirmed: true,
}))
check('switched to feature-1', switched.repo.branch === 'feature-1', switched.repo.branch)
check('previous branch recorded', switched.previousBranch === 'main', switched.previousBranch)
check('untracked file survived', switched.repo.changes.untracked === 1, switched.repo.changes)

console.log('create')
const created = unwrap(await callApi(handler, 'create', {
  sessionId: SESSION, name: 'feature-2', from: 'main', expectHead: switched.repo.head,
}))
check('created and switched', created.repo.branch === 'feature-2', created.repo.branch)
check('new branch listed', created.branches.local.some((b) => b.name === 'feature-2'))
const duplicate = await callApi(handler, 'create', { sessionId: SESSION, name: 'feature-2', expectHead: created.repo.head })
check('duplicate name rejected', duplicate.status === 409 && duplicate.body.error.code === 'branch-exists', duplicate.body)

console.log('P1 worktree change list')
appendFileSync(join(repoDir, 'a.txt'), 'four\n')
writeFileSync(join(repoDir, 'new-file.txt'), 'n1\nn2\n')
const worktree = unwrap(await callApi(handler, 'changes', { sessionId: SESSION, scope: 'worktree' }))
check('worktree lists the modified file', worktree.files.some((file) => file.path === 'a.txt' && file.status === 'M' && file.additions > 0), worktree.files)
check('worktree lists the untracked file', worktree.files.some((file) => file.path === 'new-file.txt' && file.status === '?' && file.additions === 2), worktree.files)
const diffTracked = unwrap(await callApi(handler, 'diff', { sessionId: SESSION, scope: 'worktree', path: 'a.txt' }))
check('tracked diff has hunks', diffTracked.hunks.length > 0 && diffTracked.hunks[0].lines.some((line) => line.kind === '+'), diffTracked)
const diffUntracked = unwrap(await callApi(handler, 'diff', { sessionId: SESSION, scope: 'worktree', path: 'new-file.txt', untracked: true }))
check('untracked diff has hunks', diffUntracked.hunks.length > 0 && diffUntracked.hunks[0].lines.every((line) => line.kind === '+'), diffUntracked)
const escaped = await callApi(handler, 'diff', { sessionId: SESSION, scope: 'worktree', path: '../escape.txt' })
check('path escape rejected', escaped.status === 400 && escaped.body.error.code === 'bad-request', escaped.body)

console.log('P1 branch comparison')
git(repoDir, 'add', 'new-file.txt')
git(repoDir, 'commit', '-qm', 'feature-2 work')
const branchChanges = unwrap(await callApi(handler, 'changes', { sessionId: SESSION, scope: 'branch', base: 'main' }))
check('explicit base honoured', branchChanges.base === 'main', branchChanges.base)
check('branch shows the committed file', branchChanges.files.some((file) => file.path === 'new-file.txt' && file.status === 'A'), branchChanges.files)
check('branch commit count', branchChanges.commits === 1, branchChanges.commits)
const branchDiff = unwrap(await callApi(handler, 'diff', { sessionId: SESSION, scope: 'branch', base: 'main', path: 'new-file.txt' }))
check('branch diff has hunks', branchDiff.hunks.length > 0, branchDiff)
const autoBase = unwrap(await callApi(handler, 'changes', { sessionId: SESSION, scope: 'branch' }))
check('auto base detected', typeof autoBase.base === 'string' && autoBase.base !== '', autoBase.base)
const unknownBase = await callApi(handler, 'changes', { sessionId: SESSION, scope: 'branch', base: 'no-such-base' })
check('unknown base rejected', unknownBase.status === 404 && unknownBase.body.error.code === 'unknown-ref', unknownBase.body)

console.log('P2 merge')
git(repoDir, 'add', 'a.txt')
git(repoDir, 'commit', '-qm', 'feature-2 second')
const clean = unwrap(await callApi(handler, 'repo', { sessionId: SESSION })).repo
const onMain = unwrap(await callApi(handler, 'switch', { sessionId: SESSION, branch: 'main', expectHead: clean.head, confirmed: true }))
check('switched back to main', onMain.repo.branch === 'main', onMain.repo.branch)
check('switch wrote a backup ref', typeof onMain.backup?.ref === 'string' && onMain.backup.ref.startsWith('refs/dsh/backup/'), onMain.backup)
writeFileSync(join(repoDir, 'main-only.txt'), 'm\n')
git(repoDir, 'add', 'main-only.txt')
git(repoDir, 'commit', '-qm', 'main only')

const preview = unwrap(await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'feature-2', mode: 'no-ff' }))
check('preview is a real merge', preview.kind === 'merge', preview.kind)
check('preview lists changed files', preview.fileCount > 0 && preview.files.length > 0, preview.files)
check('preview reports no conflicts', preview.conflicts.length === 0, preview.conflicts)
const merged = unwrap(await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: preview.confirmToken, confirmed: true }))
check('merge applied', merged.status === 'merged', merged.status)
check('merge commit created', git(repoDir, 'log', '-1', '--merges', '--format=%s') !== '')
check('merged file present', existsSync(join(repoDir, 'new-file.txt')))
check('merge wrote a backup ref', typeof merged.backup?.ref === 'string', merged.backup)
const reuse = await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: preview.confirmToken, confirmed: true })
check('merge token is single use', reuse.status === 409 && reuse.body.error.code === 'merge-token', reuse.body)

const ff = await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'feature-1', mode: 'ff-only' })
check('ff-only refuses divergence', ff.status === 409 && ff.body.error.code === 'not-fast-forward', ff.body)

console.log('P2 squash')
unwrap(await callApi(handler, 'create', { sessionId: SESSION, name: 'squash-test', from: 'main', expectHead: merged.repo.head }))
const squashPreview = unwrap(await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'feature-1', mode: 'squash' }))
const squashed = unwrap(await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: squashPreview.confirmToken, confirmed: true }))
check('squash result reported', squashed.status === 'squashed', squashed.status)
check('squash leaves staged changes', squashed.repo.changes.staged > 0, squashed.repo.changes)
git(repoDir, 'reset', '--hard', '-q')

console.log('A3 partial staging')
const partialPath = 'partial.txt'
writeFileSync(join(repoDir, partialPath), ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].join('\n') + '\n')
git(repoDir, 'add', partialPath)
git(repoDir, 'commit', '-qm', 'partial base')
writeFileSync(join(repoDir, partialPath), ['ONE', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'NINE', 'ten'].join('\n') + '\n')
const partialDiff = unwrap(await callApi(handler, 'diff', { sessionId: SESSION, scope: 'worktree', path: partialPath }))
check('partial diff exposes two hunks', partialDiff.hunks.length === 2, partialDiff.hunks.length)
check('diff carries the index and worktree hashes', typeof partialDiff.indexTree === 'string' && typeof partialDiff.worktreeHash === 'string', partialDiff)
const stalePatch = await callApi(handler, 'stagePatch', {
  sessionId: SESSION, path: partialPath, direction: 'stage',
  expectedIndexTree: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
  expectedWorktreeHash: partialDiff.worktreeHash,
  hunks: [{ hunk: 0 }],
})
check('stale index is refused', stalePatch.status === 409 && stalePatch.body.error.code === 'patch-stale', stalePatch.body)
const firstHunkOnly = unwrap(await callApi(handler, 'stagePatch', {
  sessionId: SESSION, path: partialPath, direction: 'stage',
  expectedIndexTree: partialDiff.indexTree,
  expectedWorktreeHash: partialDiff.worktreeHash,
  hunks: [{ hunk: 0 }],
}))
check('one hunk was staged', firstHunkOnly.applied.hunks === 1 && firstHunkOnly.applied.lines > 0, firstHunkOnly.applied)
check('the file still has an unstaged remainder', git(repoDir, 'diff', '--name-only', '--', partialPath) === partialPath, git(repoDir, 'diff', '--name-only', '--', partialPath))
const stagedDiff = unwrap(await callApi(handler, 'diff', { sessionId: SESSION, scope: 'staged', path: partialPath }))
check('staged diff shows the staged hunk', stagedDiff.scope === 'staged' && stagedDiff.hunks.length >= 1, stagedDiff.scope)
const unstagePatch = unwrap(await callApi(handler, 'unstagePatch', {
  sessionId: SESSION, path: partialPath, direction: 'unstage',
  expectedIndexTree: stagedDiff.indexTree,
  hunks: [{ hunk: 0 }],
}))
check('unstage removes the patch from the index', unstagePatch.applied.direction === 'unstage' && git(repoDir, 'diff', '--cached', '--name-only', '--', partialPath) === '', git(repoDir, 'diff', '--cached', '--name-only', '--', partialPath))
git(repoDir, 'checkout', '--', partialPath)
check('partial staging left the worktree intact', git(repoDir, 'status', '--porcelain', '--', partialPath) === '', git(repoDir, 'status', '--porcelain', '--', partialPath))

console.log('P2 conflicts')
git(repoDir, 'switch', '-q', 'main')
writeFileSync(join(repoDir, 'shared.txt'), 'base\n')
git(repoDir, 'add', 'shared.txt')
git(repoDir, 'commit', '-qm', 'shared base')
git(repoDir, 'switch', '-qc', 'conflict-side')
writeFileSync(join(repoDir, 'shared.txt'), 'side\n')
git(repoDir, 'add', 'shared.txt')
git(repoDir, 'commit', '-qm', 'side edit')
git(repoDir, 'switch', '-q', 'main')
writeFileSync(join(repoDir, 'shared.txt'), 'main\n')
git(repoDir, 'add', 'shared.txt')
git(repoDir, 'commit', '-qm', 'main edit')
const conflictPreview = unwrap(await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'conflict-side' }))
check('preview reports conflicts', conflictPreview.conflicts.includes('shared.txt'), conflictPreview.conflicts)
const conflicted = unwrap(await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: conflictPreview.confirmToken, confirmed: true }))
check('merge reports conflicts', conflicted.status === 'conflicts', conflicted.status)
check('repo reports an open merge', conflicted.repo.operation === 'merge', conflicted.repo.operation)
check('conflict paths listed', conflicted.repo.conflictPaths.includes('shared.txt'), conflicted.repo.conflictPaths)
check('conflict types are classified', conflicted.repo.conflictTypes.some((item) => item.path === 'shared.txt' && item.type === 'content'), conflicted.repo.conflictTypes)
const pushBlocked = await callApi(handler, 'push', { sessionId: SESSION, setUpstream: false })
check('push refuses unresolved conflicts', pushBlocked.status === 409 && pushBlocked.body.error.code === 'unresolved-conflicts', pushBlocked.body)
const syncPushBlocked = unwrap(await callApi(handler, 'syncPush', { sessionId: SESSION }))
check('sync push blocks while conflicts remain', syncPushBlocked.push.status === 'blocked' && syncPushBlocked.push.conflicts.length > 0, syncPushBlocked.push)
const assisted = unwrap(await callApi(handler, 'merge.assist', { sessionId: SESSION }))
check('assist notifies the live agent', assisted.notified === true && assisted.conflicts.includes('shared.txt'), assisted)
const assistPrompt = agentPrompts.length > 0 ? agentPrompts[agentPrompts.length - 1] : null
check('assist prompt lists the conflict file', assistPrompt !== null && assistPrompt.content[0].text.includes('shared.txt'), assistPrompt)
check('assist prompt forbids committing and pushing', assistPrompt !== null && assistPrompt.content[0].text.includes('git push'), assistPrompt)
const earlyComplete = await callApi(handler, 'merge.complete', { sessionId: SESSION })
check('complete refuses unresolved conflicts', earlyComplete.status === 409 && earlyComplete.body.error.code === 'conflicts-remain', earlyComplete.body)
const aborted = unwrap(await callApi(handler, 'merge.abort', { sessionId: SESSION }))
check('abort clears the merge', aborted.repo.operation === 'none', aborted.repo.operation)
const assistNoMerge = await callApi(handler, 'merge.assist', { sessionId: SESSION })
check('assist refuses without a merge', assistNoMerge.status === 409 && assistNoMerge.body.error.code === 'no-merge', assistNoMerge.body)
const previewAgain = unwrap(await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'conflict-side' }))
unwrap(await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: previewAgain.confirmToken, confirmed: true }))
const resolved = unwrap(await callApi(handler, 'merge.resolve', { sessionId: SESSION, path: 'shared.txt' }))
check('resolve marks the file resolved', resolved.conflicts.length === 0, resolved.conflicts)
const assistResolved = await callApi(handler, 'merge.assist', { sessionId: SESSION })
check('assist refuses once conflicts are resolved', assistResolved.status === 409 && assistResolved.body.error.code === 'no-conflicts', assistResolved.body)
const completed = unwrap(await callApi(handler, 'merge.complete', { sessionId: SESSION }))
check('merge completed', completed.repo.operation === 'none' && git(repoDir, 'log', '-1', '--merges', '--format=%s') !== '')
const syncPullClean = unwrap(await callApi(handler, 'syncPull', { sessionId: SESSION }))
check('sync pull reports a phase result', ['up-to-date', 'no-upstream'].includes(syncPullClean.pull.status), syncPullClean.pull)
const syncPushClean = unwrap(await callApi(handler, 'syncPush', { sessionId: SESSION }))
check('sync push reports up-to-date', syncPushClean.push.status === 'up-to-date', syncPushClean.push)
const syncLogValue = unwrap(await callApi(handler, 'syncLog', { sessionId: SESSION }))
check('sync log records both phases', Array.isArray(syncLogValue.entries) && syncLogValue.entries.some((entry) => entry.pull !== undefined) && syncLogValue.entries.some((entry) => entry.push !== undefined), syncLogValue.entries?.length)
const noMerge = await callApi(handler, 'merge.abort', { sessionId: SESSION })
check('abort refuses without a merge', noMerge.status === 409 && noMerge.body.error.code === 'no-merge', noMerge.body)

console.log('A3 three-way conflict editor')
writeFileSync(join(repoDir, 'editor.txt'), 'base\n')
git(repoDir, 'add', 'editor.txt')
git(repoDir, 'commit', '-qm', 'editor base')
git(repoDir, 'switch', '-qc', 'editor-side')
writeFileSync(join(repoDir, 'editor.txt'), 'side\n')
git(repoDir, 'add', 'editor.txt')
git(repoDir, 'commit', '-qm', 'editor side')
git(repoDir, 'switch', '-q', 'main')
writeFileSync(join(repoDir, 'editor.txt'), 'main\n')
git(repoDir, 'add', 'editor.txt')
git(repoDir, 'commit', '-qm', 'editor main')
const editorPreview = unwrap(await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'editor-side' }))
unwrap(await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: editorPreview.confirmToken, confirmed: true }))
const conflictInfoValue = unwrap(await callApi(handler, 'conflictInfo', { sessionId: SESSION }))
check('conflict info lists the file', conflictInfoValue.conflicts.length === 1 && conflictInfoValue.conflicts[0].path === 'editor.txt', conflictInfoValue.conflicts)
const conflictRow = conflictInfoValue.conflicts[0]
check('conflict info carries all four versions', conflictRow.base?.content.includes('base') && conflictRow.ours?.content.includes('main') && conflictRow.theirs?.content.includes('side'), conflictRow)
check('conflict info counts markers', typeof conflictRow.markerCount === 'number' && conflictRow.markerCount > 0, conflictRow.markerCount)
const accepted = unwrap(await callApi(handler, 'conflictAccept', { sessionId: SESSION, path: 'editor.txt', side: 'theirs' }))
check('accepting incoming clears the conflict', accepted.conflicts.length === 0 && readFileSync(join(repoDir, 'editor.txt'), 'utf8').includes('side'), accepted.conflicts)
const editorCompleted = unwrap(await callApi(handler, 'merge.complete', { sessionId: SESSION }))
check('three-way resolution completes the merge', editorCompleted.repo.operation === 'none', editorCompleted.repo.operation)

console.log('A5 one-click conflict handoff')
writeFileSync(join(repoDir, 'ai-merge.txt'), 'base\n')
git(repoDir, 'add', 'ai-merge.txt')
git(repoDir, 'commit', '-qm', 'ai base')
git(repoDir, 'switch', '-qc', 'ai-side')
writeFileSync(join(repoDir, 'ai-merge.txt'), 'side\n')
git(repoDir, 'add', 'ai-merge.txt')
git(repoDir, 'commit', '-qm', 'ai side')
git(repoDir, 'switch', '-q', 'main')
writeFileSync(join(repoDir, 'ai-merge.txt'), 'main\n')
git(repoDir, 'add', 'ai-merge.txt')
git(repoDir, 'commit', '-qm', 'ai main')
const aiPreview = unwrap(await callApi(handler, 'merge.preview', { sessionId: SESSION, source: 'ai-side' }))
unwrap(await callApi(handler, 'merge.apply', { sessionId: SESSION, confirmToken: aiPreview.confirmToken, confirmed: true }))
const handoff = unwrap(await callApi(handler, 'merge.assist', { sessionId: SESSION, paths: ['ai-merge.txt'] }))
check('handoff targets only the chosen conflict', handoff.notified === true && handoff.conflicts.length === 1 && handoff.conflicts[0] === 'ai-merge.txt', handoff)
const handoffPrompt = agentPrompts[agentPrompts.length - 1]
check('handoff prompt names the chosen file', handoffPrompt !== null && handoffPrompt.content[0].text.includes('ai-merge.txt'), handoffPrompt)
const badHandoff = await callApi(handler, 'merge.assist', { sessionId: SESSION, paths: ['not-conflicted.txt'] })
check('handoff refuses unknown conflict paths', badHandoff.status === 400 && badHandoff.body.error.code === 'not-conflicted', badHandoff.body)
const aiResolved = unwrap(await callApi(handler, 'merge.resolve', { sessionId: SESSION, path: 'ai-merge.txt' }))
check('marking the file resolved clears the conflict', aiResolved.conflicts.length === 0, aiResolved.conflicts)
const aiCompleted = unwrap(await callApi(handler, 'merge.complete', { sessionId: SESSION }))
check('handoff-resolved merge can be completed', aiCompleted.repo.operation === 'none', aiCompleted.repo.operation)

console.log('P2 model tool')
check('git_branch tool registered', tools.length === 1 && tools[0].name === 'git_branch', tools.map((tool) => tool.name))
const toolCall = (args) => tools[0].execute(args, { agent: { id: SESSION }, signal: new AbortController().signal })
const toolStatus = await toolCall({ action: 'status' })
check('tool status returns a branch', typeof toolStatus.branch === 'string', toolStatus.branch)
const toolList = await toolCall({ action: 'list' })
check('tool list returns branches', Array.isArray(toolList.local) && toolList.local.length > 0)
const toolSwitch = await toolCall({ action: 'switch', branch: 'feature-2' })
check('tool switch works', toolSwitch.repo.branch === 'feature-2', toolSwitch.repo.branch)

console.log('P3 refs & checkout')
git(repoDir, 'tag', 'v1')
const refs1 = unwrap(await callApi(handler, 'branches', { sessionId: SESSION }))
check('tags are listed', refs1.tags.some((tag) => tag.name === 'v1' && tag.annotated === false), refs1.tags)
check('branch rows carry the author', refs1.local.every((branch) => typeof branch.author === 'string' && branch.author !== ''), refs1.local.slice(0, 1))
const detached = unwrap(await callApi(handler, 'checkout', { sessionId: SESSION, target: { kind: 'tag', name: 'v1' }, expectHead: refs1.repo.head, confirmed: true }))
check('tag checkout leaves a detached HEAD', detached.repo.detached === true, detached.repo.detached)
const tagNeedsConfirm = await callApi(handler, 'checkout', { sessionId: SESSION, target: { kind: 'tag', name: 'v1' }, expectHead: detached.repo.head })
check('tag checkout needs confirmation', tagNeedsConfirm.status === 409 && tagNeedsConfirm.body.error.code === 'detached-confirm', tagNeedsConfirm.body)
const backToBranch = unwrap(await callApi(handler, 'checkout', { sessionId: SESSION, target: { kind: 'local', name: 'feature-2' }, expectHead: detached.repo.head, confirmed: true }))
check('checkout returns to a branch', backToBranch.repo.branch === 'feature-2', backToBranch.repo.branch)

const bareDir = mkdtempSync(join(tmpdir(), 'dgd-remote-'))
execFileSync('git', ['init', '--bare', '-q', bareDir])
git(repoDir, 'remote', 'add', 'origin', bareDir.replace(/\\/g, '/'))
git(repoDir, 'push', '-q', 'origin', 'main:refs/heads/remote-only')
unwrap(await callApi(handler, 'fetch', { sessionId: SESSION }))
const refs2 = unwrap(await callApi(handler, 'branches', { sessionId: SESSION }))
check('remote branches are listed', refs2.remote.some((branch) => branch.name === 'origin/remote-only'), refs2.remote.map((branch) => branch.name))
const tracking = unwrap(await callApi(handler, 'checkout', {
  sessionId: SESSION,
  target: { kind: 'remote', name: 'origin/remote-only' },
  expectHead: refs2.repo.head,
  confirmed: true,
}))
check('remote checkout creates a tracking branch', tracking.repo.branch === 'remote-only', tracking.repo.branch)
check('tracking branch has an upstream', tracking.repo.upstream === 'origin/remote-only', tracking.repo.upstream)

console.log('P4 stage / discard / commit')
const onMainAgain = unwrap(await callApi(handler, 'checkout', { sessionId: SESSION, target: { kind: 'local', name: 'main' }, expectHead: tracking.repo.head, confirmed: true }))
check('back on main', onMainAgain.repo.branch === 'main')
appendFileSync(join(repoDir, 'main-only.txt'), 'staged\n')
const staged = unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['main-only.txt'] }))
check('stage moves the file into the index', staged.repo.changes.staged > 0, staged.repo.changes)
const unstagedAgain = unwrap(await callApi(handler, 'unstage', { sessionId: SESSION, paths: ['main-only.txt'] }))
check('unstage clears the index entry', unstagedAgain.repo.changes.staged === 0, unstagedAgain.repo.changes)
writeFileSync(join(repoDir, 'discard-me.txt'), 'temp\n')
const discarded = unwrap(await callApi(handler, 'discard', { sessionId: SESSION, paths: ['main-only.txt', 'discard-me.txt'] }))
check('discard removes the untracked file', !existsSync(join(repoDir, 'discard-me.txt')))
check('discard restores the tracked file', git(repoDir, 'diff', '--name-only', '--', 'main-only.txt') === '')
check('discard writes a backup ref', typeof discarded.backup?.ref === 'string', discarded.backup)
check('discard stashes the change', discarded.stashed === true)
check('discard names the stash', /dsh-git-dock discard/.test(discarded.message), discarded.message)
const undone = unwrap(await callApi(handler, 'discardUndo', { sessionId: SESSION }))
check('discard undo restores the tracked file', undone.repo.changes.changed > 0 && git(repoDir, 'diff', '--name-only', '--', 'main-only.txt') !== '', undone.restored)
const undoneAgain = await callApi(handler, 'discardUndo', { sessionId: SESSION })
check('discard undo reports when nothing is stashed', undoneAgain.status === 404 && undoneAgain.body.error.code === 'no-discard', undoneAgain.body)

appendFileSync(join(repoDir, 'main-only.txt'), 'commit\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['main-only.txt'] }))
const committed = unwrap(await callApi(handler, 'commit', { sessionId: SESSION, message: 'test: commit from plugin' }))
check('commit records the message', committed.commit.subject === 'test: commit from plugin', committed.commit)
const amended = unwrap(await callApi(handler, 'commit', { sessionId: SESSION, message: 'test: amended subject', amend: true }))
check('amend rewrites the tip', amended.commit.subject === 'test: amended subject', amended.commit)

console.log('P5 push / pull / AI message')
const firstPush = unwrap(await callApi(handler, 'push', { sessionId: SESSION, setUpstream: true }))
check('push configures the upstream', firstPush.setUpstream === true, firstPush)
appendFileSync(join(repoDir, 'main-only.txt'), 'pushed\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['main-only.txt'] }))
unwrap(await callApi(handler, 'commit', { sessionId: SESSION, message: 'test: second' }))
const secondPush = unwrap(await callApi(handler, 'push', { sessionId: SESSION }))
check('push leaves the branch in sync', secondPush.repo.ahead === 0 && secondPush.repo.behind === 0, secondPush.repo)
const amendPushed = await callApi(handler, 'commit', { sessionId: SESSION, message: 'nope', amend: true })
check('amend of a pushed HEAD is disabled', amendPushed.status === 409 && amendPushed.body.error.code === 'amend-pushed', amendPushed.body)
const pulled = unwrap(await callApi(handler, 'pull', { sessionId: SESSION }))
check('ff-only pull is a no-op when in sync', pulled.repo.ahead === 0, pulled.repo.ahead)

console.log('upstream association')
const beforeTrack = unwrap(await callApi(handler, 'repo', { sessionId: SESSION }))
const noTrack = unwrap(await callApi(handler, 'create', {
  sessionId: SESSION, name: 'no-track', from: 'main', expectHead: beforeTrack.repo.head,
}))
check('a new local branch has no upstream', noTrack.repo.branch === 'no-track' && (noTrack.repo.upstream === null || noTrack.repo.upstream === ''), noTrack.repo.upstream)
const pullNoUpstream = await callApi(handler, 'pull', { sessionId: SESSION })
check('pull refuses without an upstream', pullNoUpstream.status === 409 && pullNoUpstream.body.error.code === 'no-upstream', pullNoUpstream.body)
const syncNoUpstream = unwrap(await callApi(handler, 'syncPull', { sessionId: SESSION }))
check('sync pull reports the missing upstream', syncNoUpstream.pull.status === 'no-upstream', syncNoUpstream.pull)
const tracked = unwrap(await callApi(handler, 'push', { sessionId: SESSION, setUpstream: true }))
check('push and track creates the upstream', tracked.setUpstream === true && typeof tracked.repo.upstream === 'string' && tracked.repo.upstream.endsWith('/no-track'), tracked.repo.upstream)
const pulledTracked = unwrap(await callApi(handler, 'pull', { sessionId: SESSION }))
check('pull works after tracking', typeof pulledTracked.repo.upstream === 'string' && pulledTracked.repo.upstream !== '', pulledTracked.repo.upstream)
const backToMain = unwrap(await callApi(handler, 'switch', {
  sessionId: SESSION, branch: 'main', expectHead: noTrack.repo.head, confirmed: true,
}))
check('switched back to main', backToMain.repo.branch === 'main', backToMain.repo.branch)
appendFileSync(join(repoDir, 'main-only.txt'), 'ai\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['main-only.txt'] }))
const suggestion = unwrap(await callApi(handler, 'commitMessage', { sessionId: SESSION, language: 'en' }))
check('AI drafts a convention-compliant message', suggestion.message === 'feat(core): 新增测试功能', suggestion)
check('AI reports the session model', suggestion.provider === 'mock' && suggestion.model === 'mock', suggestion)
check('the default convention requires a scope', suggestion.conventions.scopeRequired === true, suggestion.conventions)
check('the default convention lists the standard types', suggestion.conventions.types.includes('refactor') && suggestion.conventions.types.includes('ci'), suggestion.conventions.types)
check('the default convention caps the total message', suggestion.conventions.totalMaxLength === 500, suggestion.conventions.totalMaxLength)
const modelOptions = unwrap(await callApi(handler, 'modelOptions', { sessionId: SESSION }))
check('model options list the provider', modelOptions.providers.some((provider) => provider.provider === 'mock'), modelOptions.providers)
check('model options carry reasoning efforts', modelOptions.providers[0].models[0].efforts.length === 2, modelOptions.providers[0].models[0])
check('model options expose the session route', modelOptions.current !== null && modelOptions.current.provider === 'mock', modelOptions.current)
const modelInfo = unwrap(await callApi(handler, 'modelInfo', { sessionId: SESSION, provider: 'mock', model: 'mock' }))
check('model info lists reasoning efforts', modelInfo.efforts.length === 2 && modelInfo.efforts[1].id === 'high', modelInfo)
check('model info reports the default effort', modelInfo.defaultEffort === 'low', modelInfo.defaultEffort)
const badModelInfo = await callApi(handler, 'modelInfo', { sessionId: SESSION, provider: 'mock' })
check('model info requires provider and model', badModelInfo.status === 400 && badModelInfo.body.error.code === 'bad-request', badModelInfo.body)
const chosen = unwrap(await callApi(handler, 'commitMessage', {
  sessionId: SESSION,
  language: 'en',
  provider: 'mock',
  model: 'mock',
  reasoningEffort: 'high',
}))
check('the chosen model drafts the message', typeof chosen.message === 'string' && chosen.message.length > 0, chosen)
const chosenCall = llm.calls[llm.calls.length - 1]
check('the request carries the chosen model', chosenCall.provider === 'mock' && chosenCall.model === 'mock', chosenCall)
check('the request carries the chosen reasoning effort', chosenCall.reasoningEffort === 'high', chosenCall.reasoningEffort)
const longCommit = await callApi(handler, 'commit', { sessionId: SESSION, message: `fix(core): ${'长'.repeat(600)}` })
check('commit rejects an over-long message', longCommit.status === 400 && longCommit.body.error.code === 'message-too-long', longCommit.body)
const multiLineCommit = unwrap(await callApi(handler, 'commit', {
  sessionId: SESSION,
  message: 'fix(core): 修复提交信息长度校验\n\n- 总长度限制为 500 字符\n- 支持小点换行',
}))
check('a multi-line commit body is preserved', multiLineCommit.commit.subject === 'fix(core): 修复提交信息长度校验', multiLineCommit.commit)
check('the commit body keeps its bullets', git(repoDir, 'log', '-1', '--format=%B').includes('- 支持小点换行'))

console.log('commit message summary aggregation')
writeFileSync(join(repoDir, 'zeta.txt'), 'z\n')
writeFileSync(join(repoDir, 'alpha.txt'), 'a\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['zeta.txt', 'alpha.txt'] }))
const aggregated = unwrap(await callApi(handler, 'commitMessage', { sessionId: SESSION, language: 'en' }))
check('draft summary covers every staged file', aggregated.scope === 'staged' && Array.isArray(aggregated.files) && aggregated.files.length >= 2, aggregated.files?.length)
const summaryPaths = aggregated.files.map((file) => file.path)
check('draft summary is sorted by path', summaryPaths.every((path, index) => index === 0 || summaryPaths[index - 1] <= path), summaryPaths)
check('draft summary keeps the source path of each change', summaryPaths.includes('alpha.txt') && summaryPaths.includes('zeta.txt'), summaryPaths)
appendFileSync(join(repoDir, 'alpha.txt'), 'a2\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['alpha.txt'] }))
const aggregatedAgain = unwrap(await callApi(handler, 'commitMessage', { sessionId: SESSION, language: 'en' }))
const alphaEntries = aggregatedAgain.files.filter((file) => file.path === 'alpha.txt')
check('draft summary deduplicates a re-staged file', alphaEntries.length === 1 && alphaEntries[0].additions === 2, alphaEntries)

console.log('commit conventions')
const convDir = mkdtempSync(join(tmpdir(), 'dgd-conv-'))
execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: convDir })
git(convDir, 'config', 'user.email', 'conv@test.local')
git(convDir, 'config', 'user.name', 'conv')
const convCommit = (message) => {
  appendFileSync(join(convDir, 'a.txt'), `${message}\n`)
  git(convDir, 'add', 'a.txt')
  git(convDir, 'commit', '-qm', message)
}
convCommit('feat(auth): add login')
convCommit('fix: handle crash')
convCommit('chore: bump deps')
convCommit('docs: update readme')
appendFileSync(join(convDir, 'a.txt'), 'staged\n')
const convCtx = makeContext(convDir, { running: false })
plugin.apply(convCtx.ctx)
const convHandler = convCtx.handlers.get(route)
convCtx.llm.script.push('update stuff')
convCtx.llm.script.push('feat(auth): 新增登录表单')
const convResult = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('history makes the convention conventional', convResult.conventions.style === 'conventional', convResult.conventions)
check('repository types are listed', convResult.conventions.types.includes('feat') && convResult.conventions.types.includes('fix'), convResult.conventions.types)
check('an off-convention draft is retried', convResult.message === 'feat(auth): 新增登录表单', convResult.message)
check('the convention summary is reported', typeof convResult.conventions.summary === 'string' && convResult.conventions.summary.includes('conventional'), convResult.conventions.summary)
check('the default scope rule is enforced', convResult.conventions.scopeRequired === true, convResult.conventions)
check('the current history language stays Chinese', convResult.conventions.language === 'zh', convResult.conventions.language)

writeFileSync(join(convDir, 'commitlint.config.js'), "module.exports = { rules: { 'type-enum': [2, 'always', ['feat', 'fix']], 'header-max-length': [2, 'always', 24] } }\n")
convCtx.llm.script.push('chore(core): 不允许的类型')
convCtx.llm.script.push('fix(core): 修复崩溃问题')
const lintResult = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('commitlint types are enforced', lintResult.message === 'fix(core): 修复崩溃问题', lintResult.message)
check('commitlint types are reported', lintResult.conventions.types.join(',') === 'feat,fix', lintResult.conventions.types)
check('commitlint max length is reported', lintResult.conventions.maxLength === 24, lintResult.conventions.maxLength)
convCtx.llm.script.push('fix(core): 这是一个非常非常长的提交描述用来测试长度上限')
convCtx.llm.script.push('fix(core): 这是一个非常非常长的提交描述用来测试长度上限')
const trimmedConvention = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('an over-long draft is trimmed to the limit', trimmedConvention.message.length <= 24, trimmedConvention.message)

writeFileSync(join(convDir, '.dsh-git-dock.json'), JSON.stringify({ commit: { types: ['feat', 'fix'], language: 'zh', maxLength: 20 } }))
convCtx.llm.script.push('feat(ui): 新增登录表单')
const zhResult = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('a repository override sets the language', zhResult.conventions.language === 'zh', zhResult.conventions.language)
check('a repository override accepts a local draft', zhResult.message === 'feat(ui): 新增登录表单', zhResult.message)

convCtx.llm.script.push('feat(auth): 新增登录校验\n\n- 增加手机号校验\n- 补充登录单元测试')
const multi = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('a bulleted body is accepted', multi.message === 'feat(auth): 新增登录校验\n\n- 增加手机号校验\n- 补充登录单元测试', multi.message)
check('newlines survive the model round trip', multi.message.split('\n').length === 4, multi.message)
convCtx.llm.script.push('feat(auth): 新增登录校验\n\n随便写一段没有小点的内容')
convCtx.llm.script.push('feat(auth): 新增登录校验')
const retriedBody = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('a non-bulleted body is corrected', retriedBody.message === 'feat(auth): 新增登录校验', retriedBody.message)
const longBody = 'feat(auth): 新增登录校验\n\n'
  + Array.from({ length: 12 }, (_, index) => `- 第 ${index + 1} 条：${'这是一段很长的说明文字'.repeat(4)}`).join('\n')
convCtx.llm.script.push(longBody)
convCtx.llm.script.push(longBody)
const trimmedBody = unwrap(await callApi(convHandler, 'commitMessage', { sessionId: SESSION }))
check('an over-long body is trimmed to the total limit', trimmedBody.message.length <= 500, trimmedBody.message.length)
check('trimming keeps the subject line', trimmedBody.message.startsWith('feat(auth): 新增登录校验'), trimmedBody.message)

console.log('commit message output budget')
const draftDir = mkdtempSync(join(tmpdir(), 'dgd-draft-'))
execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: draftDir })
git(draftDir, 'config', 'user.email', 'draft@test.local')
git(draftDir, 'config', 'user.name', 'draft')
writeFileSync(join(draftDir, 'draft.txt'), 'base\n')
git(draftDir, 'add', 'draft.txt')
git(draftDir, 'commit', '-qm', 'base')
appendFileSync(join(draftDir, 'draft.txt'), 'staged change\n')
git(draftDir, 'add', 'draft.txt')
const draftCtx = makeContext(draftDir, { running: false })
plugin.apply(draftCtx.ctx)
const draftHandler = draftCtx.handlers.get(route)
const draftCalls = () => draftCtx.llm.calls.length

const firstDraft = unwrap(await callApi(draftHandler, 'commitMessage', { sessionId: SESSION }))
check('a draft asks for a larger output budget', draftCtx.llm.calls[0].maxTokens === 2048, draftCtx.llm.calls[0].maxTokens)
check('a normal draft still returns the model text', firstDraft.message === 'feat(core): 新增测试功能', firstDraft.message)

// Simulate a reasoning model spending the whole budget on hidden thinking.
draftCtx.llm.script.push({
  text: '',
  reasoning: 'thinking about the diff',
  reason: { kind: 'max-tokens', maxTokens: 2048 },
  usage: { inputTokens: 900, outputTokens: 2048, reasoningTokens: 2048 },
})
draftCtx.llm.script.push({ text: 'feat(core): 重试后生成提交信息', reason: { kind: 'stop' } })
const beforeRetry = draftCalls()
const retried = unwrap(await callApi(draftHandler, 'commitMessage', { sessionId: SESSION }))
check('an empty draft is retried with a larger budget', draftCalls() - beforeRetry === 2 && draftCtx.llm.calls[beforeRetry].maxTokens === 2048 && draftCtx.llm.calls[beforeRetry + 1].maxTokens === 4096, draftCtx.llm.calls.slice(beforeRetry).map((call) => call.maxTokens))
check('the retried draft is used', retried.message === 'feat(core): 重试后生成提交信息', retried.message)

draftCtx.llm.script.push({
  text: '',
  reasoning: 'still thinking',
  reason: { kind: 'max-tokens', maxTokens: 2048 },
  usage: { inputTokens: 900, outputTokens: 2048, reasoningTokens: 2048 },
})
draftCtx.llm.script.push({
  text: '',
  reasoning: 'still thinking after the retry',
  reason: { kind: 'max-tokens', maxTokens: 4096 },
  usage: { inputTokens: 900, outputTokens: 4096, reasoningTokens: 4096 },
})
const emptyBoth = await callApi(draftHandler, 'commitMessage', { sessionId: SESSION })
check('a model that only reasons reports no visible text', emptyBoth.status === 502 && emptyBoth.body.error.code === 'llm-empty-response', emptyBoth.body)
check('the empty-response error carries finish and usage facts', emptyBoth.body.error.details?.finish === 'max-tokens' && emptyBoth.body.error.details?.maxTokens === 4096 && emptyBoth.body.error.details?.usage?.reasoningTokens === 4096, emptyBoth.body.error.details)
check('the empty-response message names the budget', /no visible text/.test(emptyBoth.body.error.message) && /4096/.test(emptyBoth.body.error.message), emptyBoth.body.error.message)

draftCtx.llm.script.push({ text: 'feat(core): 被截断', reason: { kind: 'max-tokens', maxTokens: 2048 } })
draftCtx.llm.script.push({ text: 'feat(core): 重试后完整提交信息', reason: { kind: 'stop' } })
const beforeTruncated = draftCalls()
const recovered = unwrap(await callApi(draftHandler, 'commitMessage', { sessionId: SESSION }))
check('a truncated draft is retried with the larger budget', draftCalls() - beforeTruncated === 2 && draftCtx.llm.calls[beforeTruncated + 1].maxTokens === 4096, draftCtx.llm.calls.slice(beforeTruncated).map((call) => call.maxTokens))
check('the retried draft replaces the truncated text', recovered.message === 'feat(core): 重试后完整提交信息', recovered.message)

draftCtx.llm.script.push({ text: '', reason: { kind: 'error', failure: { message: 'upstream error: temperature unsupported', code: 'BAD_REQUEST' } } })
const providerError = await callApi(draftHandler, 'commitMessage', { sessionId: SESSION })
check('a provider failure keeps the llm-failed code', providerError.status === 502 && providerError.body.error.code === 'llm-failed', providerError.body)
check('a provider failure keeps the provider message', /temperature unsupported/.test(providerError.body.error.message), providerError.body.error.message)
check('a provider failure carries the finish reason', providerError.body.error.details?.finish === 'error', providerError.body.error.details)

draftCtx.llm.script.push({ text: 'update stuff', reason: { kind: 'stop' } })
draftCtx.llm.script.push({ text: 'feat: 缺少模块范围', reason: { kind: 'max-tokens', maxTokens: 4096 } })
const stillTruncated = await callApi(draftHandler, 'commitMessage', { sessionId: SESSION })
check('a message still cut off after one correction is reported', stillTruncated.status === 502 && stillTruncated.body.error.code === 'llm-truncated', stillTruncated.body)
check('the truncation error names the output cap', /4096/.test(stillTruncated.body.error.message), stillTruncated.body.error.message)

const draftAudit = readFileSync(join(SMOKE_DSH_HOME, 'dsh-git-dock', 'audit.jsonl'), 'utf8')
  .trim().split('\n').map((line) => JSON.parse(line)).filter((entry) => entry.action === 'commit.draft')
check('draft outcomes are audited with finish and usage', draftAudit.some((entry) => entry.result === 'llm-empty-response' && entry.details?.finish === 'max-tokens' && entry.details?.usage?.reasoningTokens === 4096), draftAudit)
check('truncated drafts are audited', draftAudit.some((entry) => entry.result === 'llm-truncated' && entry.details?.maxTokens === 4096), draftAudit)
check('successful drafts are audited', draftAudit.some((entry) => entry.result === 'ok' && entry.details?.finish === 'stop'), draftAudit.filter((entry) => entry.result === 'ok'))
rmSync(draftDir, { recursive: true, force: true })

console.log('commit convention config')
const defaultConv = unwrap(await callApi(handler, 'convention', { sessionId: SESSION }))
check('default convention has no subject limit', defaultConv.effective.maxLength === null, defaultConv.effective.maxLength)
check('default convention caps the total at 500', defaultConv.effective.totalMaxLength === 500, defaultConv.effective.totalMaxLength)
check('default convention requires a scope', defaultConv.effective.scopeRequired === true)
const savedConv = unwrap(await callApi(handler, 'convention.save', {
  sessionId: SESSION,
  commit: { types: ['feat', 'fix'], scopeRequired: false, language: 'zh', maxLength: 30, totalMaxLength: 300, vague: ['update'] },
}))
check('saving applies the new types', savedConv.effective.types.join(',') === 'feat,fix', savedConv.effective.types)
check('saving applies the lengths', savedConv.effective.maxLength === 30 && savedConv.effective.totalMaxLength === 300, savedConv.effective)
check('saving records the source', savedConv.effective.sources.includes('saved-config'), savedConv.effective.sources)
const rereadConv = unwrap(await callApi(handler, 'convention', { sessionId: SESSION }))
check('the saved config is persisted', rereadConv.effective.types.join(',') === 'feat,fix', rereadConv.effective.types)
appendFileSync(join(repoDir, 'main-only.txt'), 'saved config\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['main-only.txt'] }))
llm.script.push('chore(core): 更新一些内容')
llm.script.push('fix: 修复问题')
const savedDraft = unwrap(await callApi(handler, 'commitMessage', { sessionId: SESSION }))
check('saved config drives generation', savedDraft.message === 'fix: 修复问题', savedDraft.message)
check('saved config drops the scope requirement', savedDraft.conventions.scopeRequired === false, savedDraft.conventions.scopeRequired)
const savedCommitLimit = await callApi(handler, 'commit', { sessionId: SESSION, message: `fix(core): ${'长'.repeat(300)}` })
check('saved total limit is enforced on commit', savedCommitLimit.status === 400 && savedCommitLimit.body.error.code === 'message-too-long', savedCommitLimit.body)
const resetConv = unwrap(await callApi(handler, 'convention.save', { sessionId: SESSION, reset: true }))
check('reset restores the defaults', resetConv.effective.maxLength === null && resetConv.effective.totalMaxLength === 500 && resetConv.effective.types.includes('chore'), resetConv.effective)
check('reset clears the saved value', resetConv.saved === null)

console.log('A0 request id, audit, dual status')
const repoResponse = await callApi(handler, 'repo', { sessionId: SESSION })
check('success responses carry a request id', typeof repoResponse.body.requestId === 'string' && repoResponse.body.requestId !== '', repoResponse.body.requestId)
const errorResponse = await callApi(handler, 'pull', { sessionId: 'missing-session' })
check('error responses carry a request id', typeof errorResponse.body.requestId === 'string' && errorResponse.body.requestId !== '', errorResponse.body.requestId)
const auditPath = join(SMOKE_DSH_HOME, 'dsh-git-dock', 'audit.jsonl')
check('dangerous operations are audited', existsSync(auditPath) && readFileSync(auditPath, 'utf8').includes('"action":"discard"'), existsSync(auditPath))
appendFileSync(join(repoDir, 'dual.txt'), 'one\n')
unwrap(await callApi(handler, 'stage', { sessionId: SESSION, paths: ['dual.txt'] }))
appendFileSync(join(repoDir, 'dual.txt'), 'two\n')
const dualChanges = unwrap(await callApi(handler, 'changes', { sessionId: SESSION, scope: 'worktree' }))
const dualFile = dualChanges.files.find((file) => file.path === 'dual.txt')
check('files expose index and worktree status', dualFile !== undefined && dualFile.indexStatus === 'A' && dualFile.worktreeStatus === 'M', dualFile)

console.log('A1 repository registry')
const samePath = (left, right) => typeof left === 'string' && typeof right === 'string'
  && left.replace(/\\/g, '/').toLowerCase() === right.replace(/\\/g, '/').toLowerCase()
const initialRegistry = unwrap(await callApi(handler, 'repositoryList', { sessionId: SESSION }))
check('registry can be listed', Array.isArray(initialRegistry.repositories), initialRegistry.repositories)
const registered = unwrap(await callApi(handler, 'repositoryAdd', { sessionId: SESSION, path: repoDir }))
check('repository can be registered and becomes active', registered.repositories.some((entry) => samePath(entry.path, repoDir) && entry.active === true), registered.repositories)
const invalid = await callApi(handler, 'repositoryValidate', { sessionId: SESSION, path: join(repoDir, 'does-not-exist') })
check('invalid repository paths are reported', invalid.body.value.valid === false && invalid.body.value.code === 'path-missing', invalid.body.value)
const secondDir = mkdtempSync(join(tmpdir(), 'dgd-second-'))
git(secondDir, 'init', '-q')
const secondRegistered = unwrap(await callApi(handler, 'repositoryAdd', { sessionId: SESSION, path: secondDir }))
const secondEntry = secondRegistered.repositories.find((entry) => samePath(entry.path, secondDir))
check('a second repository can be registered', secondEntry !== undefined && secondEntry.active === true, secondEntry)
const overridden = unwrap(await callApi(handler, 'repo', { sessionId: SESSION }))
check('routes target the selected repository', samePath(overridden.repo.repoRoot, secondDir), overridden.repo.repoRoot)
const backToSession = unwrap(await callApi(handler, 'repositorySession', { sessionId: SESSION }))
check('the session directory can be restored', samePath(backToSession.repo.repoRoot, repoDir), backToSession.repo.repoRoot)
const removed = unwrap(await callApi(handler, 'repositoryRemove', { sessionId: SESSION, repositoryId: secondEntry.id }))
check('registry entries can be removed', removed.repositories.every((entry) => entry.id !== secondEntry.id), removed.repositories)
rmSync(secondDir, { recursive: true, force: true })

console.log('in-progress operation')
writeFileSync(join(repoDir, '.git', 'MERGE_HEAD'), `${created.repo.head}\n`)
const duringMerge = unwrap(await callApi(handler, 'repo', { sessionId: SESSION })).repo
check('merge detected', duringMerge.operation === 'merge', duringMerge.operation)
const blocked = await callApi(handler, 'switch', { sessionId: SESSION, branch: 'main', expectHead: duringMerge.head })
check('switch blocked during merge', blocked.status === 409 && blocked.body.error.code === 'operation-in-progress', blocked.body)
await rm(join(repoDir, '.git', 'MERGE_HEAD'), { force: true })

console.log('non-repository directory')
const plain = mkdtempSync(join(tmpdir(), 'dgd-plain-'))
const plainCtx = makeContext(plain, { running: false })
const plainHandlers = plainCtx.handlers
plugin.apply(plainCtx.ctx)
const plainHandler = plainHandlers.get(route)
const notRepo = await callApi(plainHandler, 'repo', { sessionId: SESSION })
check('non-repository answers not-repo', notRepo.status === 409 && notRepo.body.error.code === 'not-repo', notRepo.body)

console.log('A4 history / branches / tags / stash / revert / reset')
const historyValue = unwrap(await callApi(handler, 'history', { sessionId: SESSION, limit: 5 }))
check('history returns commits and a total', Array.isArray(historyValue.commits) && historyValue.commits.length > 0 && historyValue.total >= historyValue.commits.length, historyValue.total)
const latestCommit = historyValue.commits[0]
const detail = unwrap(await callApi(handler, 'commitDetail', { sessionId: SESSION, commit: latestCommit.id }))
check('commit detail lists files', Array.isArray(detail.files) && detail.files.length > 0, detail.files)
const compareValue = unwrap(await callApi(handler, 'compare', { sessionId: SESSION, base: 'main', target: 'conflict-side' }))
check('compare reports divergence', typeof compareValue.ahead === 'number' && typeof compareValue.behind === 'number', compareValue)
const renamed = unwrap(await callApi(handler, 'branchRename', { sessionId: SESSION, from: 'feature-2', to: 'feature-renamed' }))
check('branch can be renamed', renamed.branches.local.some((branch) => branch.name === 'feature-renamed'), renamed.branches.local.map((b) => b.name))
const deleteCurrent = await callApi(handler, 'branchDelete', { sessionId: SESSION, name: 'main' })
check('the checked-out branch cannot be deleted', deleteCurrent.status === 409 && deleteCurrent.body.error.code === 'current-branch', deleteCurrent.body)
const deletedBranch = unwrap(await callApi(handler, 'branchDelete', { sessionId: SESSION, name: 'feature-renamed', confirmed: true }))
check('branch can be deleted', deletedBranch.branches.local.every((branch) => branch.name !== 'feature-renamed'), deletedBranch.branches.local.map((b) => b.name))
const tagCreated = unwrap(await callApi(handler, 'tagCreate', { sessionId: SESSION, name: 'v-smoke', message: 'smoke tag', ref: 'HEAD' }))
check('tag is created', tagCreated.repo.operation === 'none', tagCreated.repo.operation)
const tags = unwrap(await callApi(handler, 'tagList', { sessionId: SESSION }))
check('tag list contains the new tag', tags.tags.some((tag) => tag.name === 'v-smoke'), tags.tags)
unwrap(await callApi(handler, 'tagDelete', { sessionId: SESSION, name: 'v-smoke' }))
const afterTagDelete = unwrap(await callApi(handler, 'tagList', { sessionId: SESSION }))
check('tag can be deleted', afterTagDelete.tags.every((tag) => tag.name !== 'v-smoke'), afterTagDelete.tags)
writeFileSync(join(repoDir, 'stash-me.txt'), 'stashed\n')
const stashSaved = unwrap(await callApi(handler, 'stashSave', { sessionId: SESSION, message: 'smoke stash' }))
check('stash entry appears', stashSaved.entries.length > 0, stashSaved.entries)
check('stashing cleared the worktree', git(repoDir, 'status', '--porcelain', '--', 'stash-me.txt') === '', git(repoDir, 'status', '--porcelain', '--', 'stash-me.txt'))
const stashRef = stashSaved.entries[0].ref
const stashApplied = unwrap(await callApi(handler, 'stashApply', { sessionId: SESSION, ref: stashRef, drop: true }))
check('stash pop restores the file', readFileSync(join(repoDir, 'stash-me.txt'), 'utf8').includes('stashed') && stashApplied.entries.length === 0, stashApplied.entries)
rmSync(join(repoDir, 'stash-me.txt'), { force: true })
const headBeforeRevert = git(repoDir, 'rev-parse', 'HEAD').trim()
writeFileSync(join(repoDir, 'revert-me.txt'), 'to revert\n')
git(repoDir, 'add', 'revert-me.txt')
git(repoDir, 'commit', '-qm', 'revert me')
const reverted = unwrap(await callApi(handler, 'revert', { sessionId: SESSION, commit: git(repoDir, 'rev-parse', 'HEAD').trim(), confirmed: true }))
check('revert creates a commit', reverted.repo.head !== headBeforeRevert && !existsSync(join(repoDir, 'revert-me.txt')), reverted.repo.head)
const softReset = unwrap(await callApi(handler, 'reset', { sessionId: SESSION, commit: headBeforeRevert, mode: 'soft', confirmed: true }))
check('soft reset moves HEAD back', softReset.repo.head === headBeforeRevert && softReset.repo.operation === 'none', softReset.repo.head)
git(repoDir, 'reset', '-q', '--hard', headBeforeRevert)
const hardRefused = await callApi(handler, 'reset', { sessionId: SESSION, commit: headBeforeRevert, mode: 'hard' })
check('hard reset needs confirmation', hardRefused.status === 409 && hardRefused.body.error.code === 'confirm-required', hardRefused.body)
git(repoDir, 'switch', '-qc', 'cherry-src')
writeFileSync(join(repoDir, 'cherry.txt'), 'cherry\n')
git(repoDir, 'add', 'cherry.txt')
git(repoDir, 'commit', '-qm', 'cherry source')
const cherryCommit = git(repoDir, 'rev-parse', 'HEAD').trim()
git(repoDir, 'switch', '-q', 'main')
const cherry = unwrap(await callApi(handler, 'cherryPick', { sessionId: SESSION, commits: [cherryCommit], confirmed: true }))
check('cherry-pick applies a commit', cherry.repo.operation === 'none' && existsSync(join(repoDir, 'cherry.txt')), cherry.repo.operation)
git(repoDir, 'checkout', '--', 'cherry.txt')
const rebaseTarget = unwrap(await callApi(handler, 'rebase', { sessionId: SESSION, target: 'main', confirmed: true }))
check('rebase completes when clean', rebaseTarget.repo.operation === 'none', rebaseTarget.repo.operation)
const continueWithoutSequence = await callApi(handler, 'sequenceContinue', { sessionId: SESSION })
check('continue refuses without a sequence', continueWithoutSequence.status === 409 && continueWithoutSequence.body.error.code === 'no-operation', continueWithoutSequence.body)

console.log('branch delete (preview, safe, forced, protected, worktree)')
const delRoot = mkdtempSync(join(tmpdir(), 'dgd-del-'))
const delRepo = join(delRoot, 'repo')
mkdirSync(delRepo, { recursive: true })
git(delRepo, 'init', '-q', '-b', 'main')
git(delRepo, 'config', 'user.email', 'del@test.local')
git(delRepo, 'config', 'user.name', 'del')
writeFileSync(join(delRepo, 'base.txt'), 'base\n')
git(delRepo, 'add', 'base.txt')
git(delRepo, 'commit', '-qm', 'base')
git(delRepo, 'switch', '-qc', 'merged-branch')
writeFileSync(join(delRepo, 'merged.txt'), 'merged\n')
git(delRepo, 'add', 'merged.txt')
git(delRepo, 'commit', '-qm', 'merged work')
git(delRepo, 'switch', '-q', 'main')
git(delRepo, 'merge', '--no-ff', '-qm', 'merge merged-branch', 'merged-branch')
git(delRepo, 'switch', '-qc', 'unmerged-branch')
writeFileSync(join(delRepo, 'unmerged.txt'), 'unmerged\n')
git(delRepo, 'add', 'unmerged.txt')
git(delRepo, 'commit', '-qm', 'unmerged work')
const unmergedHead = git(delRepo, 'rev-parse', 'HEAD').trim()
git(delRepo, 'switch', '-q', 'main')
git(delRepo, 'branch', 'wt-branch')
const wtDir = join(delRoot, 'wt')
git(delRepo, 'worktree', 'add', '-q', wtDir, 'wt-branch')
const delEnv = makeContext(delRepo, { running: false })
plugin.apply(delEnv.ctx)
const delRoute = [...delEnv.handlers.keys()].find((path) => path.startsWith('/plugins/dsh-git-dock/api'))
const delHandler = delEnv.handlers.get(delRoute)

const previewMerged = unwrap(await callApi(delHandler, 'branchDeletePreview', { sessionId: SESSION, name: 'merged-branch' })).branch
check('preview: merged branch is merged with 0 ahead', previewMerged.merged === true && previewMerged.ahead === 0 && previewMerged.current === false, previewMerged)
const previewUnmerged = unwrap(await callApi(delHandler, 'branchDeletePreview', { sessionId: SESSION, name: 'unmerged-branch' })).branch
check('preview: unmerged branch reports ahead count and head', previewUnmerged.merged === false && previewUnmerged.ahead === 1 && previewUnmerged.head === unmergedHead, previewUnmerged)
const previewMain = unwrap(await callApi(delHandler, 'branchDeletePreview', { sessionId: SESSION, name: 'main' })).branch
check('preview: main is current and protected', previewMain.protected === true && previewMain.current === true, previewMain)
const previewWt = unwrap(await callApi(delHandler, 'branchDeletePreview', { sessionId: SESSION, name: 'wt-branch' })).branch
check('preview: worktree branch is checked out', previewWt.checkedOut === true && previewWt.worktrees.length > 0, previewWt)
const missingPreview = await callApi(delHandler, 'branchDeletePreview', { sessionId: SESSION, name: 'no-such-branch' })
check('preview: unknown branch is refused', missingPreview.status === 404 && missingPreview.body.error.code === 'unknown-branch', missingPreview.body)

const delCurrent = await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'main', confirmed: true })
check('delete current branch is refused', delCurrent.status === 409 && delCurrent.body.error.code === 'current-branch', delCurrent.body)
const delWt = await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'wt-branch', confirmed: true, force: true })
check('delete branch checked out in a worktree is refused with branch-in-worktree',
  delWt.status === 409 && delWt.body.error.code === 'branch-in-worktree' && Array.isArray(delWt.body.error.details?.worktrees), delWt.body)
const delUnmerged = await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'unmerged-branch', confirmed: true })
check('safe delete refuses unmerged branch with its ahead count',
  delUnmerged.status === 409 && delUnmerged.body.error.code === 'branch-not-merged' && delUnmerged.body.error.details?.unmergedCount === 1, delUnmerged.body)
const delForceUnconfirmed = await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'unmerged-branch', force: true })
check('forced delete without confirmation is refused', delForceUnconfirmed.status === 409 && delForceUnconfirmed.body.error.code === 'branch-not-merged', delForceUnconfirmed.body)

git(delRepo, 'switch', '-qc', 'stay-branch')
const delProtected = await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'main', confirmed: true })
check('protected branch needs allowProtected', delProtected.status === 409 && delProtected.body.error.code === 'protected-branch', delProtected.body)
git(delRepo, 'branch', 'master', 'main')
const delMaster = await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'master', confirmed: true, allowProtected: true })
check('protected branch deletes when allowProtected is confirmed', delMaster.status === 200, delMaster.body)
const delMerged = unwrap(await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'merged-branch', confirmed: true }))
check('merged branch deletes safely',
  delMerged.deleted?.name === 'merged-branch' && delMerged.deleted?.forced === false
  && delMerged.branches.local.every((branch) => branch.name !== 'merged-branch'), delMerged.deleted)
const delForced = unwrap(await callApi(delHandler, 'branchDelete', { sessionId: SESSION, name: 'unmerged-branch', force: true, confirmed: true }))
check('forced delete removes the unmerged branch and keeps a backup ref',
  delForced.deleted?.forced === true && typeof delForced.deleted?.backupRef === 'string'
  && delForced.deleted.backupRef.startsWith('refs/dsh/backup/'), delForced.deleted)
let backupHead = ''
try {
  backupHead = git(delRepo, 'rev-parse', `${delForced.deleted.backupRef}^{commit}`).trim()
} catch {
  backupHead = ''
}
check('backup ref points at the deleted branch head', backupHead === unmergedHead, backupHead)
let auditRecord = null
try {
  const lines = readFileSync(join(SMOKE_DSH_HOME, 'dsh-git-dock', 'audit.jsonl'), 'utf8').trim().split('\n')
  auditRecord = lines.map((line) => JSON.parse(line)).reverse().find((record) => record.action === 'branch.delete' && record.branch === 'unmerged-branch') ?? null
} catch {
  auditRecord = null
}
check('audit records the forced delete with its backup ref',
  auditRecord !== null && auditRecord.result === 'forced' && auditRecord.backupRef === delForced.deleted.backupRef, auditRecord)
try {
  git(delRepo, 'worktree', 'remove', '--force', wtDir)
} catch {
  // The directory is removed with delRoot below either way.
}
rmSync(delRoot, { recursive: true, force: true })

console.log('repository scan (recursive, cached)')
const scanRoot = mkdtempSync(join(tmpdir(), 'dgd-scan-'))
const outsideRepo = mkdtempSync(join(tmpdir(), 'dgd-scan-out-'))
function initRepoAt(dir, branch) {
  mkdirSync(dir, { recursive: true })
  git(dir, 'init', '-q', '-b', 'main')
  git(dir, 'config', 'user.email', 'scan@test.local')
  git(dir, 'config', 'user.name', 'scan')
  writeFileSync(join(dir, 'f.txt'), 'x\n')
  git(dir, 'add', 'f.txt')
  git(dir, 'commit', '-qm', 'scan init')
  if (branch !== undefined) git(dir, 'switch', '-qc', branch)
  return dir
}
const scanAlpha = initRepoAt(join(scanRoot, 'alpha'))
const scanBeta = initRepoAt(join(scanRoot, 'team', 'beta'), 'feature-scan')
initRepoAt(join(scanRoot, 'team', 'deep', 'gamma'))
initRepoAt(join(scanRoot, 'l1', 'l2', 'l3', 'repo-d4'))
initRepoAt(join(scanRoot, 'l1', 'l2', 'l3', 'l4', 'repo-d5'))
const scanParent = initRepoAt(join(scanRoot, 'parent-repo'))
initRepoAt(join(scanParent, 'inner-repo'))
initRepoAt(join(scanRoot, 'node_modules', 'nested-repo'))
initRepoAt(outsideRepo)
let linkCreated = false
try {
  symlinkSync(outsideRepo, join(scanRoot, 'link-out'), 'junction')
  linkCreated = true
} catch {
  linkCreated = false
}
const scanEnv = makeContext(scanRoot, { running: false })
plugin.apply(scanEnv.ctx)
const scanRoute = [...scanEnv.handlers.keys()].find((path) => path.startsWith('/plugins/dsh-git-dock/api'))
const scanHandler = scanEnv.handlers.get(scanRoute)

const scanFirst = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
const scanRelatives = scanFirst.repositories.map((repo) => repo.relative)
check('scan finds repos recursively, sorted by relative path',
  JSON.stringify(scanRelatives) === JSON.stringify(['alpha', 'l1/l2/l3/repo-d4', 'parent-repo', 'team/beta', 'team/deep/gamma']),
  scanRelatives)
check('scan reports the canonical scan root', scanFirst.root === realpathSync(scanRoot), scanFirst.root)
check('scan reports branch names', scanFirst.repositories.find((r) => r.relative === 'team/beta')?.branch === 'feature-scan'
  && scanFirst.repositories.find((r) => r.relative === 'alpha')?.branch === 'main', scanFirst.repositories)
check('scan stops at a repository (nested repo not listed)', scanFirst.repositories.every((r) => r.relative !== 'parent-repo/inner-repo'), scanRelatives)
check('scan skips ignored directories', scanFirst.repositories.every((r) => !r.relative.includes('node_modules')), scanRelatives)
check('scan respects the depth limit (depth 4 in, depth 5 out)',
  scanRelatives.includes('l1/l2/l3/repo-d4') && !scanRelatives.includes('l1/l2/l3/l4/repo-d5'), scanRelatives)
check('scan skips symlinked directories', linkCreated === false || scanFirst.repositories.every((r) => !r.relative.includes('link-out')), scanRelatives)
check('first scan is not cached and uses the 30s default TTL',
  scanFirst.cache.hit === false && scanFirst.cache.ttlMs === 30000 && scanFirst.config.maxDepth === 4, scanFirst.cache)
const scanSecond = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
check('second scan is served from cache', scanSecond.cache.hit === true, scanSecond.cache)
const scanRefreshed = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION, refresh: true }))
check('manual refresh clears the cache and rescans', scanRefreshed.cache.hit === false && scanRefreshed.cache.entries === 1, scanRefreshed.cache)

// Registry changes and git writes must invalidate the cached scan.
unwrap(await callApi(scanHandler, 'repositoryAdd', { sessionId: SESSION, path: scanAlpha }))
const scanAfterAdd = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
check('adding a repository invalidates the scan cache', scanAfterAdd.cache.hit === false, scanAfterAdd.cache)
const scanLookupAfterAdd = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION, refresh: true }))
check('registered repo is annotated in the scan', scanLookupAfterAdd.repositories.find((r) => r.relative === 'alpha')?.registered === true,
  scanLookupAfterAdd.repositories)
git(scanAlpha, 'branch', 'scan-alt')
unwrap(await callApi(scanHandler, 'switch', {
  sessionId: SESSION, branch: 'scan-alt', expectHead: git(scanAlpha, 'rev-parse', 'HEAD').trim(), confirmed: true,
}))
const scanAfterSwitch = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
check('a git write invalidates the scan cache', scanAfterSwitch.cache.hit === false, scanAfterSwitch.cache)
check('rescan shows the new branch', scanAfterSwitch.repositories.find((r) => r.relative === 'alpha')?.branch === 'scan-alt',
  scanAfterSwitch.repositories)
check('rescan marks the active repository', scanAfterSwitch.repositories.find((r) => r.relative === 'alpha')?.active === true,
  scanAfterSwitch.repositories)
const alphaId = scanAfterSwitch.repositories.find((r) => r.relative === 'alpha')?.repositoryId
unwrap(await callApi(scanHandler, 'repositoryRemove', { sessionId: SESSION, repositoryId: alphaId }))
const scanAfterRemove = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
check('removing a repository invalidates the scan cache', scanAfterRemove.cache.hit === false, scanAfterRemove.cache)

// Config changes the scan depth and is part of the cache key.
mkdirSync(join(SMOKE_DSH_HOME, 'dsh-git-dock'), { recursive: true })
writeFileSync(join(SMOKE_DSH_HOME, 'dsh-git-dock', 'scan-config.json'), JSON.stringify({ maxDepth: 1, ignoreDirs: ['node_modules', '.git'], cacheTtlMs: 30000 }))
const scanShallow = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
check('scan-config.json lowers the depth and changes the cache key',
  scanShallow.config.maxDepth === 1 && scanShallow.cache.hit === false
  && JSON.stringify(scanShallow.repositories.map((r) => r.relative)) === JSON.stringify(['alpha', 'parent-repo']),
  { config: scanShallow.config, cache: scanShallow.cache, rel: scanShallow.repositories.map((r) => r.relative) })
rmSync(join(SMOKE_DSH_HOME, 'dsh-git-dock', 'scan-config.json'), { force: true })
process.env.DSH_GIT_DOCK_SCAN_TTL_MS = '0'
const scanNoCacheA = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION, refresh: true }))
const scanNoCacheB = unwrap(await callApi(scanHandler, 'repositoryScan', { sessionId: SESSION }))
check('a zero TTL disables caching', scanNoCacheA.cache.hit === false && scanNoCacheB.cache.hit === false && scanNoCacheB.cache.entries === 0,
  { a: scanNoCacheA.cache, b: scanNoCacheB.cache })
delete process.env.DSH_GIT_DOCK_SCAN_TTL_MS

rmSync(scanRoot, { recursive: true, force: true })
rmSync(outsideRepo, { recursive: true, force: true })

rmSync(repoDir, { recursive: true, force: true })
rmSync(plain, { recursive: true, force: true })
rmSync(SMOKE_DSH_HOME, { recursive: true, force: true })

console.log(failures.length === 0 ? '\nall checks passed' : `\n${failures.length} check(s) failed`)
process.exitCode = failures.length === 0 ? 0 : 1
