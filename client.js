/**
 * dsh-git-dock — browser half.
 *
 * Renders the always-on Git entry under the composer card
 * (`conversation.composer.dock`) and its branch panel, which lives in
 * `shell.overlay` so the docked composer cannot clip it.
 *
 * The two halves share one tiny module-level store; the panel is positioned
 * from the chip's viewport rectangle and closes on outside press / Escape.
 * All data comes from the Host's fenced route prefix; the browser never names
 * a filesystem path.
 *
 * @module dsh-git-dock/client
 */
window.__ModuleLoader__.load({
  id: 'dsh-git-dock',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace of this plugin. */
    const NS = 'gitDock'
    const STYLE_ID = 'dsh-git-dock-style'
    const CHIP_ATTR = 'data-dsh-git-dock-chip'
    const PANEL_WIDTH = 360
    const POLL_MS = 20000

    /** Right-sidebar tab type owned by this plugin. */
    const CHANGES_KIND = 'git-dock-changes'
    const CHANGES_TAB_ID = 'dsh-git-dock:changes'

    /** Flat dictionaries: `zh`/`en`, plus the keys the UI needs. */
    const DICT = {
      zh: {
        'chip.loading': '读取分支…',
        'chip.detached': '游离 HEAD',
        'chip.changed': '{n} 个文件变化',
        'chip.ahead': '领先 {n}',
        'chip.behind': '落后 {n}',
        'chip.gitMissing': 'Git 不可用',
        'chip.error': 'Git 状态读取失败，点击重试',
        'chip.title': 'Git 分支',
        'panel.title': 'Git 分支',
        'panel.search': '搜索分支',
        'panel.current': '当前分支',
        'panel.local': '本地分支',
        'panel.remote': '远程分支',
        'panel.remoteHint': '远程分支（仅展示）',
        'panel.createConfirm': '仍要创建',
        'panel.newBranch': '新建分支',
        'panel.name': '分支名称',
        'panel.namePlaceholder': '例如 feature/login',
        'panel.from': '起点',
        'panel.fromPlaceholder': '默认为当前 HEAD',
        'panel.create': '创建并切换',
        'panel.cancel': '取消',
        'panel.switch': '切换',
        'panel.refresh': '刷新',
        'panel.empty': '没有匹配的分支',
        'panel.loading': '加载中…',
        'panel.switching': '切换中…',
        'panel.creating': '创建中…',
        'panel.runningWarn': '会话正在运行，切换分支会改变工作区文件，可能影响正在进行的任务。',
        'panel.runningConfirm': '仍要切换',
        'panel.operation': '仓库有进行中的 {op}，请先完成或中止操作。',
        'panel.dirty': '{n} 个文件变化',
        'panel.detachedHint': '当前处于游离 HEAD，切换到任意分支即可恢复。',
        'op.merge': '合并',
        'op.rebase': '变基',
        'op.cherry-pick': '拣选',
        'op.revert': '回滚',
        'op.bisect': '二分排查',
        'panel.noUpstream': '未设置上游',
        'panel.upstream': '上游 {name}',
        'panel.aheadBehind': '↑{ahead} ↓{behind}',
        'panel.branchExists': '分支已存在',
        'panel.stale': '仓库状态已变化，已刷新，请重试。',
        'panel.notRepo': '当前目录不是 Git 仓库',
        'panel.noSession': '没有活动会话',
        'panel.error': '操作失败',
        'time.now': '刚刚',
        'time.minutes': '{n} 分钟前',
        'time.hours': '{n} 小时前',
        'time.days': '{n} 天前',
        'err.not-repo': '当前会话目录不是 Git 仓库',
        'err.git-missing': '未找到 git 命令，请先安装 Git 并加入 PATH',
        'err.session-not-found': '会话不在运行中，请重新打开会话',
        'err.no-cwd': '会话没有工作目录',
        'err.timeout': 'Git 命令超时',
        'err.stale': '仓库状态已变化，请重试',
        'err.running': '会话正在运行，需要再次确认',
        'err.operation-in-progress': '有进行中的合并/变基，请先完成或中止',
        'err.unknown-branch': '本地分支不存在',
        'err.branch-exists': '分支已存在',
        'err.invalid-name': '分支名不合法',
        'err.unknown-ref': '起点不存在',
        'err.forbidden': '请求被拒绝',
        'err.not-found': '接口不存在',
        'err.bad-request': '请求参数不合法',
        'err.too-large': '请求或输出过大',
        'err.git-error': 'Git 命令执行失败',
        'err.internal': '插件内部错误',
        'err.no-base': '无法确定基线分支，请手动选择',
        'err.same-base': '基线不能是当前分支',
        'err.merge-token': '合并确认已失效，请重新预检',
        'err.not-fast-forward': '当前分支不能快进到该分支',
        'err.no-merge': '当前没有进行中的合并',
        'err.conflicts-remain': '还有未解决的冲突文件',
        'err.detached': '游离 HEAD 状态下不能合并',
        'err.same-branch': '不能把当前分支合并到自身',
        'err.not-conflicted': '该文件不是冲突文件',
        'err.merge-failed': 'Git 合并命令执行失败',
        'merge.action': '合并到当前分支',
        'merge.button': '合并',
        'merge.pick': '选择要合并到当前分支的分支',
        'merge.title': '合并 {source} 到当前分支',
        'merge.mode.no-ff': '保留合并提交',
        'merge.mode.ff-only': '仅快进',
        'merge.mode.squash': '压缩为改动',
        'merge.modeHint.no-ff': '总是生成合并提交（--no-ff）',
        'merge.modeHint.ff-only': '只在可快进时合并',
        'merge.modeHint.squash': '改动进入暂存区，不生成合并提交',
        'merge.kind.up-to-date': '已是最新，无需合并',
        'merge.kind.fast-forward': '可直接快进',
        'merge.kind.merge': '将产生一个合并提交',
        'merge.summary': '{files} 个文件 · +{add} −{del}',
        'merge.conflictsPreview': '预检发现 {n} 个冲突文件，合并后需要手动解决',
        'merge.dirtyWarn': '工作区有未提交改动，合并可能失败',
        'merge.runningWarn': '会话正在运行，合并会改变工作区文件',
        'merge.apply': '合并',
        'merge.applying': '合并中…',
        'merge.done': '已合并 {source}',
        'merge.squashed': '已把 {source} 的改动压缩到暂存区，尚未提交',
        'merge.openTitle': '合并进行中 · {n} 个冲突文件',
        'merge.rowResolve': '标记已解决',
        'merge.complete': '完成合并',
        'merge.abort': '放弃合并',
        'merge.completing': '提交中…',
        'merge.aborting': '放弃中…',
        'merge.noConflicts': '所有冲突已解决，可以完成合并',
        'merge.resolveAction': '冲突解决',
        'merge.conflictsResolved': '冲突已解决',
        'merge.assisting': '通知中…',
        'merge.assisted': '已通知当前模型处理 {n} 个冲突文件，解决并暂存后请手动完成合并；push 仍需你手动操作',
        'err.no-conflicts': '没有需要解决的冲突',
        'err.agent-unavailable': '当前会话暂时无法接收指令',
        'tag.confirm': '签出标记 {name} 会进入游离 HEAD，可基于它新建分支。',
        'tag.confirmYes': '确认签出',
        'panel.tags': '标记',
        'panel.tracking': '将创建本地跟踪分支',
        'panel.createFrom': '以此新建分支',
        'commit.messagePlaceholder': '提交信息（Ctrl+Enter 提交）',
        'commit.submit': '提交',
        'commit.amend': '修订',
        'commit.busy': '提交中…',
        'commit.done': '已提交 {sha}',
        'commit.amended': '已修订 {sha}',
        'commit.ai': '生成提交信息',
        'commit.aiBusy': '生成中…',
        'commit.aiHint': '优先使用已暂存的 diff；没有暂存时使用工作区改动，发给当前会话模型',
        'commit.nothingToDraft': '没有可生成提交信息的改动（先修改或暂存文件）',
        'commit.summaryTitle': '生成依据：{scope} · {n} 个文件（按路径排序）',
        'commit.summaryStaged': '已暂存变更',
        'commit.summaryWorktree': '工作区变更（暂存区为空）',
        'commit.summaryFallback': '暂存区为空，本次汇总基于工作区改动。',
        'commit.summaryEmpty': '未能读取到文件明细，请刷新后重试。',
        'commit.summaryHint': '已按路径去重排序；请确认汇总覆盖全部改动后再提交。',
        'commit.modelTitle': '提交信息模型',
        'commit.modelHint': '选择生成提交信息使用的模型与推理等级',
        'commit.modelFollow': '跟随当前会话',
        'commit.effort': '推理等级',
        'commit.effortAuto': '默认',
        'commit.modelBusy': '加载模型…',
        'commit.modelUnavailable': '无法读取模型列表',
        'commit.conventionHint': '已按仓库规范生成：{summary}',
        'commit.charCount': '{n}/{max}',
        'commit.config': '提交规范',
        'commit.configTitle': '提交规范与长度',
        'commit.types': '类型（逗号分隔）',
        'commit.scopeRequired': 'scope 必填',
        'commit.language': '描述语言',
        'commit.lang.zh': '中文',
        'commit.lang.en': 'English',
        'commit.maxLength': '主题长度上限（留空不限制）',
        'commit.totalMaxLength': '总长度上限',
        'commit.vague': '模糊词（逗号分隔）',
        'commit.save': '保存',
        'commit.reset': '恢复默认',
        'commit.saved': '已保存提交规范',
        'commit.resetDone': '已恢复默认提交规范',
        'err.config-invalid': '提交规范配置不合法',
        'commit.nothingStaged': '没有已暂存的改动',
        'stage.all': '全部暂存',
        'unstage.all': '全部取消暂存',
        'stage.checkbox': '暂存该文件',
        'stage.indexStatus': '已暂存',
        'stage.worktreeStatus': '未暂存',
        'discard.action': '丢弃',
        'discard.confirm': '丢弃 {n} 个文件的改动？已跟踪的改动会存进 stash，仍可恢复。',
        'discard.confirmYes': '确认丢弃',
        'discard.undo': '撤销丢弃',
        'discard.undone': '已恢复丢弃的改动',
        'discard.undoHint': '已丢弃 {n} 个文件的改动（可从 stash 恢复）',
        'merge.abortConfirm': '确定放弃当前合并？已解决的冲突进度会丢失。',
        'merge.abortYes': '确认放弃',
        'sync.fetch': '获取',
        'sync.pull': '拉取',
        'sync.push': '推送',
        'sync.sync': '同步',
        'sync.commitPush': '提交并推送',
        'sync.noUpstream': '未设置上游',
        'sync.aheadBehind': '↑{ahead} ↓{behind}',
        'sync.needUpstream': '当前分支未关联远程分支：请先「推送并关联」，或手动设置上游后再使用获取/拉取/同步',
        'sync.pushAndTrack': '推送并关联',
        'sync.pushAndTrackHint': '推送本地分支到远程并建立上游关联（远端不存在该分支时会自动创建）',
        'sync.busy': '处理中…',
        'sync.fetched': '已获取远端',
        'sync.pushed': '已推送',
        'sync.synced': '已同步',
        'sync.phase.pull': '拉取中…',
        'sync.phase.push': '推送中…',
        'sync.pullConflictTitle': '拉取冲突：合并上游时产生冲突',
        'sync.pullConflictHint': '先解决下列冲突文件；全部解决后会继续未完成的推送，也可在合并完成后点「重试推送」。',
        'sync.pushConflictTitle': '推送冲突：远端拒绝（远端有新提交）',
        'sync.pushConflictHint': '请先获取并合并远端改动，解决冲突后再重试推送。',
        'sync.pushRejected': '远端拒绝推送：{message}',
        'sync.blockedConflicts': '仍有未解决的冲突，已阻止推送',
        'sync.blockedOperation': '有进行中的操作，已阻止推送',
        'sync.copyConflicts': '复制冲突列表',
        'sync.copied': '已复制冲突文件列表',
        'sync.copyFailed': '复制失败，请手动选择',
        'sync.later': '稍后处理',
        'sync.retryPush': '重试推送',
        'sync.details': '同步详情',
        'more.title': '远程操作',
        'more.label': '更多',
        'more.fetchHint': '更新远端分支引用',
        'more.pushHint': '上传本地提交',
        'more.detailsHint': '最近同步记录',
        'more.detailsOpen': '已展开',
        'sync.detailsTitle': '最近同步记录',
        'sync.noLog': '还没有同步记录',
        'sync.badgeHint': '{n} 个未解决冲突，点击查看',
        'sync.openFile': '打开',
        'sync.typeLabel': '冲突类型',
        'sync.content': '内容冲突',
        'sync.bothAdded': '双方新增',
        'sync.bothDeleted': '双方删除',
        'sync.added': '单方新增',
        'sync.deletedModified': '删除/修改',
        'sync.other': '其他冲突',
        'sync.filterAll': '全部',
        'sync.sortPath': '按路径',
        'sync.sortType': '按类型',
        'sync.state.pushed': '已推送',
        'sync.state.up-to-date': '无变化',
        'sync.state.fast-forward': '已快进',
        'sync.state.merged': '已合并',
        'sync.state.conflict': '冲突',
        'sync.state.blocked': '被阻止',
        'sync.state.rejected': '被拒绝',
        'sync.state.fetch-error': '获取失败',
        'sync.state.error': '失败',
        'sync.state.no-upstream': '无上游',
        'sync.state.skipped': '未执行',
        'err.message-required': '请填写提交信息',
        'err.message-too-long': '提交信息超过长度上限',
        'err.nothing-staged': '没有已暂存的改动',
        'err.amend-pushed': '该提交已推送，禁止修订',
        'err.merge-open': '合并进行中，请先完成或放弃合并',
        'err.commit-failed': '提交失败',
        'err.commit-failed-detail': 'Git 提交命令失败',
        'err.discard-failed': '丢弃失败',
        'err.fetch-failed': '获取远端失败',
        'err.pull-failed': '拉取失败',
        'err.push-failed': '推送失败',
        'err.push-rejected': '推送被拒绝（远端有新的提交），请先同步',
        'err.no-upstream': '当前分支未设置上游',
        'err.no-remote': '仓库没有配置远端',
        'err.diverged': '本地与远端已分叉，无法快进',
        'err.llm-unavailable': '当前会话没有可用模型',
        'err.llm-failed': '模型生成失败',
        'err.llm-empty-response': '模型没有返回文本',
        'err.llm-truncated': '模型输出被截断',
        'err.detached-confirm': '签出标记需要确认',
        'err.not-staged': '没有已暂存的改动',
        'tab.title': 'Git 变更',
        'tab.scope.worktree': '工作区',
        'tab.scope.staged': '暂存区',
        'tab.scope.history': '历史',
        'tab.scope.branch': '分支对比',
        'tab.base': '基线',
        'tab.summary': '{files} 个文件 · +{add} −{del}',
        'tab.summaryPrefix': '{files} 个文件 · ',
        'tab.summaryPrefixOne': '1 个文件 · ',
        'tab.commits': '{n} 个提交',
        'tab.empty': '没有变更',
        'tab.emptyBranch': '与基线 {base} 没有差异',
        'tab.loading': '加载中…',
        'tab.binary': '二进制文件，无法对比',
        'tab.truncated': '内容过大，仅显示前 5000 行',
        'tab.unified': '统一',
        'tab.changesLabel': '变更',
        'tab.syncLabel': '同步',
        'preview.side': '并排',
        'preview.unified': '统一',
        'preview.wrap': '换行',
        'preview.close': '关闭',
        'preview.hint': 'Esc 关闭 · ↑/↓ 或 J/K 切换文件',
        'preview.binary': '二进制文件没有文本差异',
        'preview.dblclick': '双击预览',
        'repo.title': '仓库',
        'repo.selectHint': '切换或添加已注册仓库',
        'repo.session': '使用会话目录',
        'repo.add': '添加',
        'repo.addPlaceholder': '仓库绝对路径',
        'repo.remove': '移除',
        'repo.empty': '还没有注册仓库',
        'repo.copyPath': '复制路径',
        'repo.scanRefresh': '重新扫描',
        'repo.scanning': '正在扫描仓库…',
        'repo.scanRoot': '扫描目录',
        'repo.scanRootPending': '会话工作目录',
        'repo.scanSummary': '{n} 个仓库 · 深度 {depth} · {ms}ms',
        'repo.scanCached': '缓存命中',
        'repo.scanDenied': '跳过 {n} 个无权限目录',
        'repo.scanRootRepo': '（会话目录本身）',
        'repo.branch': '分支',
        'repo.active': '当前仓库',
        'repo.registeredOutside': '已登记（不在扫描范围）',
        'repo.scanEmpty': '未找到 Git 仓库',
        'repo.scanEmptyHint': '在会话目录下按最多 {depth} 层递归查找，跳过 node_modules 等目录与符号链接；可调高深度或手动添加路径。',
        'view.tree': '树形',
        'view.list': '列表',
        'preview.open': '全屏预览',
        'stage.stage': '暂存',
        'stage.unstage': '取消暂存',
        'patch.title': '{n} 处变更已选（{dir}）',
        'patch.apply': '应用所选',
        'patch.clear': '清空',
        'patch.hunkAll': '整段',
        'patch.toggleHint': '点击变更行可单独选择',
        'patch.stale': '文件或索引已变化，已重新加载；请重试',
        'conflict.editorTitle': '三方对比：{path}',
        'conflict.base': 'Base（共同祖先）',
        'conflict.ours': 'Current（当前分支）',
        'conflict.theirs': 'Incoming（合入分支）',
        'conflict.result': 'Result（结果）',
        'conflict.acceptOurs': '采用 Current',
        'conflict.acceptTheirs': '采用 Incoming',
        'conflict.save': '保存结果并标记已解决',
        'conflict.missing': '该侧无此文件',
        'conflict.binary': '二进制文件，无法展示内容',
        'conflict.markers': '仍有 {n} 个冲突标记',
        'conflict.saving': '保存中…',
        'ai.title': 'AI 辅助解决',
        'ai.hint': '把当前选中的冲突文件直接发送到会话，模型会自动开始处理',
        'ai.sending': '发送中…',
        'ai.sent': '已发送 {target} 到会话，模型开始处理',
        'ai.run': '生成合并建议',
        'ai.running': '生成中…',
        'ai.cancel': '取消',
        'ai.confirm': '采用并替换文件',
        'ai.confirmN': '采用所选 {n} 个文件',
        'ai.preview': '预览合并结果',
        'ai.diffPreview': '对比原文件',
        'ai.mergedFiles': '{ok}/{total} 个文件已生成',
        'ai.selectAll': '全选',
        'ai.noneUsable': '没有可用的合并内容，请重试或手动解决',
        'ai.markersLeft': '仍有冲突标记',
        'history.title': '提交历史',
        'history.empty': '没有可显示的提交',
        'history.pathFilter': '仅显示该文件的提交',
        'history.clearPath': '清除路径过滤',
        'history.refresh': '刷新历史',
        'history.compare': '比较',
        'history.base': '基线',
        'history.target': '目标',
        'history.aheadBehind': '领先 {ahead} · 落后 {behind}',
        'history.files': '{n} 个文件',
        'history.selectFileHint': '选择文件查看差异',
        'branch.actions': '分支操作',
        'branch.rename': '重命名',
        'branch.renameFrom': '原分支名',
        'branch.renameTo': '新分支名',
        'branch.delete': '删除分支',
        'branch.deleteTitle': '删除分支',
        'branch.deleteBack': '返回',
        'branch.deleteSearch': '搜索分支…',
        'branch.deleteEmpty': '没有匹配的分支',
        'branch.deleteCurrent': '当前分支',
        'branch.deletePreview': '删除影响',
        'branch.deleteMerged': '已合并到当前分支',
        'branch.deleteUnmerged': '未合并 · 领先 {n} 个提交',
        'branch.deleteUpstream': '上游',
        'branch.deleteUpstreamNote': '只删除本地分支，远端分支会保留。',
        'branch.deleteWorktree': '该分支已被工作树检出，无法删除：{paths}',
        'branch.deleteAckProtected': '我确认删除受保护分支（main/master 或远端默认分支）',
        'branch.deleteAckUnmerged': '我明白将丢弃 {n} 个未合并提交',
        'branch.deleteBackupNote': '强制删除前会自动备份到 refs/dsh/backup/…，可据此恢复',
        'branch.deleteConfirm': '删除分支',
        'branch.deleteForce': '强制删除',
        'branch.deleteDone': '已删除分支 {name}',
        'branch.deleteDoneForced': '已删除分支 {name}，已备份到 {ref}',
        'branch.rebase': '变基到',
        'branch.rebaseAction': '变基到分支…',
        'branch.cherryPick': '拣选提交',
        'advanced.title': '高级 Git',
        'advanced.stash': '储藏（stash）',
        'advanced.group.merge': '合并',
        'advanced.group.branch': '分支',
        'advanced.group.stash': '储藏',
        'advanced.group.tags': '标签',
        'advanced.group.history': '历史操作',
        'advanced.mergeBranch': '合并分支…',
        'advanced.emptyStash': '暂无储藏记录',
        'advanced.emptyTags': '暂无标签',
        'stash.save': '保存储藏',
        'stash.apply': '应用',
        'stash.pop': '应用并删除',
        'stash.drop': '删除',
        'tag.create': '创建标签',
        'tag.namePlaceholder': '标签名',
        'tag.delete': '删除标签',
        'revert.action': '还原提交',
        'reset.action': '重置 HEAD',
        'reset.mode.soft': 'soft（保留改动）',
        'reset.mode.mixed': 'mixed（保留工作区）',
        'reset.mode.hard': 'hard（丢弃改动）',
        'confirm.title': '需要确认',
        'confirm.ok': '确认执行',
        'diff.expand': '显示全部',
        'diff.collapse': '收起',
        'tab.side': '并排',
        'tab.wrap': '换行',
        'tab.refresh': '刷新',
        'tab.open': '查看变更',
        'tab.selectFile': '选择左侧文件查看对比',
        'tab.fileCount': '{n} 个文件',
        'tab.branch': '当前分支',
        'tab.branchHint': '切换分支',
        'tab.baseHint': '选择对比基线',
      },
      en: {
        'chip.loading': 'Reading branch…',
        'chip.detached': 'detached HEAD',
        'chip.changed': '{n} changed',
        'chip.ahead': '{n} ahead',
        'chip.behind': '{n} behind',
        'chip.gitMissing': 'Git unavailable',
        'chip.error': 'Could not read Git state — click to retry',
        'chip.title': 'Git branch',
        'panel.title': 'Git branch',
        'panel.search': 'Filter branches',
        'panel.current': 'Current branch',
        'panel.local': 'Local branches',
        'panel.remote': 'Remote branches',
        'panel.remoteHint': 'Remote branches (read-only)',
        'panel.createConfirm': 'Create anyway',
        'panel.newBranch': 'New branch',
        'panel.name': 'Branch name',
        'panel.namePlaceholder': 'e.g. feature/login',
        'panel.from': 'Start point',
        'panel.fromPlaceholder': 'Defaults to HEAD',
        'panel.create': 'Create and switch',
        'panel.cancel': 'Cancel',
        'panel.switch': 'Switch',
        'panel.refresh': 'Refresh',
        'panel.empty': 'No matching branches',
        'panel.loading': 'Loading…',
        'panel.switching': 'Switching…',
        'panel.creating': 'Creating…',
        'panel.runningWarn': 'The session is running. Switching changes working-tree files and may disturb the current task.',
        'panel.runningConfirm': 'Switch anyway',
        'panel.operation': 'A {op} is in progress; finish or abort it first.',
        'panel.dirty': '{n} changed',
        'panel.detachedHint': 'HEAD is detached; switch to a branch to reattach.',
        'op.merge': 'merge',
        'op.rebase': 'rebase',
        'op.cherry-pick': 'cherry-pick',
        'op.revert': 'revert',
        'op.bisect': 'bisect',
        'panel.noUpstream': 'no upstream',
        'panel.upstream': 'upstream {name}',
        'panel.aheadBehind': '↑{ahead} ↓{behind}',
        'panel.branchExists': 'Branch already exists',
        'panel.stale': 'The repository changed; refreshed — please retry.',
        'panel.notRepo': 'The current directory is not a Git repository',
        'panel.noSession': 'No active session',
        'panel.error': 'Operation failed',
        'time.now': 'just now',
        'time.minutes': '{n}m ago',
        'time.hours': '{n}h ago',
        'time.days': '{n}d ago',
        'err.not-repo': 'The session directory is not a Git repository',
        'err.git-missing': 'git was not found; install Git and add it to PATH',
        'err.session-not-found': 'The session is no longer live; reopen it',
        'err.no-cwd': 'The session has no working directory',
        'err.timeout': 'Git command timed out',
        'err.stale': 'The repository changed; please retry',
        'err.running': 'The session is running; confirmation is required',
        'err.operation-in-progress': 'A merge or rebase is in progress; finish or abort it first',
        'err.unknown-branch': 'Local branch not found',
        'err.branch-exists': 'Branch already exists',
        'err.invalid-name': 'Invalid branch name',
        'err.unknown-ref': 'Start point not found',
        'err.forbidden': 'Request rejected',
        'err.not-found': 'Unknown endpoint',
        'err.bad-request': 'Invalid request',
        'err.too-large': 'Request or output too large',
        'err.git-error': 'Git command failed',
        'err.internal': 'Plugin internal error',
        'err.no-base': 'No base branch detected — pick one',
        'err.same-base': 'The base cannot be the current branch',
        'err.merge-token': 'The merge confirmation expired — preview again',
        'err.not-fast-forward': 'The current branch cannot fast-forward to that branch',
        'err.no-merge': 'No merge is in progress',
        'err.conflicts-remain': 'Some conflicted files are still unresolved',
        'err.detached': 'Cannot merge on a detached HEAD',
        'err.same-branch': 'Cannot merge the current branch into itself',
        'err.not-conflicted': 'That file is not conflicted',
        'err.merge-failed': 'The git merge command failed',
        'merge.action': 'Merge into current branch',
        'merge.button': 'Merge',
        'merge.pick': 'Pick a branch to merge into the current one',
        'merge.title': 'Merge {source} into the current branch',
        'merge.mode.no-ff': 'Keep merge commit',
        'merge.mode.ff-only': 'Fast-forward only',
        'merge.mode.squash': 'Squash changes',
        'merge.modeHint.no-ff': 'Always create a merge commit (--no-ff)',
        'merge.modeHint.ff-only': 'Merge only when it can fast-forward',
        'merge.modeHint.squash': 'Leave the changes staged without a merge commit',
        'merge.kind.up-to-date': 'Already up to date',
        'merge.kind.fast-forward': 'Can fast-forward',
        'merge.kind.merge': 'Will create a merge commit',
        'merge.summary': '{files} files · +{add} −{del}',
        'merge.conflictsPreview': 'The preview found {n} conflicted files; they need manual resolution',
        'merge.dirtyWarn': 'The working tree has uncommitted changes; the merge may fail',
        'merge.runningWarn': 'The session is running; merging changes working-tree files',
        'merge.apply': 'Merge',
        'merge.applying': 'Merging…',
        'merge.done': 'Merged {source}',
        'merge.squashed': 'Squashed {source} into the index; nothing is committed yet',
        'merge.openTitle': 'Merge in progress · {n} conflicted files',
        'merge.rowResolve': 'Mark resolved',
        'merge.complete': 'Complete merge',
        'merge.abort': 'Abort merge',
        'merge.completing': 'Committing…',
        'merge.aborting': 'Aborting…',
        'merge.noConflicts': 'Every conflict is resolved — the merge can be completed',
        'merge.resolveAction': 'Resolve conflicts',
        'merge.conflictsResolved': 'Conflicts resolved',
        'merge.assisting': 'Notifying…',
        'merge.assisted': 'The model was asked to resolve and stage {n} conflicted file(s); complete the merge yourself afterwards — pushing stays manual',
        'err.no-conflicts': 'There are no conflicted files to resolve',
        'err.agent-unavailable': 'This session cannot accept a prompt right now',
        'tag.confirm': 'Checking out tag {name} leaves a detached HEAD; you can create a branch from it.',
        'tag.confirmYes': 'Check out',
        'panel.tags': 'Tags',
        'panel.tracking': 'Creates a local tracking branch',
        'panel.createFrom': 'Create branch from this',
        'commit.messagePlaceholder': 'Commit message (Ctrl+Enter to commit)',
        'commit.submit': 'Commit',
        'commit.amend': 'Amend',
        'commit.busy': 'Committing…',
        'commit.done': 'Committed {sha}',
        'commit.amended': 'Amended {sha}',
        'commit.ai': 'Draft message',
        'commit.aiBusy': 'Drafting…',
        'commit.aiHint': 'Uses the staged diff, or the working-tree diff when nothing is staged',
        'commit.nothingToDraft': 'There are no changes to draft a message from (edit or stage files first)',
        'commit.summaryTitle': 'Draft basis: {scope} · {n} file(s) (sorted by path)',
        'commit.summaryStaged': 'staged changes',
        'commit.summaryWorktree': 'working-tree changes (index empty)',
        'commit.summaryFallback': 'The index is empty, so this draft is based on working-tree changes.',
        'commit.summaryEmpty': 'Could not read the file details; refresh and retry.',
        'commit.summaryHint': 'Deduplicated and sorted by path; review that the summary covers every change before committing.',
        'commit.modelTitle': 'Commit message model',
        'commit.modelHint': 'Pick the model and reasoning effort used to draft commit messages',
        'commit.modelFollow': 'Follow this conversation',
        'commit.effort': 'Reasoning effort',
        'commit.effortAuto': 'Default',
        'commit.modelBusy': 'Loading models…',
        'commit.modelUnavailable': 'Could not read the model list',
        'commit.conventionHint': 'Drafted from the repository convention: {summary}',
        'commit.charCount': '{n}/{max}',
        'commit.config': 'Convention',
        'commit.configTitle': 'Commit convention and length',
        'commit.types': 'Types (comma separated)',
        'commit.scopeRequired': 'Scope required',
        'commit.language': 'Description language',
        'commit.lang.zh': '中文',
        'commit.lang.en': 'English',
        'commit.maxLength': 'Subject limit (blank = no limit)',
        'commit.totalMaxLength': 'Total limit',
        'commit.vague': 'Vague words (comma separated)',
        'commit.save': 'Save',
        'commit.reset': 'Reset',
        'commit.saved': 'Commit convention saved',
        'commit.resetDone': 'Commit convention reset to default',
        'err.config-invalid': 'Invalid commit convention',
        'commit.nothingStaged': 'Nothing is staged',
        'stage.all': 'Stage all',
        'unstage.all': 'Unstage all',
        'stage.checkbox': 'Stage this file',
        'stage.indexStatus': 'Staged',
        'stage.worktreeStatus': 'Unstaged',
        'discard.action': 'Discard',
        'discard.confirm': 'Discard changes in {n} file(s)? Tracked changes are stashed and can be recovered.',
        'discard.confirmYes': 'Discard',
        'discard.undo': 'Undo discard',
        'discard.undone': 'Discarded changes restored',
        'discard.undoHint': 'Discarded changes in {n} file(s) — they can be restored',
        'merge.abortConfirm': 'Abort this merge? Resolved conflict progress will be lost.',
        'merge.abortYes': 'Abort merge',
        'sync.fetch': 'Fetch',
        'sync.pull': 'Pull',
        'sync.push': 'Push',
        'sync.sync': 'Sync',
        'sync.commitPush': 'Commit and push',
        'sync.noUpstream': 'No upstream',
        'sync.aheadBehind': '↑{ahead} ↓{behind}',
        'sync.needUpstream': 'This branch has no upstream association: use "Push and track" first, or set an upstream manually before fetching, pulling or syncing',
        'sync.pushAndTrack': 'Push and track',
        'sync.pushAndTrackHint': 'Push the local branch and set its upstream (the remote branch is created when missing)',
        'sync.busy': 'Working…',
        'sync.fetched': 'Fetched remotes',
        'sync.pushed': 'Pushed',
        'sync.synced': 'Synced',
        'sync.phase.pull': 'Pulling…',
        'sync.phase.push': 'Pushing…',
        'sync.pullConflictTitle': 'Pull conflict: merging upstream produced conflicts',
        'sync.pullConflictHint': 'Resolve the files below; the pending push continues automatically once they are cleared, or retry the push after completing the merge.',
        'sync.pushConflictTitle': 'Push conflict: the remote rejected the push (new commits upstream)',
        'sync.pushConflictHint': 'Fetch and merge the remote changes, resolve the conflicts, then retry the push.',
        'sync.pushRejected': 'The remote rejected the push: {message}',
        'sync.blockedConflicts': 'Push blocked: conflicts are still unresolved',
        'sync.blockedOperation': 'Push blocked: an operation is still in progress',
        'sync.copyConflicts': 'Copy conflict list',
        'sync.copied': 'Conflict file list copied',
        'sync.copyFailed': 'Copy failed; select the text manually',
        'sync.later': 'Later',
        'sync.retryPush': 'Retry push',
        'sync.details': 'Sync details',
        'more.title': 'Remote actions',
        'more.label': 'More',
        'more.fetchHint': 'Refresh remote refs',
        'more.pushHint': 'Upload local commits',
        'more.detailsHint': 'Recent sync results',
        'more.detailsOpen': 'Open',
        'sync.detailsTitle': 'Recent sync results',
        'sync.noLog': 'No sync has run yet',
        'sync.badgeHint': '{n} unresolved conflict(s); click to view',
        'sync.openFile': 'Open',
        'sync.typeLabel': 'Conflict type',
        'sync.content': 'Content conflict',
        'sync.bothAdded': 'Both added',
        'sync.bothDeleted': 'Both deleted',
        'sync.added': 'Added on one side',
        'sync.deletedModified': 'Deleted/modified',
        'sync.other': 'Other conflict',
        'sync.filterAll': 'All',
        'sync.sortPath': 'By path',
        'sync.sortType': 'By type',
        'sync.state.pushed': 'Pushed',
        'sync.state.up-to-date': 'Up to date',
        'sync.state.fast-forward': 'Fast-forwarded',
        'sync.state.merged': 'Merged',
        'sync.state.conflict': 'Conflict',
        'sync.state.blocked': 'Blocked',
        'sync.state.rejected': 'Rejected',
        'sync.state.fetch-error': 'Fetch failed',
        'sync.state.error': 'Failed',
        'sync.state.no-upstream': 'No upstream',
        'sync.state.skipped': 'Skipped',
        'err.message-required': 'A commit message is required',
        'err.message-too-long': 'The commit message is over the length limit',
        'err.nothing-staged': 'No staged changes',
        'err.amend-pushed': 'That commit is already pushed; amending is disabled',
        'err.merge-open': 'A merge is in progress; complete or abort it first',
        'err.commit-failed': 'Commit failed',
        'err.commit-failed-detail': 'The git commit command failed',
        'err.discard-failed': 'Discard failed',
        'err.fetch-failed': 'Fetch failed',
        'err.pull-failed': 'Pull failed',
        'err.push-failed': 'Push failed',
        'err.push-rejected': 'Push rejected (the remote has newer commits); sync first',
        'err.no-upstream': 'The current branch has no upstream',
        'err.no-remote': 'No git remote is configured',
        'err.diverged': 'Local and remote have diverged; fast-forward is impossible',
        'err.llm-unavailable': 'No model is available for this session',
        'err.llm-failed': 'The model request failed',
        'err.llm-empty-response': 'The model returned no text',
        'err.llm-truncated': 'The model output was cut off',
        'err.detached-confirm': 'Checking out a tag needs confirmation',
        'err.not-staged': 'No staged changes',
        'tab.title': 'Git changes',
        'tab.scope.worktree': 'Working tree',
        'tab.scope.staged': 'Staged',
        'tab.scope.history': 'History',
        'tab.scope.branch': 'Branch',
        'tab.base': 'Base',
        'tab.summary': '{files} files · +{add} −{del}',
        'tab.summaryPrefix': '{files} files · ',
        'tab.summaryPrefixOne': '1 file · ',
        'tab.commits': '{n} commits',
        'tab.empty': 'No changes',
        'tab.emptyBranch': 'No differences from {base}',
        'tab.loading': 'Loading…',
        'tab.binary': 'Binary file — no comparison',
        'tab.truncated': 'Too large — showing the first 5000 lines',
        'tab.unified': 'Unified',
        'tab.changesLabel': 'Changes',
        'tab.syncLabel': 'Sync',
        'preview.side': 'Side by side',
        'preview.unified': 'Unified',
        'preview.wrap': 'Wrap',
        'preview.close': 'Close',
        'preview.hint': 'Esc closes · ↑/↓ or J/K switches files',
        'preview.binary': 'Binary file has no textual diff',
        'preview.dblclick': 'Double-click to preview',
        'repo.title': 'Repository',
        'repo.selectHint': 'Switch to or register a repository',
        'repo.session': 'Use the session directory',
        'repo.add': 'Add',
        'repo.addPlaceholder': 'Absolute repository path',
        'repo.remove': 'Remove',
        'repo.empty': 'No repository is registered yet',
        'repo.copyPath': 'Copy path',
        'repo.scanRefresh': 'Rescan',
        'repo.scanning': 'Scanning repositories…',
        'repo.scanRoot': 'Scan root',
        'repo.scanRootPending': 'session working directory',
        'repo.scanSummary': '{n} repos · depth {depth} · {ms}ms',
        'repo.scanCached': 'cached',
        'repo.scanDenied': 'skipped {n} unreadable dir(s)',
        'repo.scanRootRepo': '(the session directory itself)',
        'repo.branch': 'Branch',
        'repo.active': 'Current repository',
        'repo.registeredOutside': 'Registered (outside the scan)',
        'repo.scanEmpty': 'No Git repositories found',
        'repo.scanEmptyHint': 'Searched up to {depth} levels under the session directory, skipping node_modules-like folders and symlinks; raise the depth or add a path manually.',
        'view.tree': 'Tree',
        'view.list': 'List',
        'preview.open': 'Full-screen preview',
        'stage.stage': 'Stage',
        'stage.unstage': 'Unstage',
        'patch.title': '{n} change(s) selected ({dir})',
        'patch.apply': 'Apply selection',
        'patch.clear': 'Clear',
        'patch.hunkAll': 'Whole hunk',
        'patch.toggleHint': 'Click a changed line to select it individually',
        'patch.stale': 'The file or index changed, so the diff was reloaded; retry',
        'conflict.editorTitle': 'Three-way: {path}',
        'conflict.base': 'Base (merge base)',
        'conflict.ours': 'Current (this branch)',
        'conflict.theirs': 'Incoming (merged branch)',
        'conflict.result': 'Result',
        'conflict.acceptOurs': 'Accept current',
        'conflict.acceptTheirs': 'Accept incoming',
        'conflict.save': 'Save result and mark resolved',
        'conflict.missing': 'This side has no such file',
        'conflict.binary': 'Binary file, content not shown',
        'conflict.markers': '{n} conflict marker(s) remain',
        'conflict.saving': 'Saving…',
        'ai.title': 'AI-assisted resolution',
        'ai.hint': 'Send the selected conflict files straight to the conversation; the model starts resolving them',
        'ai.sending': 'Sending…',
        'ai.sent': 'Sent {target} to the conversation; the model is resolving it',
        'ai.run': 'Generate merge suggestion',
        'ai.running': 'Generating…',
        'ai.cancel': 'Cancel',
        'ai.confirm': 'Accept and replace files',
        'ai.confirmN': 'Accept {n} selected file(s)',
        'ai.preview': 'Preview merged result',
        'ai.diffPreview': 'Compare with original',
        'ai.mergedFiles': '{ok}/{total} file(s) generated',
        'ai.selectAll': 'Select all',
        'ai.noneUsable': 'No usable merge content; retry or resolve manually',
        'ai.markersLeft': 'Conflict markers remain',
        'history.title': 'Commit history',
        'history.empty': 'No commits to show',
        'history.pathFilter': 'Only this file',
        'history.clearPath': 'Clear path filter',
        'history.refresh': 'Refresh history',
        'history.compare': 'Compare',
        'history.base': 'Base',
        'history.target': 'Target',
        'history.aheadBehind': 'ahead {ahead} · behind {behind}',
        'history.files': '{n} file(s)',
        'history.selectFileHint': 'Select a file to see its diff',
        'branch.actions': 'Branch actions',
        'branch.rename': 'Rename',
        'branch.renameFrom': 'Current branch',
        'branch.renameTo': 'New branch name',
        'branch.delete': 'Delete branch',
        'branch.deleteTitle': 'Delete branch',
        'branch.deleteBack': 'Back',
        'branch.deleteSearch': 'Search branches…',
        'branch.deleteEmpty': 'No matching branches',
        'branch.deleteCurrent': 'Current branch',
        'branch.deletePreview': 'Impact',
        'branch.deleteMerged': 'Merged into the current branch',
        'branch.deleteUnmerged': 'Unmerged · {n} commit(s) ahead',
        'branch.deleteUpstream': 'Upstream',
        'branch.deleteUpstreamNote': 'Only the local branch is deleted; the remote branch stays.',
        'branch.deleteWorktree': 'This branch is checked out in a worktree and cannot be deleted: {paths}',
        'branch.deleteAckProtected': 'I confirm deleting a protected branch (main/master or the remote default)',
        'branch.deleteAckUnmerged': 'I understand {n} unmerged commit(s) will be discarded',
        'branch.deleteBackupNote': 'A forced delete first keeps a backup ref under refs/dsh/backup/… for recovery',
        'branch.deleteConfirm': 'Delete branch',
        'branch.deleteForce': 'Force delete',
        'branch.deleteDone': 'Deleted branch {name}',
        'branch.deleteDoneForced': 'Deleted branch {name}; backup kept at {ref}',
        'branch.rebase': 'Rebase onto',
        'branch.rebaseAction': 'Rebase onto…',
        'branch.cherryPick': 'Cherry-pick commit',
        'advanced.title': 'Advanced Git',
        'advanced.stash': 'Stash',
        'advanced.group.merge': 'Merge',
        'advanced.group.branch': 'Branch',
        'advanced.group.stash': 'Stash',
        'advanced.group.tags': 'Tags',
        'advanced.group.history': 'History',
        'advanced.mergeBranch': 'Merge branch…',
        'advanced.emptyStash': 'No stashes',
        'advanced.emptyTags': 'No tags',
        'stash.save': 'Save stash',
        'stash.apply': 'Apply',
        'stash.pop': 'Apply and drop',
        'stash.drop': 'Drop',
        'tag.create': 'Create tag',
        'tag.namePlaceholder': 'Tag name',
        'tag.delete': 'Delete tag',
        'revert.action': 'Revert commit',
        'reset.action': 'Reset HEAD',
        'reset.mode.soft': 'soft (keep changes)',
        'reset.mode.mixed': 'mixed (keep worktree)',
        'reset.mode.hard': 'hard (discard changes)',
        'confirm.title': 'Confirmation required',
        'confirm.ok': 'Confirm',
        'diff.expand': 'Show all',
        'diff.collapse': 'Collapse',
        'tab.side': 'Side by side',
        'tab.wrap': 'Wrap',
        'tab.refresh': 'Refresh',
        'tab.open': 'Review changes',
        'tab.selectFile': 'Pick a file on the left to compare',
        'tab.fileCount': '{n} files',
        'tab.branch': 'Branch',
        'tab.branchHint': 'Switch branch',
        'tab.baseHint': 'Choose the comparison base',
      },
    }

    /** Locale service attached during apply(); null in bare compositions. */
    let localeService = null

    /** The Client context, kept for optional service lookups (`sidebarRight`). */
    let clientCtx = null

    /** The Session the mounted chip currently speaks for (panel ownership). */
    let chipSessionId = null

    /** Chip element that opened the panel: focus returns here on close. */
    let lastChipElement = null

    /** Sessions already proven to sit outside a Git repository (no flicker). */
    const notRepoCache = new Set()

    /** Active language id, `zh` or `en`. */
    function currentLang() {
      try {
        const snapshot = localeService === null ? null : localeService.getSnapshot()
        const id = snapshot === null ? undefined : (snapshot.id ?? snapshot.locale ?? snapshot.language ?? snapshot.active)
        if (typeof id === 'string' && id !== '') return id.toLowerCase().startsWith('zh') ? 'zh' : 'en'
      } catch {
        // Fall through to the browser preference.
      }
      const browser = typeof navigator === 'undefined' ? 'en' : navigator.language ?? 'en'
      return String(browser).toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    /** Translate one key, interpolating `{name}` placeholders. */
    function t(key, vars) {
      const dict = DICT[currentLang()] ?? DICT.en
      let text = dict[key] ?? DICT.en[key] ?? key
      if (vars !== undefined) {
        for (const name of Object.keys(vars)) text = text.split(`{${name}}`).join(String(vars[name]))
      }
      return text
    }

    /** Localized name of an in-progress git operation. */
    function opName(op) {
      if (typeof op !== 'string' || op === '' || op === 'none') return ''
      const key = `op.${op}`
      const localized = t(key)
      return localized === key ? op : localized
    }

    /** Compact summary of one effective commit convention. */
    function conventionSummary(effective) {
      return [
        'conventional',
        Array.isArray(effective.types) ? effective.types.slice(0, 5).join('/') : '',
        effective.language === 'zh' ? 'zh' : effective.language === 'en' ? 'en' : '',
        effective.scopeRequired === true ? 'scope' : '',
        typeof effective.maxLength === 'number' ? `≤${effective.maxLength}` : '',
        typeof effective.totalMaxLength === 'number' ? `total ≤${effective.totalMaxLength}` : '',
      ].filter((part) => part !== '').join(' · ')
    }

    /** Localized error text for one failure; LLM failures keep the server detail. */
    function errorText(error) {
      if (error === null || error === undefined) return ''
      const code = error.code
      const key = code === undefined ? '' : `err.${code}`
      const localized = key === '' ? key : t(key)
      const raw = typeof error.message === 'string' ? error.message.trim() : ''
      if (localized !== key) {
        // A localized label alone hides why an LLM call failed (for example the
        // model spent its whole output budget on reasoning and returned no
        // text). Keep the label and append the server's reason for LLM failures.
        if (typeof code === 'string' && code.startsWith('llm-') && raw !== '' && raw !== localized) {
          return `${localized}（${raw.length > 180 ? `${raw.slice(0, 180)}…` : raw}）`
        }
        return localized
      }
      return raw !== '' ? raw : t('err.internal')
    }

    /** Human relative time for a commit timestamp. */
    function timeAgo(timestamp) {
      if (typeof timestamp !== 'number' || !Number.isFinite(timestamp) || timestamp <= 0) return ''
      const diff = Date.now() - timestamp
      if (diff < 60_000) return t('time.now')
      if (diff < 3_600_000) return t('time.minutes', { n: Math.round(diff / 60_000) })
      if (diff < 86_400_000) return t('time.hours', { n: Math.round(diff / 3_600_000) })
      if (diff < 2_592_000_000) return t('time.days', { n: Math.round(diff / 86_400_000) })
      const date = new Date(timestamp)
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${date.getFullYear()}-${month}-${day}`
    }

    /** Resolve one Host API method against the page's own base (prefix-safe). */
    function apiUrl(method) {
      let base
      try {
        base = new URL(document.baseURI)
      } catch {
        base = new URL('http://127.0.0.1/')
      }
      base.search = ''
      base.hash = ''
      if (!base.pathname.endsWith('/')) base.pathname += '/'
      return new URL(`plugins/dsh-git-dock/api/${method}`, base).href
    }

    /** One POST against the Host API; rejects with a coded error. */
    async function callApi(method, body) {
      let response
      try {
        response = await fetch(apiUrl(method), {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
      } catch (error) {
        const failure = new Error(error instanceof Error ? error.message : String(error))
        failure.code = 'network'
        throw failure
      }
      const data = await response.json().catch(() => ({}))
      if (response.ok !== true || data.ok !== true) {
        const detail = data.error ?? {}
        const failure = new Error(typeof detail.message === 'string' ? detail.message : `HTTP ${response.status}`)
        failure.code = typeof detail.code === 'string' ? detail.code : 'internal'
        failure.details = detail.details
        failure.status = response.status
        failure.requestId = typeof data.requestId === 'string' ? data.requestId : undefined
        throw failure
      }
      return data.value
    }

    // ── Shared store ──────────────────────────────────────────────────────

    let state = {
      open: false,
      anchor: null,
      sessionId: null,
      repoStatus: 'idle',
      repo: null,
      repoError: null,
      repoSessionId: null,
      branches: null,
      branchesStatus: 'idle',
      branchesError: null,
      pending: null,
      pendingBranch: null,
      actionError: null,
      createOpen: false,
      confirmCreate: false,
      filter: '',
      confirmBranch: null,
      tagConfirm: null,
      createFrom: null,
    }

    const listeners = new Set()

    /** Cross-surface notifications: any surface that mutates the repo pings the others. */
    const repoListeners = new Set()

    function onRepoChanged(listener) {
      repoListeners.add(listener)
      return () => repoListeners.delete(listener)
    }

    function notifyRepoChanged(sessionId) {
      for (const listener of repoListeners) {
        try {
          listener(sessionId)
        } catch {
          // A broken listener must not break the others.
        }
      }
    }

    function getSnapshot() {
      return state
    }

    function subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }

    function setState(patch) {
      state = Object.assign({}, state, patch)
      for (const listener of listeners) {
        try {
          listener()
        } catch {
          // A broken subscriber must not break the others.
        }
      }
    }

    /** Subscribe one component to the shared store. */
    function useStore() {
      if (typeof React.useSyncExternalStore === 'function') {
        return React.useSyncExternalStore(subscribe, getSnapshot)
      }
      const [, force] = React.useState(0)
      React.useEffect(() => subscribe(() => force((value) => value + 1)), [])
      return state
    }

    // ── Merge picker store (floating dropdown anchored at the Merge button) ──

    let mergePicker = {
      open: false,
      anchor: null,
      sessionId: null,
      branches: null,
      status: 'idle',
      error: null,
      target: null,
      mode: 'no-ff',
      preview: null,
      previewStatus: 'idle',
      previewError: null,
      pending: false,
      actionError: null,
      repo: null,
    }

    const mergePickerListeners = new Set()
    let mergeBranchToken = 0
    let mergePreviewToken = 0

    function getMergeState() {
      return mergePicker
    }

    function subscribeMerge(listener) {
      mergePickerListeners.add(listener)
      return () => mergePickerListeners.delete(listener)
    }

    function setMergeState(patch) {
      mergePicker = Object.assign({}, mergePicker, patch)
      for (const listener of mergePickerListeners) {
        try {
          listener()
        } catch {
          // A broken subscriber must not break the others.
        }
      }
    }

    function useMergeStore() {
      if (typeof React.useSyncExternalStore === 'function') {
        return React.useSyncExternalStore(subscribeMerge, getMergeState)
      }
      const [, force] = React.useState(0)
      React.useEffect(() => subscribeMerge(() => force((value) => value + 1)), [])
      return mergePicker
    }

    /** Open the floating merge picker under the review tab's Merge button. */
    function openMergePicker(sessionId, element, repoInfo) {
      // The floating panels are mutually exclusive.
      closePanel(false)
      closeBasePicker()
      const rect = element.getBoundingClientRect()
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
      setMergeState({
        open: true,
        anchor: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          placement: rect.top > viewportHeight * 0.5 ? 'above' : 'below',
        },
        sessionId,
        branches: null,
        status: 'loading',
        error: null,
        target: null,
        mode: 'no-ff',
        preview: null,
        previewStatus: 'idle',
        previewError: null,
        pending: false,
        actionError: null,
        repo: repoInfo ?? null,
      })
      void loadMergeBranches(sessionId)
    }

    function closeMergePicker() {
      mergeBranchToken += 1
      mergePreviewToken += 1
      setMergeState({
        open: false,
        anchor: null,
        branches: null,
        status: 'idle',
        error: null,
        target: null,
        preview: null,
        previewStatus: 'idle',
        previewError: null,
        pending: false,
        actionError: null,
      })
    }

    async function loadMergeBranches(sessionId) {
      const token = ++mergeBranchToken
      try {
        const value = await callApi('branches', { sessionId })
        if (token !== mergeBranchToken) return
        const current = value.repo !== null && value.repo !== undefined ? value.repo.branch : null
        setMergeState({
          branches: (value.local ?? [])
          .filter((branch) => branch.current !== true && branch.name !== current)
          .sort((left, right) => (right.committedAt ?? 0) - (left.committedAt ?? 0) || left.name.localeCompare(right.name)),
          status: 'ready',
          error: null,
          repo: value.repo ?? mergePicker.repo,
        })
      } catch (thrown) {
        if (token !== mergeBranchToken) return
        setMergeState({ status: 'error', error: { code: thrown.code, message: thrown.message } })
      }
    }

    function chooseMergeTarget(branch) {
      setMergeState({ target: { source: branch.name }, mode: 'no-ff', preview: null, previewStatus: 'loading', previewError: null, actionError: null })
      void loadMergePreview()
    }

    function setMergeMode(mode) {
      setMergeState({ mode, preview: null, previewStatus: 'loading', previewError: null })
      void loadMergePreview()
    }

    async function loadMergePreview() {
      const { sessionId, target, mode } = mergePicker
      if (sessionId === null || target === null) return
      const token = ++mergePreviewToken
      try {
        const value = await callApi('merge.preview', { sessionId, source: target.source, mode })
        if (token !== mergePreviewToken) return
        setMergeState({ preview: value, previewStatus: 'ready', previewError: null, repo: value.repo ?? mergePicker.repo })
      } catch (thrown) {
        if (token !== mergePreviewToken) return
        setMergeState({ previewStatus: 'error', previewError: { code: thrown.code, message: thrown.message } })
      }
    }

    async function applyMergeFromPicker() {
      const { sessionId, preview, pending } = mergePicker
      if (sessionId === null || preview === null || pending) return
      setMergeState({ pending: true, actionError: null })
      try {
        await callApi('merge.apply', { sessionId, confirmToken: preview.confirmToken, confirmed: true })
        closeMergePicker()
        notifyRepoChanged(sessionId)
      } catch (thrown) {
        setMergeState({ pending: false, actionError: { code: thrown.code, message: thrown.message } })
      }
    }

    /** Re-render when the Host locale changes. */
    function useLang() {
      useStore()
      const [lang, setLang] = React.useState(currentLang)
      React.useEffect(() => {
        if (localeService === null || typeof localeService.subscribe !== 'function') return undefined
        const off = localeService.subscribe(() => setLang(currentLang()))
        return () => {
          if (typeof off === 'function') off()
        }
      }, [])
      return lang
    }

    // ── Data actions ──────────────────────────────────────────────────────

    let repoRequest = 0
    let branchRequest = 0

    /** Load the repository state; `silent` keeps the last good value on screen. */
    async function refreshRepo(sessionId, options) {
      const silent = options !== undefined && options.silent === true
      const token = ++repoRequest
      if (!silent) setState({ repoStatus: 'loading', repoError: null })
      try {
        const value = await callApi('repo', { sessionId })
        if (token !== repoRequest) return
        notRepoCache.delete(sessionId)
        setState({ repo: value.repo, repoSessionId: sessionId, repoStatus: 'ready', repoError: null })
      } catch (error) {
        if (token !== repoRequest) return
        if (error.code === 'not-repo') {
          notRepoCache.add(sessionId)
          setState({ repo: null, repoSessionId: sessionId, repoStatus: 'not-repo', repoError: null })
          return
        }
        setState({ repoStatus: 'error', repoError: { code: error.code, message: error.message } })
      }
    }

    /** Load local and remote branches for the open panel. */
    async function loadBranches(sessionId) {
      const token = ++branchRequest
      setState({ branchesStatus: 'loading', branchesError: null })
      try {
        const value = await callApi('branches', { sessionId })
        if (token !== branchRequest) return
        setState({
          branches: value,
          branchesStatus: 'ready',
          branchesError: null,
          repo: value.repo ?? state.repo,
          repoSessionId: sessionId,
          repoStatus: 'ready',
        })
      } catch (error) {
        if (token !== branchRequest) return
        setState({ branchesStatus: 'error', branchesError: { code: error.code, message: error.message } })
      }
    }

    // ── Base picker store (comparison baseline dropdown) ─────────────────────

    let basePicker = {
      open: false,
      anchor: null,
      sessionId: null,
      candidates: null,
      status: 'idle',
      error: null,
      current: null,
      onSelect: null,
    }

    const basePickerListeners = new Set()
    let baseToken = 0

    function getBaseState() {
      return basePicker
    }

    function subscribeBase(listener) {
      basePickerListeners.add(listener)
      return () => basePickerListeners.delete(listener)
    }

    function setBaseState(patch) {
      basePicker = Object.assign({}, basePicker, patch)
      for (const listener of basePickerListeners) {
        try {
          listener()
        } catch {
          // A broken subscriber must not break the others.
        }
      }
    }

    function useBaseStore() {
      if (typeof React.useSyncExternalStore === 'function') {
        return React.useSyncExternalStore(subscribeBase, getBaseState)
      }
      const [, force] = React.useState(0)
      React.useEffect(() => subscribeBase(() => force((value) => value + 1)), [])
      return basePicker
    }

    /** Open the comparison-base dropdown under its toolbar button. */
    function openBasePicker(sessionId, element, names, current, onSelect) {
      closeMergePicker()
      closePanel(false)
      const rect = element.getBoundingClientRect()
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
      setBaseState({
        open: true,
        anchor: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          placement: rect.top > viewportHeight * 0.5 ? 'above' : 'below',
        },
        sessionId,
        candidates: names.map((name) => ({ name })),
        status: 'loading',
        error: null,
        current,
        onSelect,
      })
      void loadBaseCandidates(sessionId, names)
    }

    function closeBasePicker() {
      baseToken += 1
      setBaseState({ open: false, anchor: null, candidates: null, status: 'idle', error: null, onSelect: null })
    }

    async function loadBaseCandidates(sessionId, names) {
      const token = ++baseToken
      try {
        const value = await callApi('branches', { sessionId })
        if (token !== baseToken) return
        const index = new Map()
        for (const branch of [...(value.local ?? []), ...(value.remote ?? [])]) index.set(branch.name, branch)
        setBaseState({
          candidates: names.map((name) => {
            const meta = index.get(name)
            return meta === undefined
              ? { name }
              : { name, sha: meta.sha, committedAt: meta.committedAt, author: meta.author }
          }),
          status: 'ready',
          error: null,
        })
      } catch (thrown) {
        if (token !== baseToken) return
        setBaseState({ status: 'error', error: { code: thrown.code, message: thrown.message } })
      }
    }

    /** Choose one comparison baseline: hand it to the tab, then close. */
    function chooseBase(name) {
      const select = basePicker.onSelect
      closeBasePicker()
      if (typeof select === 'function') select(name)
    }

/** Open the panel anchored at the chip element. */
    function openPanel(sessionId, element) {
      // The floating panels are mutually exclusive.
      closeMergePicker()
      closeBasePicker()
      const rect = element.getBoundingClientRect()
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
      lastChipElement = element
      setState({
        open: true,
        sessionId,
        anchor: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          placement: rect.top > viewportHeight * 0.5 ? 'above' : 'below',
        },
        actionError: null,
        confirmBranch: null,
        confirmCreate: false,
        pendingBranch: null,
        createOpen: false,
        filter: '',
        tagConfirm: null,
        createFrom: null,
      })
      void loadBranches(sessionId)
    }

    /**
     * Close the panel and drop transient UI state.
     * @param {boolean} [restoreFocus] - put focus back on the chip; pass false
     * when the user dismissed the panel by clicking somewhere else.
     */
    function closePanel(restoreFocus) {
      setState({
        open: false,
        anchor: null,
        actionError: null,
        confirmBranch: null,
        confirmCreate: false,
        pendingBranch: null,
        createOpen: false,
        filter: '',
        tagConfirm: null,
        createFrom: null,
      })
      const chip = lastChipElement
      lastChipElement = null
      if (restoreFocus !== false && chip !== null && typeof chip.focus === 'function' && document.contains(chip)) chip.focus()
    }

    /** Check out a branch, remote branch, tag, or commit through the Host. */
    async function doCheckout(sessionId, target) {
      const repo = state.repo
      if (repo === null || state.pending !== null) return
      const key = `${target.kind}:${target.name}`
      if (repo.running === true && state.confirmBranch !== key) {
        setState({ confirmBranch: key, actionError: null })
        return
      }
      setState({ pending: 'checkout', pendingBranch: key, actionError: null })
      try {
        const value = await callApi('checkout', { sessionId, target, expectHead: repo.head, confirmed: true })
        setState({
          repo: value.repo,
          repoSessionId: sessionId,
          pending: null,
          pendingBranch: null,
          confirmBranch: null,
          tagConfirm: null,
        })
        closePanel()
        notifyRepoChanged(sessionId)
        void loadBranches(sessionId)
      } catch (error) {
        setState({ pending: null, pendingBranch: null, actionError: { code: error.code, message: error.message } })
        if (error.code === 'stale' || error.code === 'running') {
          if (error.details !== undefined && error.details !== null && error.details.state !== undefined) {
            setState({ repo: error.details.state, repoSessionId: sessionId })
          }
          void loadBranches(sessionId)
        }
      }
    }

    /** Switch branch, asking for confirmation first while the turn is open. */
    async function doSwitch(sessionId, branch) {
      const repo = state.repo
      if (repo === null || state.pending !== null) return
      if (repo.branch === branch && repo.detached !== true) {
        closePanel()
        return
      }
      if (repo.running === true && state.confirmBranch !== branch) {
        setState({ confirmBranch: branch, actionError: null })
        return
      }
      setState({ pending: 'switch', pendingBranch: branch, actionError: null })
      try {
        const value = await callApi('switch', {
          sessionId,
          branch,
          expectHead: repo.head,
          confirmed: repo.running === true,
        })
        setState({ repo: value.repo, repoSessionId: sessionId, pending: null, pendingBranch: null, confirmBranch: null })
        closePanel()
        notifyRepoChanged(sessionId)
        void loadBranches(sessionId)
      } catch (error) {
        setState({ pending: null, pendingBranch: null, actionError: { code: error.code, message: error.message } })
        // The Host ships the current state on a stale OR busy refusal; applying
        // it is what makes the next click enter the confirmation state instead
        // of failing again until the next poll.
        if (error.code === 'stale' || error.code === 'running') {
          if (error.details !== undefined && error.details !== null && error.details.state !== undefined) {
            setState({ repo: error.details.state, repoSessionId: sessionId })
          }
          void loadBranches(sessionId)
        }
      }
    }

    /** Create a branch at an optional start point and switch to it. */
    async function doCreate(sessionId, name, from) {
      const repo = state.repo
      if (repo === null || state.pending !== null) return
      const trimmed = String(name ?? '').trim()
      if (trimmed === '') {
        setState({ actionError: { code: 'invalid-name', message: '' } })
        return
      }
      if (repo.running === true && state.confirmCreate !== true) {
        setState({ confirmCreate: true, actionError: null })
        return
      }
      setState({ pending: 'create', actionError: null })
      try {
        const value = await callApi('create', {
          sessionId,
          name: trimmed,
          from: String(from ?? '').trim(),
          expectHead: repo.head,
          confirmed: repo.running === true,
        })
        setState({
          repo: value.repo,
          repoSessionId: sessionId,
          pending: null,
          confirmCreate: false,
          createOpen: false,
          branches: value.branches ?? state.branches,
        })
        notifyRepoChanged(sessionId)
        void loadBranches(sessionId)
      } catch (error) {
        setState({ pending: null, actionError: { code: error.code, message: error.message } })
        if (error.code === 'stale' || error.code === 'running') {
          if (error.details !== undefined && error.details !== null && error.details.state !== undefined) {
            setState({ repo: error.details.state, repoSessionId: sessionId })
          }
          void loadBranches(sessionId)
        }
      }
    }

    // ── Styles ────────────────────────────────────────────────────────────

    function ensureStyle() {
      if (typeof document === 'undefined') return
      // Client-plugin HMR can replace the module while the previous <style> tag
      // stays in the page. Always rewrite its content so CSS changes land even
      // without a full page reload.
      const existing = document.getElementById(STYLE_ID)
      const style = existing !== null ? existing : document.createElement('style')
      style.id = STYLE_ID
      style.textContent = [
        '.dgd-chip{appearance:none;display:inline-flex;align-items:center;gap:4px;max-width:320px;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));cursor:pointer;transition:background .12s ease,color .12s ease}',
        '.dgd-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.dgd-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
        '.dgd-chip[data-open="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.dgd-chip[data-disabled="true"]{cursor:default;opacity:.6}',
        '.dgd-chip[data-error="true"]{color:var(--dsw-alias-state-error-primary)}',
        '.dgd-chip-icon{display:inline-flex;flex:none;opacity:.9}',
        '.dgd-chip-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px}',
        '.dgd-chip-meta{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap;opacity:.85}',
        '.dgd-chip-dot{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-state-warn-primary);flex:none}',
        '.dgd-panel{position:fixed;z-index:1200;pointer-events:auto;display:flex;flex-direction:column;min-height:0;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter,none);backdrop-filter:var(--dsw-menu-backdrop-filter,none);border-radius:var(--dsw-radius-lg,12px);box-shadow:var(--dsw-elevation-prominent,0 12px 32px rgba(0,0,0,.18));color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;overflow:hidden}',
        '.dgd-head{display:flex;align-items:center;gap:8px;padding:10px 12px 6px;min-width:0}',
        '.dgd-head-icon{color:var(--dsw-alias-label-secondary);display:inline-flex;flex:none}',
        '.dgd-head-text{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}',
        '.dgd-head-title{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.dgd-head-sub{color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}',
        '.dgd-icon-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
        '.dgd-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.dgd-icon-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
        '.dgd-search{padding:0 10px 6px}',
        '.dgd-input{width:100%;height:28px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;outline:none}',
        '.dgd-input:focus{border-color:var(--dsw-alias-brand-primary)}',
        '.dgd-body{overflow:auto;padding:2px 6px 6px;min-height:0;flex:1}',
        '.dgd-section{color:var(--dsw-alias-label-tertiary);font-size:11px;padding:8px 6px 4px;letter-spacing:.02em}',
        '.dgd-row{display:flex;align-items:center;gap:8px;min-height:32px;padding:2px 8px;border-radius:var(--dsw-radius-sm,6px);cursor:pointer;min-width:0}',
        '.dgd-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
        '.dgd-row:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
        '.dgd-row[data-current="true"]{color:var(--dsw-alias-label-primary)}',
        '.dgd-row[data-disabled="true"]{cursor:default;opacity:.55}',
        '.dgd-row[data-disabled="true"]:hover{background:transparent}',
        '.dgd-row-icon{display:inline-flex;flex:none;color:var(--dsw-alias-label-secondary)}',
        '.dgd-row-main{display:flex;flex-direction:column;min-width:0;flex:1;gap:0}',
        '.dgd-row-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.dgd-row-sub{color:var(--dsw-alias-label-tertiary);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.dgd-row-trail{color:var(--dsw-alias-label-tertiary);font-size:11px;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}',
        '.dgd-row-action{color:var(--dsw-alias-brand-primary);opacity:0}',
        '.dgd-row:hover .dgd-row-action{opacity:1}',
        '.dgd-warn{margin:0 10px 8px;padding:8px 10px;border:1px solid var(--dsw-alias-state-warn-primary);border-radius:var(--dsw-radius-md,8px);color:var(--dsw-alias-label-primary);background:transparent}',
        '.dgd-warn-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}',
        '.dgd-error{margin:0 10px 8px;padding:8px 10px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:var(--dsw-radius-md,8px);color:var(--dsw-alias-state-error-primary);word-break:break-word}',
        '.dgd-foot{border-top:1px solid var(--dsw-alias-border-l1);padding:8px 10px;display:flex;flex-direction:column;gap:8px}',
        '.dgd-foot-row{display:flex;gap:8px}',
        '.dgd-btn{appearance:none;height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}',
        '.dgd-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
        '.dgd-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
        '.dgd-btn:disabled{opacity:.55;cursor:default}',
        '.dgd-btn-primary{border-color:transparent;background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,#fff)}',
        '.dgd-btn-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary))}',
        '.dgd-btn-ghost{border-color:transparent;color:var(--dsw-alias-label-secondary)}',
        '.dgd-merge-title{font-weight:600;margin-bottom:6px}',
        '.dgd-conflict{display:flex;align-items:center;gap:8px;margin:4px 0}',
        '.dgd-conflict .dgd-path{flex:1;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px}',
        '.dgd-mode{display:flex;gap:6px;margin:8px 0;flex-wrap:wrap}',
        '.dgd-mode .dgd-btn[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l1)}',
        '.dgd-merge-dialog{display:flex;flex-direction:column;gap:2px;padding:4px 6px}',
        '.dgd-field-label{color:var(--dsw-alias-label-tertiary);font-size:11px;margin-bottom:4px}',
        '.dgd-empty{color:var(--dsw-alias-label-tertiary);padding:12px 8px;text-align:center}',
        '.dgd-mono{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Consolas,monospace)}',
        '.gdt-root{display:flex;flex-direction:column;height:100%;min-height:0;font:inherit;font-size:13px;color:var(--dsw-alias-label-primary)}',
        '.gdt-bar{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex-wrap:wrap}',
        '.gdt-seg{display:inline-flex;gap:2px;padding:2px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-2)}',
        '.gdt-seg-btn{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;padding:2px 8px;border-radius:calc(var(--dsw-radius-sm,6px) - 2px);cursor:pointer;white-space:nowrap}',
        '.gdt-seg-btn[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}',
        '.gdt-seg-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
        '.gdt-tabs{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-overlay);align-self:center}',
        '.gdt-tab{appearance:none;background:transparent;border:0;padding:3px 10px;border-radius:calc(var(--dsw-radius-md,8px) - 2px);color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}',
        '.gdt-tab:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.gdt-tab[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-link);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.10)}',
        '.gdt-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
        '.gdt-caret{font-size:10px;opacity:.7;margin-left:2px}',
        '.gdt-link{appearance:none;background:none;border:0;padding:0;color:var(--dsw-alias-link);cursor:pointer;text-align:left;font:inherit;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-link:hover{text-decoration:underline}',
        '.gdt-sync-banner{border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);padding:8px 10px;display:flex;flex-direction:column;gap:6px}',
        '.gdt-sync-title{font-weight:600;font-size:13px;line-height:18px}',
        '.gdt-badge{appearance:none;min-width:18px;height:18px;padding:0 5px;border-radius:9px;border:0;background:var(--dsw-alias-state-warn-primary);color:#fff;font:inherit;font-size:11px;line-height:18px;cursor:pointer;transition:filter .14s ease,transform .08s ease}',
        '.gdt-badge:hover{filter:brightness(1.08)}',
        '.gdt-badge:active{transform:translateY(1px)}',
        '.gdt-tok-comment{color:var(--dsw-alias-label-tertiary);font-style:italic}',
        '.gdt-tok-string{color:var(--dsw-alias-state-success-primary)}',
        '.gdt-tok-number{color:var(--dsw-alias-state-warn-primary)}',
        '.gdt-tok-keyword{color:var(--dsw-alias-link)}',
        '.gdt-tok-tag{color:var(--dsw-alias-state-info-primary,var(--dsw-alias-link))}',
        '.gdt-tok-attr{color:var(--dsw-alias-label-secondary)}',
        '.gdt-tok-heading{color:var(--dsw-alias-label-primary);font-weight:600}',
        '.gdt-tok-link{color:var(--dsw-alias-link);text-decoration:underline}',
        '.gdt-preview-backdrop{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35);pointer-events:auto}',
        '.gdt-preview-panel{display:flex;flex-direction:column;width:min(1180px,92vw);height:min(82vh,900px);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);box-shadow:var(--dsw-elevation-prominent,none);overflow:hidden}',
        '.gdt-preview-head{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);min-width:0}',
        '.gdt-preview-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:13px;color:var(--dsw-alias-label-primary)}',
        '.gdt-preview-count{font-size:12px;color:var(--dsw-alias-label-tertiary);flex:none}',
        '.gdt-preview-body{flex:1;min-height:0;display:flex;flex-direction:column}',
        '.gdt-preview-scroll{flex:1;min-height:0}',
        '.gdt-preview-foot{padding:6px 12px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-model-name{max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-mp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 10px;border-radius:6px;cursor:pointer;font-size:13px;color:var(--dsw-alias-label-primary)}',
        '.gdt-mp-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
        '.gdt-mp-row[data-current="true"]{font-weight:600}',
        '.gdt-mp-label{color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-mp-value{display:inline-flex;align-items:center;gap:6px;max-width:190px;color:var(--dsw-alias-label-primary)}',
        '.gdt-mp-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-mp-caret{font-size:10px;opacity:.6}',
        '.gdt-mp-check{color:var(--dsw-alias-link);margin-left:4px}',
        '.gct-draft-summary{margin:6px 10px 0;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);padding:8px;display:flex;flex-direction:column;gap:4px;max-height:180px;overflow:auto}',
        '.gct-draft-files{display:flex;flex-direction:column;gap:2px;min-width:0}',
        '.gdt-mp-list .gdt-mp-row{padding:6px 10px;font-size:12.5px}',
        '.gdt-summary{color:var(--dsw-alias-label-tertiary);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}',
        '.gdt-spacer{flex:1}',
        '.gdt-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:1px solid transparent;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .14s ease,color .14s ease,border-color .14s ease,opacity .14s ease,transform .08s ease,box-shadow .14s ease}',
        '.gdt-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.gdt-btn:active{background:var(--dsw-alias-interactive-bg-hover);transform:translateY(1px)}',
        '.gdt-btn[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.gdt-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
        '.gdt-btn:disabled{opacity:.45;cursor:not-allowed}',
        '.gdt-btn:disabled:hover{background:transparent;color:var(--dsw-alias-label-secondary)}',
        '.gdt-btn svg{flex:none}',
        '.gdt-status-pair{display:inline-flex;gap:2px;width:26px;flex:none}',
        '.gdt-status[data-kind="worktree"]{opacity:.6}',
        '.gdt-row-actions{display:inline-flex;gap:2px;opacity:0;transition:opacity .12s ease}',
        '.gdt-file:hover .gdt-row-actions,.gdt-file:focus-visible .gdt-row-actions{opacity:1}',
        '.gdt-dir{display:flex;align-items:center;gap:6px;height:28px;padding:0 6px;border-radius:var(--dsw-radius-sm,6px);cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12.5px}',
        '.gdt-dir:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.gdt-dir-caret{display:inline-block;width:10px;font-size:10px;opacity:.7;flex:none}',
        '.gdt-popup{position:fixed;z-index:70;width:min(360px,92vw);max-height:min(420px,80vh);overflow:auto;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);box-shadow:var(--dsw-elevation-prominent,0 12px 32px -12px rgba(0,0,0,.32));padding:7px;display:flex;flex-direction:column;gap:2px;animation:gdt-pop-in .14s ease-out;transform-origin:top left}',
        '.gdt-popup.gdt-popup-narrow{width:min(280px,92vw)}',
        '.gdt-popup-body{display:flex;flex-direction:column;gap:2px;min-width:0}',
        '.gdt-popup-title{font-weight:600;font-size:12px;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);padding:5px 8px 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-popup-row{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:var(--dsw-radius-md,8px);cursor:pointer;font-size:12.5px;color:var(--dsw-alias-label-primary);min-width:0;transition:background-color .14s ease,color .14s ease}',
        '.gdt-popup-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
        '.gdt-popup-row:active{background:color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 80%, var(--dsw-alias-border-l1))}',
        '.gdt-popup-row:focus-visible{outline:2px solid var(--dsw-alias-link);outline-offset:-2px}',
        '.gdt-popup-row[data-active="true"]{background:color-mix(in srgb, var(--dsw-alias-link) 12%, transparent)}',
        '.gdt-popup-row[data-disabled="true"]{opacity:.45;cursor:not-allowed}',
        '.gdt-popup-row[data-disabled="true"]:hover{background:transparent}',
        '.gdt-popup-icon{width:22px;height:22px;flex:0 0 22px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);font-size:12px;line-height:1;color:var(--dsw-alias-label-secondary);transition:background-color .14s ease,color .14s ease}',
        '.gdt-popup-row:hover .gdt-popup-icon{background:color-mix(in srgb, var(--dsw-alias-label-primary) 11%, transparent);color:var(--dsw-alias-label-primary)}',
        '.gdt-popup-row[data-disabled="true"] .gdt-popup-icon{background:transparent}',
        '.gdt-popup-row[data-active="true"] .gdt-popup-icon{background:color-mix(in srgb, var(--dsw-alias-link) 16%, transparent);color:var(--dsw-alias-link)}',
        '.gdt-popup-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-popup-hint{flex:0 0 auto;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-popup-hint[data-done="true"]{color:var(--dsw-alias-link)}',
        '.gdt-popup-sub{color:var(--dsw-alias-label-tertiary);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
        '.gdt-popup-sep{height:1px;margin:5px 4px;background:linear-gradient(to right, transparent, var(--dsw-alias-border-l1) 10%, var(--dsw-alias-border-l1) 90%, transparent)}',
        '.gdt-popup-add{display:flex;gap:6px;padding:4px 2px}',
        '.gdt-popup-add .gdt-input{flex:1;min-width:0;height:24px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:0 6px}',
        '.gdt-popup.gdt-popup-adv{width:min(400px,92vw);padding:0}',
        '.gdt-adv{display:flex;flex-direction:column;padding:12px}',
        '.gdt-adv-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}',
        '.gdt-adv-heading{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}',
        '.gdt-adv-group{display:flex;flex-direction:column;gap:8px;min-width:0}',
        '.gdt-adv-group + .gdt-adv-group{margin-top:12px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}',
        '.gdt-adv-group-title{font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
        '.gdt-adv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px}',
        '.gdt-adv-grid-2{grid-template-columns:repeat(2,minmax(0,1fr))}',
        '.gdt-btn.gdt-adv-btn{height:28px;justify-content:center;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;font-weight:500}',
        '.gdt-btn.gdt-adv-btn:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);color:var(--dsw-alias-label-primary)}',
        '.gdt-btn.gdt-adv-btn:active{transform:translateY(1px)}',
        '.gdt-btn.gdt-adv-btn:focus-visible{outline:2px solid var(--dsw-alias-link);outline-offset:1px}',
        '.gdt-btn.gdt-adv-btn:disabled{opacity:.45;cursor:not-allowed}',
        '.gdt-btn.gdt-adv-btn:disabled:hover{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}',
        '.gdt-btn.gdt-adv-btn[data-tone="primary"]{background:var(--dsw-alias-link);border-color:transparent;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
        '.gdt-btn.gdt-adv-btn[data-tone="primary"]:hover{background:var(--dsw-alias-link);color:#fff;filter:brightness(1.07);border-color:transparent}',
        '.gdt-btn.gdt-adv-btn[data-tone="danger"]{color:var(--dsw-alias-state-error-primary)}',
        '.gdt-btn.gdt-adv-btn[data-tone="danger"]:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);color:var(--dsw-alias-state-error-primary)}',
        '.gdt-adv-list{display:flex;flex-direction:column;gap:6px}',
        '.gdt-adv-item{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);transition:border-color .14s ease}',
        '.gdt-adv-item:hover{border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent)}',
        '.gdt-adv-item-row{flex-direction:row;align-items:center;gap:8px}',
        '.gdt-adv-item-head{display:flex;align-items:baseline;gap:8px;min-width:0}',
        '.gdt-adv-item-row .gdt-adv-item-head{flex:1}',
        '.gdt-adv-item-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--dsw-alias-label-primary)}',
        '.gdt-adv-item-meta{flex:none;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-adv-item-actions{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}',
        '.gdt-adv-item-actions .gdt-btn{height:22px;padding:0 8px;font-size:11.5px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary)}',
        '.gdt-adv-item-actions .gdt-btn:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);color:var(--dsw-alias-label-primary)}',
        '.gdt-adv-item-actions .gdt-btn[data-tone="danger"]{color:var(--dsw-alias-state-error-primary)}',
        '.gdt-adv-item-actions .gdt-btn[data-tone="danger"]:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);color:var(--dsw-alias-state-error-primary)}',
        '.gdt-adv-empty{margin:0;padding:8px;border:1px dashed var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);color:var(--dsw-alias-label-tertiary);font-size:12px;text-align:center}',
        '.gdt-popup.gdt-popup-repo{width:min(440px,92vw);padding:7px}',
        '.gdt-scan-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:1px 2px 3px}',
        '.gdt-scan-head .gdt-popup-title{padding:2px 4px}',
        '.gdt-scan-meta{display:flex;align-items:center;gap:8px;padding:0 6px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary);min-width:0}',
        '.gdt-scan-root{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace)}',
        '.gdt-scan-count{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}',
        '.gdt-scan-status{display:flex;align-items:center;gap:8px;padding:10px 8px;color:var(--dsw-alias-label-secondary);font-size:12px}',
        '.gdt-scan-list{display:flex;flex-direction:column;gap:2px;max-height:min(42vh,320px);overflow:auto;padding-right:2px}',
        '.gdt-scan-row{gap:8px;min-height:30px}',
        '.gdt-scan-name{flex:0 1 auto;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary)}',
        '.gdt-scan-rel{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-scan-branch{flex:none;display:inline-flex;align-items:center;gap:4px;max-width:34%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);border-radius:10px;padding:1px 7px}',
        '.gdt-scan-row[data-active="true"] .gdt-scan-branch{background:color-mix(in srgb, var(--dsw-alias-link) 14%, transparent);color:var(--dsw-alias-link)}',
        '.gdt-scan-check{flex:none;color:var(--dsw-alias-link);font-size:12px;font-weight:600}',
        '.gdt-scan-remove{flex:none;height:22px;width:22px;padding:0;justify-content:center;border-radius:6px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-scan-remove:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);color:var(--dsw-alias-state-error-primary)}',
        '.gdt-scan-extra{display:flex;flex-direction:column;gap:2px;margin-top:6px;padding-top:6px;border-top:1px dashed var(--dsw-alias-border-l1)}',
        '.gdt-scan-extra-title{padding:2px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-scan-empty{display:flex;flex-direction:column;gap:5px;padding:16px 12px;margin:2px 0}',
        '.gdt-scan-empty-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}',
        '.gdt-scan-empty-hint{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-del-search{display:flex;padding:2px 0 6px}',
        '.gdt-del-list{display:flex;flex-direction:column;gap:2px;max-height:min(34vh,260px);overflow:auto;padding-right:2px}',
        '.gdt-del-row{gap:8px;min-height:30px}',
        '.gdt-del-name{flex:0 1 auto;font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary);max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-del-badge{flex:none;font-size:11px;line-height:16px;padding:1px 7px;border-radius:10px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);color:var(--dsw-alias-label-tertiary);max-width:30%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-del-badge[data-tone="current"]{color:var(--dsw-alias-link);background:color-mix(in srgb, var(--dsw-alias-link) 12%, transparent)}',
        '.gdt-del-meta{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-del-facts{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}',
        '.gdt-del-fact{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-del-fact[data-tone="ok"]{color:var(--dsw-alias-state-success-primary)}',
        '.gdt-del-fact[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary)}',
        '.gdt-del-note{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-del-warn{font-size:11.5px;line-height:16px;color:var(--dsw-alias-state-error-primary)}',
        '.gdt-del-check{display:flex;align-items:flex-start;gap:6px;font-size:12px;color:var(--dsw-alias-label-primary);cursor:pointer;padding:2px 0}',
        '.gdt-del-check input{margin:2px 0 0;flex:none}',
        '.gdt-del-preview .gct-actions{margin-top:8px}',
        '.gdt-spinner{display:inline-block;width:11px;height:11px;border:1.5px solid currentColor;border-right-color:transparent;border-radius:50%;animation:gdt-spin .7s linear infinite;flex:none}',
        '@keyframes gdt-spin{to{transform:rotate(360deg)}}',
        '@keyframes gdt-pop-in{from{opacity:0;transform:translateY(-4px) scale(.985)}to{opacity:1;transform:none}}',
        '@media (prefers-reduced-motion: reduce){.gdt-popup{animation:none}.gdt-btn,.gdt-popup-row,.gdt-popup-icon,.gdt-file,.gdt-history-row,.gdt-badge{transition:none}}',
        '.gdt-popup::-webkit-scrollbar,.gct-conflict-list::-webkit-scrollbar,.gdt-files::-webkit-scrollbar,.gdt-history-list::-webkit-scrollbar,.gdt-history-detail::-webkit-scrollbar{width:8px;height:8px}',
        '.gdt-popup::-webkit-scrollbar-thumb,.gct-conflict-list::-webkit-scrollbar-thumb,.gdt-files::-webkit-scrollbar-thumb,.gdt-history-list::-webkit-scrollbar-thumb,.gdt-history-detail::-webkit-scrollbar-thumb{background:color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);border-radius:8px}',
        '.gdt-popup::-webkit-scrollbar-thumb:hover,.gct-conflict-list::-webkit-scrollbar-thumb:hover,.gdt-files::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent)}',
        '.gdt-popup::-webkit-scrollbar-track,.gct-conflict-list::-webkit-scrollbar-track,.gdt-files::-webkit-scrollbar-track{background:transparent}',
        '.gdt-status-groups{display:inline-flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}',
        '.gdt-status-group{display:inline-flex;align-items:center;gap:4px;min-width:0}',
        '.gdt-status-group + .gdt-status-group{border-left:1px solid var(--dsw-alias-border-l1);padding-left:8px}',
        '.gdt-status-label{color:var(--dsw-alias-label-tertiary);font-size:11px}',
        '.gdt-root[data-narrow="true"] .gdt-bar{gap:6px;padding:6px 8px}',
        '.gdt-root[data-narrow="true"] .gdt-status-groups{width:100%;order:20}',
        '.gdt-root[data-narrow="true"] .gct-commit-row{flex-wrap:wrap}',
        '.gdt-root[data-narrow="true"] .gct-remote{flex-wrap:wrap}',
        '.gdt-root[data-narrow="true"] .gdt-files{max-height:30%}',
        '.gdt-root[data-narrow="true"] .gdt-diff-path{font-size:11px}',
        '.gdt-root[data-narrow="true"] .gct-file-head{flex-wrap:wrap}',
        '.gdt-status-pair{display:inline-flex;gap:2px;width:26px;flex:none}',
        '.gdt-status[data-kind="worktree"]{opacity:.6}',
        '.gdt-row-actions{display:inline-flex;gap:2px;opacity:0;transition:opacity .12s ease}',
        '.gdt-file:hover .gdt-row-actions,.gdt-file:focus-visible .gdt-row-actions{opacity:1}',
        '.gdt-dir{display:flex;align-items:center;gap:6px;height:28px;padding:0 6px;border-radius:var(--dsw-radius-sm,6px);cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12.5px}',
        '.gdt-dir:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
        '.gdt-dir-caret{display:inline-block;width:10px;font-size:10px;opacity:.7;flex:none}',
        '.gdt-popup{position:fixed;z-index:70;width:min(360px,92vw);max-height:min(420px,80vh);overflow:auto;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);box-shadow:var(--dsw-elevation-prominent,0 12px 32px -12px rgba(0,0,0,.32));padding:7px;display:flex;flex-direction:column;gap:2px;animation:gdt-pop-in .14s ease-out;transform-origin:top left}',
        '.gdt-popup.gdt-popup-narrow{width:min(280px,92vw)}',
        '.gdt-popup-body{display:flex;flex-direction:column;gap:2px;min-width:0}',
        '.gdt-popup-title{font-weight:600;font-size:12px;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);padding:5px 8px 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-popup-row{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:var(--dsw-radius-md,8px);cursor:pointer;font-size:12.5px;color:var(--dsw-alias-label-primary);min-width:0;transition:background-color .14s ease,color .14s ease}',
        '.gdt-popup-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
        '.gdt-popup-row:active{background:color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 80%, var(--dsw-alias-border-l1))}',
        '.gdt-popup-row:focus-visible{outline:2px solid var(--dsw-alias-link);outline-offset:-2px}',
        '.gdt-popup-row[data-active="true"]{background:color-mix(in srgb, var(--dsw-alias-link) 12%, transparent)}',
        '.gdt-popup-row[data-disabled="true"]{opacity:.45;cursor:not-allowed}',
        '.gdt-popup-row[data-disabled="true"]:hover{background:transparent}',
        '.gdt-popup-icon{width:22px;height:22px;flex:0 0 22px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);font-size:12px;line-height:1;color:var(--dsw-alias-label-secondary);transition:background-color .14s ease,color .14s ease}',
        '.gdt-popup-row:hover .gdt-popup-icon{background:color-mix(in srgb, var(--dsw-alias-label-primary) 11%, transparent);color:var(--dsw-alias-label-primary)}',
        '.gdt-popup-row[data-disabled="true"] .gdt-popup-icon{background:transparent}',
        '.gdt-popup-row[data-active="true"] .gdt-popup-icon{background:color-mix(in srgb, var(--dsw-alias-link) 16%, transparent);color:var(--dsw-alias-link)}',
        '.gdt-popup-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-popup-hint{flex:0 0 auto;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-popup-hint[data-done="true"]{color:var(--dsw-alias-link)}',
        '.gdt-popup-sub{color:var(--dsw-alias-label-tertiary);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
        '.gdt-popup-sep{height:1px;margin:5px 4px;background:linear-gradient(to right, transparent, var(--dsw-alias-border-l1) 10%, var(--dsw-alias-border-l1) 90%, transparent)}',
        '.gdt-popup-add{display:flex;gap:6px;padding:4px 2px}',
        '.gdt-popup-add .gdt-input{flex:1;min-width:0;height:24px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:0 6px}',
        '.gdt-popup.gdt-popup-adv{width:min(400px,92vw);padding:0}',
        '.gdt-adv{display:flex;flex-direction:column;padding:12px}',
        '.gdt-adv-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}',
        '.gdt-adv-heading{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}',
        '.gdt-adv-group{display:flex;flex-direction:column;gap:8px;min-width:0}',
        '.gdt-adv-group + .gdt-adv-group{margin-top:12px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}',
        '.gdt-adv-group-title{font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}',
        '.gdt-adv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px}',
        '.gdt-adv-grid-2{grid-template-columns:repeat(2,minmax(0,1fr))}',
        '.gdt-btn.gdt-adv-btn{height:28px;justify-content:center;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;font-weight:500}',
        '.gdt-btn.gdt-adv-btn:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);color:var(--dsw-alias-label-primary)}',
        '.gdt-btn.gdt-adv-btn:active{transform:translateY(1px)}',
        '.gdt-btn.gdt-adv-btn:focus-visible{outline:2px solid var(--dsw-alias-link);outline-offset:1px}',
        '.gdt-btn.gdt-adv-btn:disabled{opacity:.45;cursor:not-allowed}',
        '.gdt-btn.gdt-adv-btn:disabled:hover{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}',
        '.gdt-btn.gdt-adv-btn[data-tone="primary"]{background:var(--dsw-alias-link);border-color:transparent;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
        '.gdt-btn.gdt-adv-btn[data-tone="primary"]:hover{background:var(--dsw-alias-link);color:#fff;filter:brightness(1.07);border-color:transparent}',
        '.gdt-btn.gdt-adv-btn[data-tone="danger"]{color:var(--dsw-alias-state-error-primary)}',
        '.gdt-btn.gdt-adv-btn[data-tone="danger"]:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);color:var(--dsw-alias-state-error-primary)}',
        '.gdt-adv-list{display:flex;flex-direction:column;gap:6px}',
        '.gdt-adv-item{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);transition:border-color .14s ease}',
        '.gdt-adv-item:hover{border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent)}',
        '.gdt-adv-item-row{flex-direction:row;align-items:center;gap:8px}',
        '.gdt-adv-item-head{display:flex;align-items:baseline;gap:8px;min-width:0}',
        '.gdt-adv-item-row .gdt-adv-item-head{flex:1}',
        '.gdt-adv-item-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--dsw-alias-label-primary)}',
        '.gdt-adv-item-meta{flex:none;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-adv-item-actions{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}',
        '.gdt-adv-item-actions .gdt-btn{height:22px;padding:0 8px;font-size:11.5px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary)}',
        '.gdt-adv-item-actions .gdt-btn:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);color:var(--dsw-alias-label-primary)}',
        '.gdt-adv-item-actions .gdt-btn[data-tone="danger"]{color:var(--dsw-alias-state-error-primary)}',
        '.gdt-adv-item-actions .gdt-btn[data-tone="danger"]:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);color:var(--dsw-alias-state-error-primary)}',
        '.gdt-adv-empty{margin:0;padding:8px;border:1px dashed var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);color:var(--dsw-alias-label-tertiary);font-size:12px;text-align:center}',
        '.gdt-popup.gdt-popup-repo{width:min(440px,92vw);padding:7px}',
        '.gdt-scan-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:1px 2px 3px}',
        '.gdt-scan-head .gdt-popup-title{padding:2px 4px}',
        '.gdt-scan-meta{display:flex;align-items:center;gap:8px;padding:0 6px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary);min-width:0}',
        '.gdt-scan-root{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace)}',
        '.gdt-scan-count{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}',
        '.gdt-scan-status{display:flex;align-items:center;gap:8px;padding:10px 8px;color:var(--dsw-alias-label-secondary);font-size:12px}',
        '.gdt-scan-list{display:flex;flex-direction:column;gap:2px;max-height:min(42vh,320px);overflow:auto;padding-right:2px}',
        '.gdt-scan-row{gap:8px;min-height:30px}',
        '.gdt-scan-name{flex:0 1 auto;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary)}',
        '.gdt-scan-rel{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-scan-branch{flex:none;display:inline-flex;align-items:center;gap:4px;max-width:34%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);border-radius:10px;padding:1px 7px}',
        '.gdt-scan-row[data-active="true"] .gdt-scan-branch{background:color-mix(in srgb, var(--dsw-alias-link) 14%, transparent);color:var(--dsw-alias-link)}',
        '.gdt-scan-check{flex:none;color:var(--dsw-alias-link);font-size:12px;font-weight:600}',
        '.gdt-scan-remove{flex:none;height:22px;width:22px;padding:0;justify-content:center;border-radius:6px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-scan-remove:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);color:var(--dsw-alias-state-error-primary)}',
        '.gdt-scan-extra{display:flex;flex-direction:column;gap:2px;margin-top:6px;padding-top:6px;border-top:1px dashed var(--dsw-alias-border-l1)}',
        '.gdt-scan-extra-title{padding:2px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-scan-empty{display:flex;flex-direction:column;gap:5px;padding:16px 12px;margin:2px 0}',
        '.gdt-scan-empty-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}',
        '.gdt-scan-empty-hint{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-del-search{display:flex;padding:2px 0 6px}',
        '.gdt-del-list{display:flex;flex-direction:column;gap:2px;max-height:min(34vh,260px);overflow:auto;padding-right:2px}',
        '.gdt-del-row{gap:8px;min-height:30px}',
        '.gdt-del-name{flex:0 1 auto;font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary);max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-del-badge{flex:none;font-size:11px;line-height:16px;padding:1px 7px;border-radius:10px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);color:var(--dsw-alias-label-tertiary);max-width:30%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-del-badge[data-tone="current"]{color:var(--dsw-alias-link);background:color-mix(in srgb, var(--dsw-alias-link) 12%, transparent)}',
        '.gdt-del-meta{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-del-facts{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}',
        '.gdt-del-fact{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.gdt-del-fact[data-tone="ok"]{color:var(--dsw-alias-state-success-primary)}',
        '.gdt-del-fact[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary)}',
        '.gdt-del-note{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
        '.gdt-del-warn{font-size:11.5px;line-height:16px;color:var(--dsw-alias-state-error-primary)}',
        '.gdt-del-check{display:flex;align-items:flex-start;gap:6px;font-size:12px;color:var(--dsw-alias-label-primary);cursor:pointer;padding:2px 0}',
        '.gdt-del-check input{margin:2px 0 0;flex:none}',
        '.gdt-del-preview .gct-actions{margin-top:8px}',
        '.gdt-select{height:24px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:0 4px;max-width:180px}',
        '.gdt-split{display:flex;flex-direction:column;min-height:0;flex:1}',
        '.gdt-files{max-height:38%;overflow:auto;border-bottom:1px solid var(--dsw-alias-border-l1);padding:2px 6px 6px}',
        '.gdt-file{display:flex;align-items:center;gap:8px;min-height:28px;padding:2px 6px;border-radius:var(--dsw-radius-sm,6px);cursor:pointer;min-width:0;transition:background-color .12s ease,box-shadow .12s ease}',
        '.gdt-file:hover{background:var(--dsw-alias-interactive-bg-hover)}',
        '.gdt-file[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);box-shadow:inset 2px 0 0 var(--dsw-alias-link)}',
        '.gdt-file:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
        '.gdt-status{flex:none;width:14px;text-align:center;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary)}',
        '.gdt-status[data-status="A"],.gdt-status[data-status="?"]{color:var(--dsw-alias-state-success-primary)}',
        '.gdt-status[data-status="D"]{color:var(--dsw-alias-state-error-primary)}',
        '.gdt-status[data-status="U"]{color:var(--dsw-alias-state-warn-primary)}',
        '.gdt-status[data-status="M"],.gdt-status[data-status="R"],.gdt-status[data-status="C"]{color:var(--dsw-alias-brand-primary)}',
        '.gdt-path{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
        '.gdt-counts{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums;display:inline-flex;gap:6px}',
        '.gdt-add{color:var(--dsw-alias-state-success-primary)}',
        '.gdt-del{color:var(--dsw-alias-state-error-primary)}',
        '.gdt-diff{flex:1;min-height:0;display:flex;flex-direction:column}',
        '.gdt-diff-bar{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);min-width:0}',
        '.gdt-diff-path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px;color:var(--dsw-alias-label-secondary)}',
        '.gdt-scroll{flex:1;overflow:auto;min-height:0;background:var(--dsw-alias-bg-base)}',
        '.gdt-hunk-head{padding:2px 10px;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-layer-2);font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11px;position:sticky;top:0}',
        '.gdt-line{display:flex;align-items:flex-start;min-height:18px;line-height:18px;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px;white-space:pre}',
        '.gdt-line[data-kind="+"]{background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)}',
        '.gdt-line[data-kind="-"]{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent)}',
        '.gdt-line[data-wrap="true"]{white-space:pre-wrap;word-break:break-all}',
        '.gdt-no{flex:none;width:44px;text-align:right;padding-right:8px;color:var(--dsw-alias-label-tertiary);user-select:none;font-variant-numeric:tabular-nums}',
        '.gdt-sign{flex:none;width:14px;text-align:center;color:var(--dsw-alias-label-secondary);user-select:none}',
        '.gdt-text{flex:1;min-width:0;padding-right:10px}',
        '.gdt-side{display:flex;min-width:0}',
        '.gdt-side-col{flex:1;min-width:0;border-right:1px solid var(--dsw-alias-border-l1)}',
        '.gdt-side-col:last-child{border-right:0}',
        '.gdt-side-line{display:flex;align-items:flex-start;min-height:18px;line-height:18px;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px;white-space:pre}',
        '.gdt-side-line[data-kind="+"]{background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)}',
        '.gdt-side-line[data-kind="-"]{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent)}',
        '.gdt-side-line[data-wrap="true"]{white-space:pre-wrap;word-break:break-all}',
        '.gdt-empty{color:var(--dsw-alias-label-tertiary);padding:18px;text-align:center}',
        '.gdt-note{padding:10px;color:var(--dsw-alias-label-tertiary);font-size:12px}',
        '.gdt-error{padding:10px;color:var(--dsw-alias-state-error-primary);font-size:12px;word-break:break-word}',
        '.gct-commit{padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:6px}',
        '.gct-message{width:100%;box-sizing:border-box;min-height:44px;max-height:120px;resize:vertical;padding:7px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;outline:none;transition:border-color .14s ease,box-shadow .14s ease}',
        '.gct-message:focus{border-color:var(--dsw-alias-link);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-link) 16%, transparent)}',
        '.gct-commit-row{display:flex;align-items:center;gap:8px}',
        '.gct-amend{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer}',
        '.gct-check{margin:0;flex:none;accent-color:var(--dsw-alias-brand-primary)}',
        '.gct-remote{display:flex;align-items:center;gap:6px;flex-wrap:wrap;row-gap:4px;padding:7px 10px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
        '.gct-remote .gdt-btn{height:26px;padding:0 9px}',
        '.gct-remote .gdt-btn.gdt-ai-btn{padding:0 11px}',
        '.gdt-branch-btn{font-weight:600;color:var(--dsw-alias-label-primary);max-width:260px}',
        '.gdt-branch-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}',
        '.gct-file-head{display:flex;align-items:center;gap:6px;padding:2px 4px 4px}',
        '.gct-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}',
        '.gct-config{padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:6px}',
        '.gct-config-title{font-weight:600}',
        '.gct-config-row{display:flex;align-items:center;gap:8px}',
        '.gct-config-label{color:var(--dsw-alias-label-secondary);font-size:12px;min-width:120px;flex:none}',
        '.gct-merge{padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:6px}',
        '.gct-conflict-list{max-height:min(46vh,360px);overflow-y:auto;overscroll-behavior:contain;padding-right:4px;margin-right:-2px;border-radius:var(--dsw-radius-sm,6px)}',
        '.gct-conflict-list:focus-visible{outline:2px solid var(--dsw-alias-link);outline-offset:1px}',
        '.gct-merge-list{max-height:240px;overflow:auto;display:flex;flex-direction:column}',
        '.gdt-patch-bar{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-link) 8%, transparent)}',
        '.gdt-line[data-selected="true"]{background:color-mix(in srgb, var(--dsw-alias-link) 18%, transparent)}',
        '.gdt-line[role="button"]{cursor:pointer}',
        '.gdt-hunk-head{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;z-index:1;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:11.5px;line-height:18px;padding:1px 6px}',
        '.gdt-hunk-btn{height:18px;padding:0 6px;font-size:10.5px;flex:none}',
        '.gct-conflict{display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--dsw-alias-border-l1);padding:4px 0}',
        '.gct-conflict-editor{border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,8px);padding:6px;display:flex;flex-direction:column;gap:6px;background:var(--dsw-alias-bg-layer-1)}',
        '.gct-conflict-tabs{display:flex;flex-wrap:wrap;gap:4px}',
        '.gct-conflict-body{min-height:120px;max-height:320px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-base)}',
        '.gct-conflict-pre{margin:0;padding:6px;font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px;line-height:17px;white-space:pre;color:var(--dsw-alias-label-primary)}',
        '.gct-conflict-textarea{width:100%;height:280px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px;line-height:17px;padding:6px;resize:vertical}',
        '.gdt-history{flex:1;min-height:0;display:flex;flex-direction:column}',
        '.gdt-history-bar{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex-wrap:wrap}',
        '.gdt-history-compare{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex-wrap:wrap}',
        '.gdt-history-split{flex:1;min-height:0;display:flex}',
        '.gdt-history-list{width:44%;min-width:220px;overflow:auto;border-right:1px solid var(--dsw-alias-border-l1)}',
        '.gdt-history-row{display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:pointer;border-radius:var(--dsw-radius-sm,6px);min-width:0;transition:background-color .12s ease}',
        '.gdt-history-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
        '.gdt-history-row[data-active="true"]{background:color-mix(in srgb, var(--dsw-alias-link) 12%, transparent)}',
        '.gdt-history-subject{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px}',
        '.gdt-history-detail{flex:1;min-width:0;overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}',
        '.gdt-history-commit{display:flex;flex-direction:column;gap:4px;min-width:0}',
        '.gdt-history-files{display:flex;flex-direction:column;gap:2px}',
        '.gdt-ai-btn{background:var(--dsw-alias-link);color:#fff;border-color:transparent;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
        '.gdt-ai-btn:hover{background:var(--dsw-alias-link);color:#fff;filter:brightness(1.07);box-shadow:0 2px 6px rgba(0,0,0,.16)}',
        '.gdt-ai-btn:active{transform:translateY(1px);box-shadow:0 1px 1px rgba(0,0,0,.12)}',
        '.gdt-ai-btn:disabled{opacity:.55;cursor:not-allowed;filter:none;box-shadow:none}',
        '.gct-ai{display:flex;flex-direction:column;gap:6px;margin:8px 10px 0;padding:8px;border:1px solid color-mix(in srgb, var(--dsw-alias-link) 35%, transparent);border-radius:var(--dsw-radius-md,8px);background:color-mix(in srgb, var(--dsw-alias-link) 6%, transparent)}',
        '.gct-ai-preview{max-height:220px;overflow:auto;margin-top:6px}',
        '.gdt-history-diff{border-top:1px solid var(--dsw-alias-border-l1);margin-top:6px;padding-top:6px}',
        '.gdt-mono{font-family:var(--dsw-font-mono,ui-monospace,Consolas,monospace);font-size:12px}',
      ].join('\n')
      if (existing === null) document.head.appendChild(style)
    }

    // ── Icons ─────────────────────────────────────────────────────────────

    function BranchIcon(props) {
      const size = props !== undefined && props.size !== undefined ? props.size : 14
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M4.5 2.75v8.5M4.5 7.25c0 2.2 3.5 1.6 3.5 4.25',
          stroke: 'currentColor', 'stroke-width': '1.4', 'stroke-linecap': 'round',
        }),
        h('circle', { cx: '4.5', cy: '11.75', r: '1.5', fill: 'currentColor' }),
        h('circle', { cx: '4.5', cy: '2.75', r: '1.5', fill: 'currentColor' }),
        h('circle', { cx: '11.25', cy: '11.75', r: '1.5', fill: 'currentColor' }))
    }

    function CheckIcon(props) {
      const size = props !== undefined && props.size !== undefined ? props.size : 13
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M3.5 8.5l3 3 6-6.5', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))
    }

    function PlusIcon(props) {
      const size = props !== undefined && props.size !== undefined ? props.size : 13
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 3.5v9M3.5 8h9', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' }))
    }

    function RefreshIcon(props) {
      const size = props !== undefined && props.size !== undefined ? props.size : 13
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M13 8a5 5 0 1 1-1.6-3.7M13 3v2.6h-2.6',
          stroke: 'currentColor', 'stroke-width': '1.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }))
    }

    function ListIcon(props) {
      const size = props !== undefined && props.size !== undefined ? props.size : 13
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M3 4.5h10M3 8h10M3 11.5h10',
          stroke: 'currentColor', 'stroke-width': '1.4', 'stroke-linecap': 'round',
        }))
    }

    function MergeIcon(props) {
      const size = props !== undefined && props.size !== undefined ? props.size : 12
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M12.5 3.5v3.2c0 1.8-1.5 2.3-3.5 2.8-2 .5-3.5 1-3.5 2.8v1.2',
          stroke: 'currentColor', 'stroke-width': '1.3', 'stroke-linecap': 'round',
        }),
        h('path', { d: 'M3.2 13.2l2.3-2.4 2.3 2.4', stroke: 'currentColor', 'stroke-width': '1.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))
    }

    // ── Chip (conversation.composer.dock) ────────────────────────────────

    function chipMeta(repo) {
      const parts = []
      if (repo.ahead > 0) parts.push(`↑${repo.ahead}`)
      if (repo.behind > 0) parts.push(`↓${repo.behind}`)
      return parts.join(' ')
    }

    function Chip(props) {
      useLang()
      const snapshot = useStore()
      const sessionId = props !== undefined ? props.sessionId : undefined
      React.useEffect(() => {
        ensureStyle()
      }, [])
      React.useEffect(() => {
        if (typeof sessionId !== 'string' || sessionId === '') return undefined
        void refreshRepo(sessionId)
        const tick = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          void refreshRepo(sessionId, { silent: true })
        }
        const timer = setInterval(tick, POLL_MS)
        window.addEventListener('focus', tick)
        const offRepo = onRepoChanged((changedSession) => {
          if (changedSession === sessionId) void refreshRepo(sessionId, { silent: true })
        })
        return () => {
          clearInterval(timer)
          window.removeEventListener('focus', tick)
          offRepo()
        }
      }, [sessionId])

      React.useEffect(() => {
        // Close a panel that belongs to the Session the user just left, and
        // never show this Session the previous one's repository. A benign
        // remount of the same chip keeps both.
        const previous = chipSessionId
        chipSessionId = sessionId
        if (previous !== null && previous !== sessionId) {
          if (state.open === true && state.sessionId === previous) closePanel()
          setState({
            repo: null,
            repoSessionId: null,
            repoStatus: 'idle',
            repoError: null,
            branches: null,
            branchesStatus: 'idle',
            branchesError: null,
          })
        }
      }, [sessionId])

      if (typeof sessionId !== 'string' || sessionId === '') return null
      // A value loaded for another Session must never leak into this chip.
      const bound = snapshot.repoSessionId === sessionId
      const repo = bound ? snapshot.repo : null
      const repoStatus = bound ? snapshot.repoStatus : 'idle'

      // No chip at all outside a repository, and no loading placeholder that
      // would shift the dock's centred status line while the read settles.
      if (repoStatus === 'not-repo' || notRepoCache.has(sessionId)) return null
      if (repo === null && repoStatus === 'error') {
        const error = snapshot.repoError
        const label = error !== null && error !== undefined && error.code === 'git-missing' ? t('chip.gitMissing') : t('chip.error')
        return h('button', {
          type: 'button',
          className: 'dgd-chip',
          'data-error': 'true',
          title: errorText(error),
          onClick: () => {
            void refreshRepo(sessionId)
          },
        },
        h('span', { className: 'dgd-chip-icon' }, h(BranchIcon, null)),
        h('span', { className: 'dgd-chip-label' }, label))
      }
      if (repo === null) return null

      const isOpen = snapshot.open === true && snapshot.sessionId === sessionId
      const name = repo.detached === true ? t('chip.detached') : (repo.branch ?? 'HEAD')
      const meta = chipMeta(repo)
      const changed = repo.changes === undefined ? 0 : repo.changes.changed
      const titleParts = [name]
      if (repo.head !== null && repo.head !== undefined) titleParts.push(repo.head.slice(0, 7))
      if (changed > 0) titleParts.push(t('chip.changed', { n: changed }))
      if (repo.operation !== 'none') titleParts.push(opName(repo.operation))

      return h('button', {
        type: 'button',
        className: 'dgd-chip',
        'data-open': isOpen ? 'true' : 'false',
        [CHIP_ATTR]: '1',
        title: titleParts.join(' · '),
        'aria-label': `${t('chip.title')}: ${titleParts.join(' · ')}`,
        'aria-haspopup': 'dialog',
        'aria-expanded': isOpen ? 'true' : 'false',
        onClick: (event) => {
          if (isOpen) closePanel()
          else openPanel(sessionId, event.currentTarget)
        },
      },
      h('span', { className: 'dgd-chip-icon' }, h(BranchIcon, null)),
      h('span', { className: 'dgd-chip-label' }, name),
      meta === '' ? null : h('span', { className: 'dgd-chip-meta' }, meta),
      changed > 0 ? h('span', { className: 'dgd-chip-dot', title: t('chip.changed', { n: changed }) }) : null,
      changed > 0 ? h('span', { className: 'dgd-chip-meta' }, String(changed)) : null)
    }

    // ── Panel (shell.overlay) ─────────────────────────────────────────────

    function BranchRow(props) {
      const branch = props.branch
      const current = branch.current === true
      const busy = props.pending === true
      const sub = []
      const meta = [branch.author, branch.sha].filter((value) => typeof value === 'string' && value !== '').join(' · ')
      if (meta !== '') sub.push(meta)
      if (current) {
        if (branch.upstream === null || branch.upstream === undefined) sub.push(t('panel.noUpstream'))
        else sub.push(t('panel.upstream', { name: branch.upstream }))
      } else if (branch.subject !== '') {
        sub.push(branch.subject)
      }
      return h('div', {
        className: 'dgd-row',
        'data-current': current ? 'true' : 'false',
        'data-disabled': props.disabled ? 'true' : 'false',
        'data-pending': busy ? 'true' : 'false',
        role: 'button',
        tabIndex: props.disabled ? -1 : 0,
        title: branch.name,
        'aria-busy': busy ? 'true' : 'false',
        onClick: props.disabled ? undefined : props.onPick,
        onKeyDown: (event) => {
          if (props.disabled) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            props.onPick()
          }
        },
      },
      h('span', { className: 'dgd-row-icon' }, current ? h(CheckIcon, null) : h(BranchIcon, { size: 12 })),
      h('span', { className: 'dgd-row-main' },
        h('span', { className: 'dgd-row-name' }, branch.name),
        sub.length === 0 ? null : h('span', { className: 'dgd-row-sub' }, sub.join(' · '))),
      busy
        ? h('span', { className: 'dgd-row-trail', style: { color: 'var(--dsw-alias-brand-primary)' } }, t('panel.switching'))
        : h('span', { className: 'dgd-row-trail' },
          current ? null : h('span', { className: 'dgd-row-action' }, t('panel.switch')),
          h('span', null, timeAgo(branch.committedAt))))
    }

    function RemoteRow(props) {
      const branch = props.branch
      const disabled = props.disabled === true
      const label = branch.subject === '' ? (branch.sha ?? '') : branch.subject
      return h('div', {
        className: 'dgd-row',
        'data-disabled': disabled ? 'true' : 'false',
        role: 'button',
        tabIndex: disabled ? -1 : 0,
        title: `${branch.name}${branch.hasLocal === true ? ` · ${t('panel.switch')}` : ` · ${t('panel.tracking')}`}`,
        onClick: disabled ? undefined : props.onPick,
        onKeyDown: (event) => {
          if (disabled) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            props.onPick()
          }
        },
      },
      h('span', { className: 'dgd-row-icon' }, h(BranchIcon, { size: 12 })),
      h('span', { className: 'dgd-row-main' },
        h('span', { className: 'dgd-row-name' }, branch.shortName ?? branch.name),
        h('span', { className: 'dgd-row-sub' }, `${branch.remote ?? ''}${label === '' ? '' : ` · ${label}`}`)),
      h('span', { className: 'dgd-row-trail' },
        props.onCreateFrom === undefined
          ? null
          : h('button', {
            type: 'button',
            className: 'dgd-icon-btn',
            title: t('panel.createFrom'),
            'aria-label': t('panel.createFrom'),
            onClick: (event) => {
              event.stopPropagation()
              props.onCreateFrom()
            },
          }, h(PlusIcon, null)),
        h('span', null, timeAgo(branch.committedAt))))
    }

    function TagRow(props) {
      const tag = props.tag
      return h('div', {
        className: 'dgd-row',
        role: 'button',
        tabIndex: 0,
        title: `${tag.name} · ${tag.sha}`,
        onClick: props.onPick,
        onKeyDown: (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            props.onPick()
          }
        },
      },
      h('span', { className: 'dgd-row-icon' }, h(BranchIcon, { size: 12 })),
      h('span', { className: 'dgd-row-main' },
        h('span', { className: 'dgd-row-name' }, tag.name),
        h('span', { className: 'dgd-row-sub' }, [tag.sha, tag.subject].filter((value) => value !== '' && value !== undefined).join(' · '))),
      h('span', { className: 'dgd-row-trail' },
        h('button', {
          type: 'button',
          className: 'dgd-icon-btn',
          title: t('panel.createFrom'),
          'aria-label': t('panel.createFrom'),
          onClick: (event) => {
            event.stopPropagation()
            props.onCreateFrom()
          },
        }, h(PlusIcon, null)),
        h('span', null, timeAgo(tag.committedAt))))
    }

    function CreateForm(props) {
      const [name, setName] = React.useState('')
      const [from, setFrom] = React.useState(props.initialFrom === null || props.initialFrom === undefined ? '' : props.initialFrom)
      const pending = props.pending === 'create'
      const submit = () => {
        if (pending) return
        props.onCreate(name, from)
      }
      return h('div', null,
        h('div', { className: 'dgd-field-label' }, t('panel.name')),
        h('input', {
          className: 'dgd-input',
          value: name,
          placeholder: t('panel.namePlaceholder'),
          spellCheck: false,
          autoComplete: 'off',
          autoFocus: true,
          onChange: (event) => setName(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          },
        }),
        h('div', { className: 'dgd-field-label', style: { marginTop: '8px' } }, t('panel.from')),
        h('input', {
          className: 'dgd-input',
          value: from,
          placeholder: props.currentBranch === null ? t('panel.fromPlaceholder') : props.currentBranch,
          spellCheck: false,
          autoComplete: 'off',
          onChange: (event) => setFrom(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          },
        }),
        props.running === true ? h('div', { className: 'dgd-row-sub', style: { marginTop: '8px', color: 'var(--dsw-alias-state-warn-primary)' } }, t('panel.runningWarn')) : null,
        h('div', { className: 'dgd-foot-row', style: { marginTop: '8px', justifyContent: 'flex-end' } },
          h('button', { type: 'button', className: 'dgd-btn dgd-btn-ghost', onClick: props.onCancel, disabled: pending }, t('panel.cancel')),
          h('button', {
            type: 'button',
            className: props.confirmCreate === true ? 'dgd-btn dgd-btn-primary' : 'dgd-btn',
            onClick: submit,
            disabled: pending || name.trim() === '',
          }, pending ? t('panel.creating') : (props.confirmCreate === true ? t('panel.createConfirm') : t('panel.create')))))
    }

    function Panel() {
      useLang()
      const snapshot = useStore()
      const panelRef = React.useRef(null)
      const filterRef = React.useRef(null)
      React.useEffect(() => {
        ensureStyle()
      }, [])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        const panel = () => panelRef.current
        const onPointerDown = (event) => {
          const node = panel()
          if (node !== null && node.contains(event.target)) return
          const target = event.target
          if (target !== null && typeof target.closest === 'function' && target.closest(`[${CHIP_ATTR}]`) !== null) return
          closePanel(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            closePanel()
            return
          }
          if (event.key !== 'Tab') return
          const node = panel()
          if (node === null) return
          const focusable = node.querySelectorAll('button:not(:disabled),input:not(:disabled),[role="button"][tabindex="0"]')
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        const onResize = () => closePanel(false)
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onResize)
        // Move focus into the panel so keyboard users do not have to tab
        // through the whole frame to reach it.
        window.setTimeout(() => {
          const node = filterRef.current
          if (node !== null && typeof node.focus === 'function') node.focus()
        }, 0)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onResize)
        }
      }, [snapshot.open])

      if (snapshot.open !== true || snapshot.anchor === null) return null
      const repo = snapshot.repo
      const sessionId = snapshot.sessionId
      const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
      const width = Math.max(260, Math.min(PANEL_WIDTH, viewportWidth - 16))
      const left = Math.max(8, Math.min(snapshot.anchor.left, viewportWidth - width - 8))
      const below = snapshot.anchor.placement === 'below'
      const panelTop = Math.max(8, snapshot.anchor.bottom + 8)
      const bottom = Math.max(8, viewportHeight - snapshot.anchor.top + 8)
      const maxHeight = below
        ? Math.min(460, Math.max(220, viewportHeight - snapshot.anchor.bottom - 24))
        : Math.min(460, Math.max(220, snapshot.anchor.top - 24))

      const branches = snapshot.branches
      const filter = snapshot.filter.trim().toLowerCase()
      const matches = (branch) => filter === '' || branch.name.toLowerCase().includes(filter)
      const local = branches === null ? [] : (branches.local ?? []).filter(matches)
      const remote = branches === null ? [] : (branches.remote ?? []).filter(matches).slice(0, 30)
      const tags = branches === null ? [] : (branches.tags ?? []).filter(matches).slice(0, 30)
      const current = repo === null ? null : (repo.detached === true ? null : repo.branch)
      const pending = snapshot.pending
      const remoteConfirm = typeof snapshot.confirmBranch === 'string' && snapshot.confirmBranch.startsWith('remote:')
        ? snapshot.confirmBranch.slice('remote:'.length)
        : null

      const onPick = (branch) => {
        if (sessionId === null || pending !== null) return
        void doSwitch(sessionId, branch.name)
      }

      return h('div', {
        ref: panelRef,
        className: 'dgd-panel',
        style: below
          ? { left: `${left}px`, top: `${panelTop}px`, width: `${width}px`, maxHeight: `${maxHeight}px` }
          : { left: `${left}px`, bottom: `${bottom}px`, width: `${width}px`, maxHeight: `${maxHeight}px` },
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('panel.title'),
      },
      h('div', { className: 'dgd-head' },
        h('span', { className: 'dgd-head-icon' }, h(BranchIcon, { size: 15 })),
        h('div', { className: 'dgd-head-text' },
          h('span', { className: 'dgd-head-title' }, repo === null ? t('panel.title') : (repo.detached === true ? t('chip.detached') : repo.branch ?? 'HEAD')),
          h('span', { className: 'dgd-head-sub' },
            repo === null
              ? ''
              : [repo.repoName, repo.changes.changed > 0 ? t('panel.dirty', { n: repo.changes.changed }) : ''].filter(Boolean).join(' · '))),
        h(React.Fragment, null,
          h('button', {
            type: 'button',
            className: 'dgd-icon-btn',
            title: t('tab.open'),
            'aria-label': t('tab.open'),
            onClick: () => openChangesTab(),
          }, h(ListIcon, null)),
          h('button', {
            type: 'button',
            className: 'dgd-icon-btn',
            title: t('panel.refresh'),
            'aria-label': t('panel.refresh'),
            disabled: pending !== null,
            onClick: () => {
              if (sessionId !== null) {
                void refreshRepo(sessionId, { silent: true })
                void loadBranches(sessionId)
              }
            },
          }, h(RefreshIcon, null)))),

      h('div', { className: 'dgd-search' },
        h('input', {
          ref: filterRef,
          className: 'dgd-input',
          value: snapshot.filter,
          placeholder: t('panel.search'),
          spellCheck: false,
          'aria-label': t('panel.search'),
          onChange: (event) => setState({ filter: event.target.value }),
          onKeyDown: (event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            if (local.length > 0) onPick(local[0])
          },
        })),

      snapshot.actionError === null ? null : h('div', { className: 'dgd-error', role: 'alert' },
        h('div', null, t('panel.error'), '：', errorText(snapshot.actionError)),
        snapshot.actionError.message === '' ? null : h('div', { className: 'dgd-row-sub dgd-mono', style: { marginTop: '4px' } }, snapshot.actionError.message)),

      repo !== null && repo.running === true && snapshot.confirmBranch === null && snapshot.createOpen !== true ? h('div', { className: 'dgd-warn' }, t('panel.runningWarn')) : null,

      repo !== null && repo.operation !== 'none' && repo.operation !== 'merge' ? h('div', { className: 'dgd-warn' }, t('panel.operation', { op: opName(repo.operation) })) : null,

      repo !== null && repo.detached === true ? h('div', { className: 'dgd-warn' }, t('panel.detachedHint')) : null,

      remoteConfirm === null ? null : h('div', { className: 'dgd-warn' },
        h('div', null, t('panel.runningWarn')),
        h('div', { className: 'dgd-warn-actions' },
          h('button', { type: 'button', className: 'dgd-btn dgd-btn-ghost', onClick: () => setState({ confirmBranch: null }) }, t('panel.cancel')),
          h('button', {
            type: 'button',
            className: 'dgd-btn dgd-btn-primary',
            disabled: pending !== null,
            onClick: () => void doCheckout(sessionId, { kind: 'remote', name: remoteConfirm }),
          }, t('panel.runningConfirm')))),

      snapshot.tagConfirm === null ? null : h('div', { className: 'dgd-warn' },
        h('div', null, t('tag.confirm', { name: snapshot.tagConfirm })),
        h('div', { className: 'dgd-warn-actions' },
          h('button', { type: 'button', className: 'dgd-btn dgd-btn-ghost', onClick: () => setState({ tagConfirm: null }) }, t('panel.cancel')),
          h('button', {
            type: 'button',
            className: 'dgd-btn',
            onClick: () => setState({ createOpen: true, createFrom: snapshot.tagConfirm, tagConfirm: null }),
          }, t('panel.createFrom')),
          h('button', {
            type: 'button',
            className: 'dgd-btn dgd-btn-primary',
            disabled: pending !== null,
            onClick: () => void doCheckout(sessionId, { kind: 'tag', name: snapshot.tagConfirm }),
          }, t('tag.confirmYes')))),

      h('div', { className: 'dgd-body' },
        [
            snapshot.branchesStatus === 'loading' && branches === null
              ? h('div', { className: 'dgd-empty' }, t('panel.loading'))
              : null,
            snapshot.branchesStatus === 'error'
              ? h('div', { className: 'dgd-empty' }, errorText(snapshot.branchesError))
              : null,
            local.length === 0 && remote.length === 0 && snapshot.branchesStatus === 'ready'
              ? h('div', { className: 'dgd-empty' }, t('panel.empty'))
              : null,
            ...local.map((branch) => {
              const isConfirm = snapshot.confirmBranch === branch.name
              if (isConfirm) {
                return h('div', { key: `confirm-${branch.name}`, className: 'dgd-warn' },
                  h('div', null, t('panel.runningWarn')),
                  h('div', { className: 'dgd-warn-actions' },
                    h('button', { type: 'button', className: 'dgd-btn dgd-btn-ghost', onClick: () => setState({ confirmBranch: null }) }, t('panel.cancel')),
                    h('button', { type: 'button', className: 'dgd-btn dgd-btn-primary', onClick: () => void doSwitch(sessionId, branch.name), disabled: pending !== null }, t('panel.runningConfirm'))))
              }
              return h(BranchRow, {
                key: `local-${branch.name}`,
                branch,
                disabled: pending !== null,
                pending: snapshot.pendingBranch === branch.name,
                onPick: () => onPick(branch),
              })
            }),
            remote.length === 0 ? null : h('div', { className: 'dgd-section' }, `${t('panel.remoteHint')} (${remote.length})`),
            ...(remote.length === 0 ? [] : remote.map((branch) => h(RemoteRow, {
              key: `remote-${branch.name}`,
              branch,
              disabled: pending !== null,
              onPick: () => {
                void doCheckout(sessionId, { kind: 'remote', name: branch.name })
              },
              onCreateFrom: () => setState({ createOpen: true, createFrom: branch.name, actionError: null }),
            }))),
            tags.length === 0 ? null : h('div', { className: 'dgd-section' }, `${t('panel.tags')} (${tags.length})`),
            ...(tags.length === 0 ? [] : tags.map((tag) => h(TagRow, {
              key: `tag-${tag.name}`,
              tag,
              onPick: () => setState({ tagConfirm: tag.name, actionError: null }),
              onCreateFrom: () => setState({ createOpen: true, createFrom: tag.name, tagConfirm: null, actionError: null }),
            }))),
          ].filter((node) => node !== null && node !== undefined)),

      h('div', { className: 'dgd-foot' },
        snapshot.createOpen === true
          ? h(CreateForm, {
            pending,
            initialFrom: snapshot.createFrom,
            running: repo !== null && repo.running === true,
            confirmCreate: snapshot.confirmCreate === true,
            currentBranch: current,
            onCreate: (name, from) => {
              if (sessionId !== null) void doCreate(sessionId, name, from)
            },
            onCancel: () => setState({ createOpen: false, confirmCreate: false, actionError: null }),
          })
          : h('button', {
            type: 'button',
            className: 'dgd-btn dgd-btn-ghost',
            style: { display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-start' },
            onClick: () => setState({ createOpen: true, confirmCreate: false, actionError: null }),
            disabled: repo === null || repo.operation !== 'none' || pending !== null,
          }, h(PlusIcon, null), t('panel.newBranch'))))
    }

    // ── Merge picker overlay (floating dropdown) ──────────────────────────

    function MergePicker() {
      useLang()
      const snapshot = useMergeStore()
      const panelRef = React.useRef(null)
      React.useEffect(() => {
        ensureStyle()
      }, [])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        // A repository change (e.g. a branch switch elsewhere) invalidates the picker.
        return onRepoChanged(() => closeMergePicker())
      }, [snapshot.open])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        const onPointerDown = (event) => {
          const node = panelRef.current
          if (node !== null && node.contains(event.target)) return
          const target = event.target
          if (target !== null && typeof target.closest === 'function'
            && (target.closest(`[${CHIP_ATTR}]`) !== null || target.closest('[data-dsh-git-dock-merge]') !== null)) return
          closeMergePicker()
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          closeMergePicker()
        }
        const onResize = () => closeMergePicker()
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onResize)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onResize)
        }
      }, [snapshot.open])

      if (snapshot.open !== true || snapshot.anchor === null) return null
      const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
      const width = Math.max(260, Math.min(360, viewportWidth - 16))
      const left = Math.max(8, Math.min(snapshot.anchor.left, viewportWidth - width - 8))
      const below = snapshot.anchor.placement === 'below'
      const panelTop = Math.max(8, snapshot.anchor.bottom + 8)
      const bottom = Math.max(8, viewportHeight - snapshot.anchor.top + 8)
      const maxHeight = below
        ? Math.min(440, Math.max(200, viewportHeight - snapshot.anchor.bottom - 24))
        : Math.min(440, Math.max(200, snapshot.anchor.top - 24))
      const repo = snapshot.repo
      const currentBranch = repo === null || repo === undefined
        ? 'HEAD'
        : repo.detached === true ? `${t('chip.detached')} ${(repo.head ?? '').slice(0, 7)}` : repo.branch ?? 'HEAD'

      const listBody = snapshot.status === 'loading'
        ? h('div', { className: 'dgd-empty' }, t('panel.loading'))
        : snapshot.status === 'error'
          ? h('div', { className: 'dgd-empty' }, errorText(snapshot.error))
          : (snapshot.branches === null || snapshot.branches.length === 0)
            ? h('div', { className: 'dgd-empty' }, t('panel.empty'))
            : snapshot.branches.map((branch) => h('div', {
              key: branch.name,
              className: 'dgd-row',
              role: 'button',
              tabIndex: 0,
              title: `${branch.name} · ${new Date(branch.committedAt ?? Date.now()).toLocaleString()}`,
              onClick: () => chooseMergeTarget(branch),
              onKeyDown: (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  chooseMergeTarget(branch)
                }
              },
            },
            h('span', { className: 'dgd-row-icon' }, h(BranchIcon, { size: 12 })),
            h('span', { className: 'dgd-row-main' },
              h('span', { className: 'dgd-row-name' }, branch.name),
              h('span', { className: 'dgd-row-sub' }, [branch.author, branch.sha, timeAgo(branch.committedAt)].filter((value) => value !== undefined && value !== '').join(' · ')))))

      const preview = snapshot.preview
      const confirmBody = h('div', null,
        h('div', { className: 'dgd-mode' },
          ['no-ff', 'ff-only', 'squash'].map((mode) => h('button', {
            key: mode,
            type: 'button',
            className: 'dgd-btn',
            'data-active': snapshot.mode === mode ? 'true' : 'false',
            onClick: () => setMergeMode(mode),
          }, t(`merge.mode.${mode}`)))),
        h('div', { className: 'dgd-row-sub' }, t(`merge.modeHint.${snapshot.mode}`)),
        snapshot.previewStatus === 'loading'
          ? h('div', { className: 'dgd-row-sub', style: { marginTop: '6px' } }, t('panel.loading'))
          : snapshot.previewStatus === 'error'
            ? h('div', { className: 'dgd-error', style: { margin: '8px 0' } }, errorText(snapshot.previewError))
            : preview === null
              ? null
              : h('div', null,
                h('div', { className: 'dgd-row-sub', style: { marginTop: '6px' } }, t(`merge.kind.${preview.kind}`)),
                preview.kind === 'up-to-date'
                  ? null
                  : h('div', { className: 'dgd-row-sub' }, t('merge.summary', {
                    files: preview.fileCount,
                    add: preview.additions,
                    del: preview.deletions,
                  })),
                preview.conflicts.length > 0
                  ? h('div', { className: 'dgd-row-sub', style: { color: 'var(--dsw-alias-state-warn-primary)' } }, t('merge.conflictsPreview', { n: preview.conflicts.length }))
                  : null,
                repo !== null && repo !== undefined && repo.changes !== undefined && repo.changes.changed > 0
                  ? h('div', { className: 'dgd-row-sub' }, t('merge.dirtyWarn'))
                  : null,
                repo !== null && repo !== undefined && repo.running === true
                  ? h('div', { className: 'dgd-row-sub', style: { color: 'var(--dsw-alias-state-warn-primary)' } }, t('merge.runningWarn'))
                  : null),
        snapshot.actionError === null ? null : h('div', { className: 'dgd-error', style: { margin: '8px 0' } }, errorText(snapshot.actionError)),
        h('div', { className: 'dgd-warn-actions' },
          h('button', {
            type: 'button',
            className: 'dgd-btn dgd-btn-ghost',
            disabled: snapshot.pending,
            onClick: closeMergePicker,
          }, t('panel.cancel')),
          h('button', {
            type: 'button',
            className: 'dgd-btn dgd-btn-primary',
            disabled: snapshot.pending || snapshot.previewStatus !== 'ready' || preview === null || preview.kind === 'up-to-date',
            onClick: () => void applyMergeFromPicker(),
          }, snapshot.pending ? t('merge.applying') : t('merge.apply'))))

      return h('div', {
        ref: panelRef,
        className: 'dgd-panel',
        style: below
          ? { left: `${left}px`, top: `${panelTop}px`, width: `${width}px`, maxHeight: `${maxHeight}px` }
          : { left: `${left}px`, bottom: `${bottom}px`, width: `${width}px`, maxHeight: `${maxHeight}px` },
        role: 'dialog',
        'aria-label': t('merge.title', { source: snapshot.target === null ? '' : snapshot.target.source }),
      },
      h('div', { className: 'dgd-head' },
        h('span', { className: 'dgd-head-icon' }, h(MergeIcon, null)),
        h('div', { className: 'dgd-head-text' },
          h('span', { className: 'dgd-head-title' }, snapshot.target === null ? t('merge.pick') : t('merge.title', { source: snapshot.target.source })),
          h('span', { className: 'dgd-head-sub' }, `${t('tab.branch')}: ${currentBranch}`))),
      h('div', { className: 'dgd-body' }, snapshot.target === null ? listBody : confirmBody))
    }

    // ── Comparison-base picker overlay ─────────────────────────────────────

    function BasePicker() {
      useLang()
      const snapshot = useBaseStore()
      const panelRef = React.useRef(null)
      React.useEffect(() => {
        ensureStyle()
      }, [])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        // A repository change makes the candidate list stale.
        return onRepoChanged(() => closeBasePicker())
      }, [snapshot.open])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        const onPointerDown = (event) => {
          const node = panelRef.current
          if (node !== null && node.contains(event.target)) return
          const target = event.target
          if (target !== null && typeof target.closest === 'function'
            && (target.closest(`[${CHIP_ATTR}]`) !== null
              || target.closest('[data-dsh-git-dock-merge]') !== null
              || target.closest('[data-dsh-git-dock-base]') !== null)) return
          closeBasePicker()
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          closeBasePicker()
        }
        const onResize = () => closeBasePicker()
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onResize)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onResize)
        }
      }, [snapshot.open])

      if (snapshot.open !== true || snapshot.anchor === null) return null
      const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
      const width = Math.max(260, Math.min(360, viewportWidth - 16))
      const left = Math.max(8, Math.min(snapshot.anchor.left, viewportWidth - width - 8))
      const below = snapshot.anchor.placement === 'below'
      const panelTop = Math.max(8, snapshot.anchor.bottom + 8)
      const bottom = Math.max(8, viewportHeight - snapshot.anchor.top + 8)
      const maxHeight = below
        ? Math.min(440, Math.max(200, viewportHeight - snapshot.anchor.bottom - 24))
        : Math.min(440, Math.max(200, snapshot.anchor.top - 24))

      const body = snapshot.status === 'loading'
        ? h('div', { className: 'dgd-empty' }, t('panel.loading'))
        : snapshot.status === 'error'
          ? h('div', { className: 'dgd-empty' }, errorText(snapshot.error))
          : (snapshot.candidates === null || snapshot.candidates.length === 0)
            ? h('div', { className: 'dgd-empty' }, t('panel.empty'))
            : snapshot.candidates.map((candidate) => h('div', {
              key: candidate.name,
              className: 'dgd-row',
              'data-current': candidate.name === snapshot.current ? 'true' : 'false',
              role: 'button',
              tabIndex: 0,
              title: candidate.name,
              onClick: () => chooseBase(candidate.name),
              onKeyDown: (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  chooseBase(candidate.name)
                }
              },
            },
            h('span', { className: 'dgd-row-icon' }, candidate.name === snapshot.current ? h(CheckIcon, null) : h(BranchIcon, { size: 12 })),
            h('span', { className: 'dgd-row-main' },
              h('span', { className: 'dgd-row-name' }, candidate.name),
              h('span', { className: 'dgd-row-sub' }, [candidate.author, candidate.sha, timeAgo(candidate.committedAt)].filter((value) => value !== undefined && value !== '').join(' · '))),
            candidate.name === snapshot.current ? h('span', { className: 'dgd-row-trail' }, '✓') : null))

      return h('div', {
        ref: panelRef,
        className: 'dgd-panel',
        style: below
          ? { left: `${left}px`, top: `${panelTop}px`, width: `${width}px`, maxHeight: `${maxHeight}px` }
          : { left: `${left}px`, bottom: `${bottom}px`, width: `${width}px`, maxHeight: `${maxHeight}px` },
        role: 'dialog',
        'aria-label': t('tab.base'),
      },
      h('div', { className: 'dgd-head' },
        h('span', { className: 'dgd-head-icon' }, h(BranchIcon, { size: 15 })),
        h('div', { className: 'dgd-head-text' },
          h('span', { className: 'dgd-head-title' }, t('tab.base')),
          h('span', { className: 'dgd-head-sub' }, t('tab.baseHint')))),
      h('div', { className: 'dgd-body' }, body))
    }

    /** localStorage key of the remembered commit-message model choice. */
    const COMMIT_MODEL_KEY = 'dsh-git-dock:commit-model'

    /** Read the last picked commit-message model (persisted across openings). */
    function readStoredModelChoice() {
      try {
        if (typeof localStorage === 'undefined') return null
        const raw = localStorage.getItem(COMMIT_MODEL_KEY)
        if (raw === null) return null
        const value = JSON.parse(raw)
        if (value === null || typeof value !== 'object') return null
        const provider = typeof value.provider === 'string' && value.provider !== '' ? value.provider : null
        const model = typeof value.model === 'string' && value.model !== '' ? value.model : null
        if (provider === null || model === null) return null
        const reasoningEffort = typeof value.reasoningEffort === 'string' && value.reasoningEffort !== ''
          ? value.reasoningEffort
          : null
        return { provider, model, reasoningEffort }
      } catch {
        return null
      }
    }

    /** Persist (or clear, when following the conversation again) that choice. */
    function writeStoredModelChoice(choice) {
      try {
        if (typeof localStorage === 'undefined') return
        if (choice === null) localStorage.removeItem(COMMIT_MODEL_KEY)
        else localStorage.setItem(COMMIT_MODEL_KEY, JSON.stringify(choice))
      } catch {
        // Storage can be unavailable; the choice still applies to this tab.
      }
    }

    // ── Changes tab (sidebar.right.pane.tab) ──────────────────────────────

    /** Open this plugin's review tab in the session's right sidebar. */
    function openChangesTab() {
      try {
        const sidebarRight = clientCtx === null ? undefined : clientCtx.get('sidebarRight')
        if (sidebarRight !== undefined && sidebarRight !== null && typeof sidebarRight.openTab === 'function') {
          sidebarRight.openTab(CHANGES_KIND)
        }
      } catch (error) {
        console.warn('[dsh-git-dock] could not open the changes tab', error)
      }
    }

    /** `@@ -a,b +c,d @@` label for one hunk. */
    function hunkLabel(hunk) {
      return `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`
    }

    /** Unified comparison rows. */
    // ── Lightweight, dependency-free syntax highlighting for diff lines ────

    const CODE_KEYWORDS = {
      js: ['as', 'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'false', 'finally', 'for', 'from', 'function', 'get', 'if', 'implements', 'import', 'in', 'instanceof', 'interface', 'let', 'new', 'null', 'of', 'private', 'protected', 'public', 'readonly', 'return', 'satisfies', 'set', 'static', 'super', 'switch', 'this', 'throw', 'true', 'try', 'type', 'typeof', 'undefined', 'var', 'void', 'while', 'yield'],
      c: ['auto', 'bool', 'break', 'case', 'catch', 'char', 'class', 'const', 'continue', 'default', 'delete', 'do', 'double', 'else', 'enum', 'extends', 'false', 'final', 'finally', 'float', 'for', 'foreach', 'function', 'if', 'implements', 'import', 'int', 'interface', 'long', 'namespace', 'new', 'null', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'struct', 'super', 'switch', 'template', 'this', 'throw', 'throws', 'true', 'try', 'typedef', 'typename', 'using', 'virtual', 'void', 'volatile', 'while'],
      py: ['and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'True', 'try', 'while', 'with', 'yield'],
      sh: ['case', 'do', 'done', 'elif', 'else', 'esac', 'fi', 'for', 'function', 'if', 'in', 'local', 'return', 'then', 'until', 'while', 'export', 'echo', 'cd', 'set'],
      json: ['true', 'false', 'null'],
    }

    const CODE_EXTENSIONS = {
      js: ['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'vue', 'svelte'],
      json: ['json', 'jsonc'],
      css: ['css', 'scss', 'less', 'styl'],
      html: ['html', 'htm', 'xml', 'svg', 'wxml', 'wxss'],
      md: ['md', 'markdown'],
      sh: ['sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd'],
      py: ['py'],
      c: ['java', 'go', 'rs', 'c', 'cc', 'cpp', 'cxx', 'h', 'hpp', 'cs', 'kt', 'kts', 'swift', 'scala', 'php', 'rb', 'sql', 'dart', 'lua'],
    }

    const codePatterns = new Map()
    const codeCache = new Map()

    /** Pick a highlighting language from a file path, or null for plain text. */
    function languageOf(path) {
      if (typeof path !== 'string') return null
      const name = path.toLowerCase()
      const dot = name.lastIndexOf('.')
      if (dot < 0) return null
      const ext = name.slice(dot + 1)
      for (const [language, extensions] of Object.entries(CODE_EXTENSIONS)) {
        if (extensions.includes(ext)) return language
      }
      return null
    }

    /** Compile (once) the token regexp for one language. */
    function codePattern(language) {
      if (codePatterns.has(language)) return codePatterns.get(language)
      const parts = []
      if (language === 'html') parts.push('<!--[\\s\\S]*?-->')
      else if (language === 'md') parts.push('^#{1,6}[^\\n]*')
      else if (language === 'css') parts.push('\\/\\*[\\s\\S]*?\\*\\/')
      else if (language === 'py' || language === 'sh') parts.push('#[^\\n]*')
      else if (language !== 'json') parts.push('\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/')
      parts.push("'(?:[^'\\\\\\n]|\\\\.)*'")
      parts.push('"(?:[^"\\\\\\n]|\\\\.)*"')
      parts.push('`(?:[^`\\\\]|\\\\.)*`')
      if (language === 'css') parts.push('#[0-9a-fA-F]{3,8}\\b|@[\\w-]+')
      if (language === 'html') parts.push('</?[a-zA-Z][\\w-]*|[a-zA-Z][\\w-]*(?==)')
      if (language === 'md') parts.push('!?\\[[^\\]]*\\]\\([^)]*\\)')
      parts.push('\\b\\d+(?:\\.\\d+)?\\b')
      const keywords = CODE_KEYWORDS[language]
      if (keywords !== undefined && keywords.length > 0) {
        parts.push(`\\b(?:${keywords.join('|')})\\b`)
      }
      const pattern = new RegExp(parts.join('|'), 'gm')
      codePatterns.set(language, pattern)
      return pattern
    }

    /** Classify one matched token into a highlight class. */
    function tokenClass(token, language) {
      if (token.startsWith('<!--') || token.startsWith('/*') || token.startsWith('//')) return 'comment'
      if (token.startsWith('#') && language !== 'css' && language !== 'html' && language !== 'md') return 'comment'
      if (language === 'css' && (token.startsWith('#') || token.startsWith('@'))) return 'tag'
      if (language === 'html') {
        if (token.startsWith('<')) return 'tag'
        if (!/^['"`]/.test(token) && !/^-?\d/.test(token)) return 'attr'
      }
      if (language === 'md' && token.startsWith('#')) return 'heading'
      if (language === 'md' && (token.startsWith('[') || token.startsWith('!['))) return 'link'
      if (/^['"`]/.test(token)) return 'string'
      if (/^-?\d/.test(token)) return 'number'
      const keywords = CODE_KEYWORDS[language]
      if (keywords !== undefined && keywords.includes(token)) return 'keyword'
      return null
    }

    /** Split one diff line's text into highlighted spans (memoized). */
    function highlightCode(text, language) {
      if (language === null || language === undefined || text === '') return text
      const key = `${language}\u0000${text}`
      const cached = codeCache.get(key)
      if (cached !== undefined) return cached
      const pattern = codePattern(language)
      const nodes = []
      let last = 0
      pattern.lastIndex = 0
      let match = pattern.exec(text)
      while (match !== null) {
        if (match.index > last) nodes.push(text.slice(last, match.index))
        const token = match[0]
        const cls = tokenClass(token, language)
        nodes.push(cls === null ? token : h('span', { key: nodes.length, className: `gdt-tok-${cls}` }, token))
        last = match.index + token.length
        if (token.length === 0) pattern.lastIndex += 1
        match = pattern.exec(text)
      }
      if (last < text.length) nodes.push(text.slice(last))
      const result = nodes.length === 0 ? text : nodes
      if (codeCache.size > 4000) codeCache.clear()
      codeCache.set(key, result)
      return result
    }

    /** Cap the rendered diff rows; the rest stays one click away. */
    function limitDiffHunks(hunks, limit) {
      const out = []
      let used = 0
      for (const hunk of hunks) {
        if (used >= limit) break
        const room = limit - used
        const lines = hunk.lines.length > room ? hunk.lines.slice(0, room) : hunk.lines
        out.push(Object.assign({}, hunk, { lines }))
        used += lines.length
      }
      return out
    }

    function UnifiedDiff(props) {
      const rows = []
      props.hunks.forEach((hunk, hunkIndex) => {
        const editable = props.editable === true
        const changeLineIndexes = []
        if (editable) {
          hunk.lines.forEach((line, lineIndex) => {
            if (line.kind === '-' || line.kind === '+') changeLineIndexes.push(lineIndex)
          })
        }
        const allSelected = editable && changeLineIndexes.every((lineIndex) => props.isLineSelected(hunkIndex, lineIndex))
        rows.push(h('div', { key: `hunk-${hunkIndex}`, className: 'gdt-hunk-head' },
          hunkLabel(hunk),
          editable
            ? h('button', {
              type: 'button',
              className: 'gdt-btn gdt-hunk-btn',
              'data-active': allSelected ? 'true' : 'false',
              onClick: () => props.onHunkSelect(hunkIndex, !allSelected),
            }, t('patch.hunkAll'))
            : null))
        hunk.lines.forEach((line, lineIndex) => {
          const lineEditable = editable && (line.kind === '-' || line.kind === '+')
          rows.push(h('div', {
            key: `line-${hunkIndex}-${lineIndex}`,
            className: 'gdt-line',
            'data-kind': line.kind,
            'data-wrap': props.wrap ? 'true' : 'false',
            'data-selected': lineEditable && props.isLineSelected(hunkIndex, lineIndex) ? 'true' : 'false',
            role: lineEditable ? 'button' : undefined,
            tabIndex: lineEditable ? 0 : undefined,
            title: lineEditable ? t('patch.toggleHint') : undefined,
            onClick: lineEditable ? () => props.onToggleLine(hunkIndex, lineIndex) : undefined,
            onKeyDown: lineEditable ? (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              props.onToggleLine(hunkIndex, lineIndex)
            } : undefined,
          },
          h('span', { className: 'gdt-no' }, line.oldNo === null ? '' : String(line.oldNo)),
          h('span', { className: 'gdt-no' }, line.newNo === null ? '' : String(line.newNo)),
          h('span', { className: 'gdt-sign' }, line.kind === ' ' ? '' : line.kind),
          h('span', { className: 'gdt-text' }, highlightCode(line.text, props.lang ?? null))))
        })
      })
      return h(React.Fragment, null, rows)
    }

    /** One side-of-pair cell for the side-by-side viewer. */
    function sideCell(line, side, wrap, lang) {
      if (line === null) {
        return h('div', { className: 'gdt-side-col gdt-side-line', 'data-kind': ' ' },
          h('span', { className: 'gdt-no' }, ''),
          h('span', { className: 'gdt-text' }, ''))
      }
      return h('div', {
        className: 'gdt-side-col gdt-side-line',
        'data-kind': line.kind,
        'data-wrap': wrap ? 'true' : 'false',
      },
      h('span', { className: 'gdt-no' }, String((side === 0 ? line.oldNo : line.newNo) ?? '')),
      h('span', { className: 'gdt-text' }, highlightCode(line.text, lang ?? null)))
    }

    /** Side-by-side comparison rows, deletions paired with additions. */
    function SideDiff(props) {
      const rows = []
      props.hunks.forEach((hunk, hunkIndex) => {
        rows.push(h('div', { key: `hunk-${hunkIndex}`, className: 'gdt-hunk-head' }, hunkLabel(hunk)))
        const pairs = []
        let index = 0
        while (index < hunk.lines.length) {
          const line = hunk.lines[index]
          if (line.kind === ' ') {
            pairs.push({ left: line, right: line })
            index += 1
            continue
          }
          const removed = []
          while (index < hunk.lines.length && hunk.lines[index].kind === '-') {
            removed.push(hunk.lines[index])
            index += 1
          }
          const added = []
          while (index < hunk.lines.length && hunk.lines[index].kind === '+') {
            added.push(hunk.lines[index])
            index += 1
          }
          const count = Math.max(removed.length, added.length)
          for (let pairIndex = 0; pairIndex < count; pairIndex += 1) {
            pairs.push({ left: removed[pairIndex] ?? null, right: added[pairIndex] ?? null })
          }
        }
        pairs.forEach((pair, pairIndex) => {
          rows.push(h('div', { key: `pair-${hunkIndex}-${pairIndex}`, className: 'gdt-side' },
            sideCell(pair.left, 0, props.wrap, props.lang ?? null),
            sideCell(pair.right, 1, props.wrap, props.lang ?? null)))
        })
      })
      return h(React.Fragment, null, rows)
    }

    /** Three-way comparison for one conflicted file: base/ours/theirs/result. */
    function ConflictEditor(props) {
      useLang()
      const { item, tab } = props
      const sides = [
        { key: 'base', label: t('conflict.base'), value: item.base },
        { key: 'ours', label: t('conflict.ours'), value: item.ours },
        { key: 'theirs', label: t('conflict.theirs'), value: item.theirs },
        { key: 'result', label: t('conflict.result'), value: item.result },
      ]
      const active = sides.find((side) => side.key === tab) ?? sides[sides.length - 1]
      return h('div', { className: 'gct-conflict-editor' },
        h('div', { className: 'gct-config-title' }, t('conflict.editorTitle', { path: item.path })),
        h('div', { className: 'gct-conflict-tabs' },
          sides.map((side) => h('button', {
            key: side.key,
            type: 'button',
            className: 'gdt-btn',
            'data-active': active.key === side.key ? 'true' : 'false',
            onClick: () => props.onTab(side.key),
          }, side.label))),
        h('div', { className: 'gct-conflict-body' },
          active.value === null
            ? h('div', { className: 'gdt-note' }, t('conflict.missing'))
            : active.value.binary === true
              ? h('div', { className: 'gdt-note' }, t('conflict.binary'))
              : active.key === 'result'
                ? h('textarea', {
                  className: 'gct-conflict-textarea',
                  spellCheck: false,
                  value: props.draft ?? active.value.content,
                  onChange: (event) => props.onDraft(event.target.value),
                })
                : h('pre', { className: 'gct-conflict-pre' }, active.value.content)),
        h('div', { className: 'gct-actions' },
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: props.busy !== null,
            onClick: () => props.onAccept('ours'),
          }, props.busy === 'ours' ? t('sync.busy') : t('conflict.acceptOurs')),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: props.busy !== null,
            onClick: () => props.onAccept('theirs'),
          }, props.busy === 'theirs' ? t('sync.busy') : t('conflict.acceptTheirs')),
          h('span', { className: 'gdt-spacer' }),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: props.busy !== null || props.draft === null,
            onClick: () => void props.onSave(),
          }, props.busy === 'save' ? t('conflict.saving') : t('conflict.save'))))
    }

    // ── Changes tab (sidebar.right.pane.tab) ──────────────────────────────

    /** The right-sidebar review surface: change list + one file's comparison. */
    function ChangesView(props) {
      useLang()
      const sessionId = typeof props.sessionId === 'string' ? props.sessionId : undefined
      const [scope, setScope] = React.useState('worktree')
      const [baseSel, setBaseSel] = React.useState(null)
      const [data, setData] = React.useState(null)
      const [status, setStatus] = React.useState('loading')
      const [error, setError] = React.useState(null)
      const [selected, setSelected] = React.useState(null)
      const [diff, setDiff] = React.useState(null)
      const [diffStatus, setDiffStatus] = React.useState('idle')
      const [diffError, setDiffError] = React.useState(null)
      const [view, setView] = React.useState('unified')
      const [wrap, setWrap] = React.useState(false)
      const [message, setMessage] = React.useState('')
      const [messageHistory, setMessageHistory] = React.useState([])
      const [historyMenu, setHistoryMenu] = React.useState(null)
      const messageRef = React.useRef(null)
      const [amend, setAmend] = React.useState(false)
      const [commitBusy, setCommitBusy] = React.useState(false)
      const [aiBusy, setAiBusy] = React.useState(false)
      const [draftSummary, setDraftSummary] = React.useState(null)
      const [modelOptions, setModelOptions] = React.useState(null)
      const [modelChoice, setModelChoice] = React.useState(readStoredModelChoice)
      const [activeModelEfforts, setActiveModelEfforts] = React.useState(null)

      // Load the provider/model catalogue once per session, then keep the
      // remembered route in sync with what the session actually advertises.
      React.useEffect(() => {
        if (sessionId === undefined) return undefined
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('modelOptions', { sessionId })
            if (cancelled) return
            setModelOptions(value)
            setModelChoice((previous) => {
              if (previous === null) return previous
              const exists = (value.providers ?? []).some((provider) => provider.provider === previous.provider
                && (provider.models ?? []).some((model) => model.model === previous.model))
              if (exists) return previous
              writeStoredModelChoice(null)
              return null
            })
          } catch (thrown) {
            if (!cancelled) {
              setModelOptions({ providers: [], current: null, lastError: { code: thrown.code, message: thrown.message } })
            }
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId])

      // Resolve the reasoning efforts of the route the commit bar displays.
      const labelRouteKey = modelChoice !== null
        ? `${modelChoice.provider}/${modelChoice.model}`
        : modelOptions !== null && modelOptions.current !== null && modelOptions.current !== undefined
          ? `${modelOptions.current.provider}/${modelOptions.current.model}`
          : null
      React.useEffect(() => {
        if (sessionId === undefined || labelRouteKey === null) return undefined
        const split = labelRouteKey.indexOf('/')
        const provider = labelRouteKey.slice(0, split)
        const model = labelRouteKey.slice(split + 1)
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('modelInfo', { sessionId, provider, model })
            if (!cancelled) {
              setActiveModelEfforts({ key: labelRouteKey, efforts: value.efforts ?? [], defaultEffort: value.defaultEffort ?? null })
            }
          } catch {
            if (!cancelled) setActiveModelEfforts(null)
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId, labelRouteKey])

      /** Re-read the model catalogue (used by the menu's retry action). */      const reloadModelOptions = async () => {
        try {
          const value = await callApi('modelOptions', { sessionId })
          setModelOptions(value)
        } catch (thrown) {
          setModelOptions({ providers: [], current: null, lastError: { code: thrown.code, message: thrown.message } })
        }
      }
      const [commitHint, setCommitHint] = React.useState(null)
      const [commitLimit, setCommitLimit] = React.useState(500)
      const [showConfig, setShowConfig] = React.useState(false)
      const [configForm, setConfigForm] = React.useState(null)
      const [configBusy, setConfigBusy] = React.useState(false)
      const [configError, setConfigError] = React.useState(null)
      const [remoteBusy, setRemoteBusy] = React.useState(null)
      const [actionError, setActionError] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const [discardTarget, setDiscardTarget] = React.useState(null)
      const [mergeBusy, setMergeBusy] = React.useState(null)
      const [mergeError, setMergeError] = React.useState(null)
      const [syncPhase, setSyncPhase] = React.useState(null)
      const [syncReport, setSyncReport] = React.useState(null)
      const [syncDismissed, setSyncDismissed] = React.useState(false)
      const [syncPendingPush, setSyncPendingPush] = React.useState(false)
      const [syncLog, setSyncLog] = React.useState(null)
      const [syncLogOpen, setSyncLogOpen] = React.useState(false)
      const autoPushRef = React.useRef(false)
      const rootRef = React.useRef(null)
      const [narrow, setNarrow] = React.useState(false)
      const [repositoryEntries, setRepositoryEntries] = React.useState(null)
      const [repoMenu, setRepoMenu] = React.useState(null)
      const [modelMenu, setModelMenu] = React.useState(null)
      const [modelSubmenu, setModelSubmenu] = React.useState(null)
      const [modelMenuEfforts, setModelMenuEfforts] = React.useState([])
      const modelMenuRef = React.useRef(null)
      const modelSubmenuRef = React.useRef(null)
      const [repoInput, setRepoInput] = React.useState('')
      const [repoBusy, setRepoBusy] = React.useState(false)
      const [repoError, setRepoError] = React.useState(null)
      // Recursive repository discovery for the repository menu (cached on the Host).
      const [repoScan, setRepoScan] = React.useState(null)
      const [repoScanBusy, setRepoScanBusy] = React.useState(false)
      const [repoScanError, setRepoScanError] = React.useState(null)
      const repoScanTicket = React.useRef(0)
      const repoScanStamp = React.useRef(-1)
      const [fileView, setFileView] = React.useState('list')
      const [expandedDirs, setExpandedDirs] = React.useState({})
      const [fileScrollTop, setFileScrollTop] = React.useState(0)
      const [diffExpanded, setDiffExpanded] = React.useState(false)
      const [patchSel, setPatchSel] = React.useState({})
      const [patchBusy, setPatchBusy] = React.useState(false)
      const [reloadTick, setReloadTick] = React.useState(0)

      // Load recent commit subjects so the message box can browse them.
      React.useEffect(() => {
        if (sessionId === undefined) return undefined
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('history', { sessionId, limit: 60 })
            if (cancelled) return
            const seen = new Set()
            const subjects = []
            for (const commit of value.commits ?? []) {
              const subject = typeof commit.subject === 'string' ? commit.subject.trim() : ''
              if (subject === '' || /^Merge\b/i.test(subject) || seen.has(subject)) continue
              seen.add(subject)
              subjects.push(subject)
              if (subjects.length >= 30) break
            }
            setMessageHistory(subjects)
          } catch {
            if (!cancelled) setMessageHistory([])
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId, reloadTick])

      const diffMetaRef = React.useRef({ indexTree: '', worktreeHash: null })
      const popupRef = React.useRef(null)
      React.useEffect(() => {
        if (sessionId === undefined) return undefined
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('repositoryList', { sessionId })
            if (!cancelled) setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
          } catch {
            if (!cancelled) setRepositoryEntries([])
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId])
      React.useEffect(() => {
        if (repoMenu === null) return undefined
        const onPointerDown = (event) => {
          const node = popupRef.current
          if (node !== null && node.contains(event.target)) return
          const target = event.target
          if (target !== null && typeof target.closest === 'function' && target.closest('[data-gdt-repo-btn]') !== null) return
          setRepoMenu(null)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setRepoMenu(null)
        }
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [repoMenu])
      // Leaving the Advanced Git popup (outside press, Escape, another menu)
      // also leaves the in-panel delete-branch view.
      React.useEffect(() => {
        if (repoMenu === null || repoMenu.mode !== 'advanced') {
          setBranchDelete((previous) => (previous === null ? previous : null))
        }
      }, [repoMenu])
      React.useEffect(() => {
        if (modelMenu === null) return undefined
        const onPointerDown = (event) => {
          const root = modelMenuRef.current
          const submenu = modelSubmenuRef.current
          if (root !== null && root.contains(event.target)) return
          if (submenu !== null && submenu.contains(event.target)) return
          const target = event.target
          if (target !== null && typeof target.closest === 'function' && target.closest('[data-dsh-git-dock-model]') !== null) return
          setModelMenu(null)
          setModelSubmenu(null)
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          if (modelSubmenu !== null) setModelSubmenu(null)
          else setModelMenu(null)
        }
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [modelMenu, modelSubmenu])
      const [undoDiscard, setUndoDiscard] = React.useState(null)
      const [abortConfirm, setAbortConfirm] = React.useState(false)
      // ── A4: history / branch maintenance / advanced Git state ─────────────
      const [historyRows, setHistoryRows] = React.useState(null)
      const [historyTotal, setHistoryTotal] = React.useState(0)
      const [historyPath, setHistoryPath] = React.useState(null)
      const [detailCommit, setDetailCommit] = React.useState(null)
      const [detailValue, setDetailValue] = React.useState(null)
      const [compareMode, setCompareMode] = React.useState(false)
      const [compareBase, setCompareBase] = React.useState('')
      const [compareTarget, setCompareTarget] = React.useState('')
      const [compareValue, setCompareValue] = React.useState(null)
      const [branchNames, setBranchNames] = React.useState([])
      const [branchAction, setBranchAction] = React.useState(null)
      const [branchDelete, setBranchDelete] = React.useState(null)
      const [advancedOpen, setAdvancedOpen] = React.useState(false)
      const [stashEntries, setStashEntries] = React.useState(null)
      const [tagList, setTagList] = React.useState(null)
      const [actionBusy, setActionBusy] = React.useState(null)
      const [historyFileDiff, setHistoryFileDiff] = React.useState(null)

      /** Load the commit list of the current branch (optionally filtered by path). */
      const loadHistory = async (pathArg) => {
        if (sessionId === undefined) return
        try {
          const value = await callApi('history', {
            sessionId,
            limit: 50,
            ...(pathArg === null || pathArg === undefined ? {} : { path: pathArg }),
          })
          setHistoryRows(Array.isArray(value.commits) ? value.commits : [])
          setHistoryTotal(typeof value.total === 'number' ? value.total : 0)
        } catch (thrown) {
          setHistoryRows([])
          setHistoryTotal(0)
          setActionError({ code: thrown.code, message: thrown.message })
        }
      }

      // Refresh whenever the tab is opened, the path filter changes, or another
      // action (branch switch, commit, pull…) reports a repository change.
      React.useEffect(() => {
        if (sessionId === undefined || scope !== 'history') return undefined
        void loadHistory(historyPath)
        return undefined
      }, [sessionId, scope, historyPath, reloadTick])

      // Load one commit's metadata and files for the detail pane.
      React.useEffect(() => {
        if (sessionId === undefined || detailCommit === null) {
          setDetailValue(null)
          return undefined
        }
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('commitDetail', { sessionId, commit: detailCommit })
            if (!cancelled) setDetailValue(value)
          } catch {
            if (!cancelled) setDetailValue(null)
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId, detailCommit, reloadTick])

      // Branch names for the compare pickers (the list refreshes with the repo).
      React.useEffect(() => {
        if (sessionId === undefined || scope !== 'history' || compareMode !== true) return undefined
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('branches', { sessionId })
            if (!cancelled && Array.isArray(value.local)) setBranchNames(value.local.map((branch) => branch.name))
          } catch {
            // Keep the previous list when the branch listing fails.
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId, scope, compareMode, reloadTick])

      // ── A5: one-click conflict handoff to the conversation ──────────────
      const [aiConflictBusy, setAiConflictBusy] = React.useState(false)

      /** Send the chosen conflict files to the session agent in one step. */
      const sendConflictsToAgent = async () => {
        if (aiConflictBusy) return
        const targets = conflictPaths.includes(selected === null ? "" : selected.path)
          ? [selected.path]
          : [...conflictPaths]
        if (targets.length === 0) return
        setAiConflictBusy(true)
        setActionError(null)
        try {
          const value = await callApi('merge.assist', { sessionId, paths: targets })
          const label = targets.length === 1 ? targets[0] : `${targets.length} 个冲突文件`
          setNotice(t('ai.sent', { target: label }))
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setAiConflictBusy(false)
        }
      }
      const requestRef = React.useRef(0)
      const dataRef = React.useRef(null)

      React.useEffect(() => {
        ensureStyle()
      }, [])

      const loadChanges = React.useCallback(async () => {
        if (sessionId === undefined) return
        const token = ++requestRef.current
        setStatus('loading')
        setError(null)
        try {
          const value = await callApi('changes', {
            sessionId,
            scope,
            base: scope === 'branch' && baseSel !== null ? baseSel : undefined,
          })
          if (token !== requestRef.current) return
          setData(value)
          dataRef.current = value
          setStatus('ready')
          setSelected((previous) => {
            const files = value.files ?? []
            if (previous !== null && files.some((file) => file.path === previous.path)) return previous
            return files.length === 0 ? null : { path: files[0].path, untracked: files[0].status === '?' }
          })
        } catch (thrown) {
          if (token !== requestRef.current) return
          if (thrown.code === 'same-base' && baseSel !== null) {
            // The checked-out branch became the comparison base: drop it.
            setBaseSel(null)
            return
          }
          setStatus('error')
          setError({ code: thrown.code, message: thrown.message })
        }
      }, [sessionId, scope, baseSel, reloadTick])

      React.useEffect(() => {
        void loadChanges()
      }, [loadChanges])

      React.useEffect(() => {
        if (sessionId === undefined) return undefined
        return onRepoChanged((changedSession) => {
          if (changedSession === sessionId) setReloadTick((tick) => tick + 1)
        })
      }, [sessionId])

      React.useEffect(() => {
        if (sessionId === undefined) return undefined
        let cancelled = false
        const tick = async () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          try {
            const value = await callApi('repo', { sessionId })
            if (cancelled) return
            const current = dataRef.current
            if (current === null || current.repo === null || current.repo === undefined) return
            const before = current.repo
            const after = value.repo
            const changed = before.branch !== after.branch
              || before.head !== after.head
              || before.operation !== after.operation
              || (before.changes === undefined ? 0 : before.changes.changed) !== (after.changes === undefined ? 0 : after.changes.changed)
              || (before.conflictPaths === undefined ? 0 : before.conflictPaths.length) !== (after.conflictPaths === undefined ? 0 : after.conflictPaths.length)
              || (before.upstream ?? null) !== (after.upstream ?? null)
            if (changed) setReloadTick((tickValue) => tickValue + 1)
          } catch {
            // A transient poll failure is ignored; the next tick retries.
          }
        }
        const timer = setInterval(() => {
          void tick()
        }, 12_000)
        window.addEventListener('focus', tick)
        return () => {
          cancelled = true
          clearInterval(timer)
          window.removeEventListener('focus', tick)
        }
      }, [sessionId])

      React.useEffect(() => {
        if (sessionId === undefined || selected === null) {
          setDiff(null)
          setDiffStatus('idle')
          return undefined
        }
        let cancelled = false
        setDiffStatus('loading')
        setDiffError(null)
        void (async () => {
          try {
            const value = await callApi('diff', {
              sessionId,
              scope,
              base: scope === 'branch' && baseSel !== null ? baseSel : undefined,
              path: selected.path,
              untracked: selected.untracked === true,
            })
            if (cancelled) return
            setDiff(value)
            diffMetaRef.current = { indexTree: value.indexTree ?? '', worktreeHash: value.worktreeHash ?? null }
            setPatchSel({})
            setDiffStatus('ready')
          } catch (thrown) {
            if (cancelled) return
            setDiffStatus('error')
            setDiffError({ code: thrown.code, message: thrown.message })
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId, scope, baseSel, selected, reloadTick])

      // Finish a sync whose push was interrupted by a merge conflict: once the
      // conflict markers are gone and no operation remains, push automatically.
      React.useEffect(() => {
        if (syncPendingPush !== true || syncPhase !== null || autoPushRef.current) return
        const repo = dataRef.current === null ? null : dataRef.current.repo
        if (repo === null || repo === undefined) return
        if ((repo.conflictPaths ?? []).length > 0 || repo.operation !== 'none') return
        autoPushRef.current = true
        setSyncPendingPush(false)
        setSyncDismissed(false)
        setSyncPhase('push')
        void (async () => {
          try {
            const report = await callApi('syncPush', { sessionId })
            setSyncReport((previous) => Object.assign({}, previous ?? {}, { push: report.push, at: report.at, branch: report.branch }))
            void loadChanges()
            notifyRepoChanged(sessionId)
            const status = report.push === undefined ? 'error' : report.push.status
            if (status === 'pushed') setNotice(t('sync.pushed'))
            if (status === 'rejected' || status === 'blocked') setSyncPendingPush(true)
          } catch (thrown) {
            setActionError({ code: thrown.code, message: thrown.message })
          } finally {
            setSyncPhase(null)
            autoPushRef.current = false
          }
        })()
      }, [syncPendingPush, syncPhase, reloadTick])

      if (sessionId === undefined) return h('div', { className: 'gdt-empty' }, t('panel.noSession'))

      const files = data === null ? [] : data.files ?? []
      // The staged tab narrows the list to the index; the diff preview keeps the
      // full change set so keyboard switching still walks every file.
      const visibleFiles = scope === 'staged' ? files.filter((file) => file.staged === true) : files
      const additions = files.reduce((sum, file) => sum + (file.additions ?? 0), 0)
      const deletions = files.reduce((sum, file) => sum + (file.deletions ?? 0), 0)
      const summary = t('tab.summary', { files: files.length, add: additions, del: deletions })
      const commits = data !== null && scope === 'branch' && data.commits > 0 ? t('tab.commits', { n: data.commits }) : ''
      const baseValue = baseSel ?? (data === null ? '' : data.base ?? '')

      const pickFile = (file) => {
        setDiffExpanded(false)
        setPatchSel({})
        setSelected({ path: file.path, untracked: file.status === '?' })
      }

      // ── A3: partial staging selection ────────────────────────────────────

      /** Indexes of the change lines in one hunk. */
      const changeLineIndexesOf = (hunk) => {
        const indexes = []
        hunk.lines.forEach((line, lineIndex) => {
          if (line.kind === '-' || line.kind === '+') indexes.push(lineIndex)
        })
        return indexes
      }

      const isLineSelected = (hunkIndex, lineIndex) => patchSel[`${hunkIndex}:${lineIndex}`] === true

      const toggleLineSelection = (hunkIndex, lineIndex) => {
        const key = `${hunkIndex}:${lineIndex}`
        setPatchSel((previous) => {
          const next = Object.assign({}, previous)
          if (next[key] === true) delete next[key]
          else next[key] = true
          return next
        })
      }

      const selectHunkLines = (hunkIndex, on) => {
        setPatchSel((previous) => {
          const next = Object.assign({}, previous)
          const hunk = diff?.hunks?.[hunkIndex]
          if (hunk === undefined) return previous
          changeLineIndexesOf(hunk).forEach((lineIndex) => {
            const key = `${hunkIndex}:${lineIndex}`
            if (on) next[key] = true
            else delete next[key]
          })
          return next
        })
      }

      const clearPatchSelection = () => setPatchSel({})

      /** Selected change count and per-hunk ordinal payload for the API. */
      const patchSelectionPayload = () => {
        if (diff === null) return { count: 0, hunks: [] }
        let count = 0
        const hunks = []
        diff.hunks.forEach((hunk, hunkIndex) => {
          const changes = changeLineIndexesOf(hunk)
          const selected = changes.filter((lineIndex) => isLineSelected(hunkIndex, lineIndex))
          count += selected.length
          if (selected.length === 0) return
          hunks.push({
            hunk: hunkIndex,
            changeLines: selected.length === changes.length ? undefined : selected.map((lineIndex) => changes.indexOf(lineIndex)),
          })
        })
        return { count, hunks }
      }

      const applyPatchSelection = async (direction) => {
        if (patchBusy || selected === null || diff === null) return
        const payload = patchSelectionPayload()
        if (payload.count === 0) return
        setPatchBusy(true)
        setActionError(null)
        try {
          await callApi(direction === 'unstage' ? 'unstagePatch' : 'stagePatch', {
            sessionId,
            path: selected.path,
            direction,
            untracked: selected.untracked === true,
            expectedIndexTree: diffMetaRef.current.indexTree,
            expectedWorktreeHash: diffMetaRef.current.worktreeHash ?? undefined,
            hunks: payload.hunks,
          })
          setPatchSel({})
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          if (thrown.code === 'patch-stale' || thrown.code === 'nothing-selected' || thrown.code === 'binary-file') {
            setNotice(t('patch.stale'))
            void loadChanges()
          } else {
            setActionError({ code: thrown.code, message: thrown.message })
          }
        } finally {
          setPatchBusy(false)
        }
      }

      // ── A3: three-way conflict editor ────────────────────────────────────

      const [conflictInfo, setConflictInfo] = React.useState(null)
      const [editorBusy, setEditorBusy] = React.useState(null)
      const [conflictDraft, setConflictDraft] = React.useState(null)
      const [conflictTab, setConflictTab] = React.useState('result')
      const [openConflicts, setOpenConflicts] = React.useState({})

      const conflictRow = (item) => {
        const open = openConflicts[item.path] === true
        const rowMarkerCount = item.markerCount ?? 0
        return h('div', { key: item.path, className: 'gct-conflict' },
          h('div', {
            className: 'gct-config-row',
            role: 'button',
            tabIndex: 0,
            onClick: () => setOpenConflicts((previous) => Object.assign({}, previous, { [item.path]: previous[item.path] !== true })),
            onKeyDown: (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              setOpenConflicts((previous) => Object.assign({}, previous, { [item.path]: previous[item.path] !== true }))
            },
          },
          h('span', { className: 'gdt-dir-caret' }, open ? '▾' : '▸'),
          h('button', {
            type: 'button',
            className: 'gdt-path gdt-link',
            onClick: (event) => {
              event.stopPropagation()
              openConflictFile(item.path)
            },
          }, item.path),
          h('span', { className: 'gdt-summary' }, conflictTypeLabel(item.type)),
          rowMarkerCount > 0 ? h('span', { className: 'gdt-summary', style: { color: 'var(--dsw-alias-state-warn-primary)' } }, t('conflict.markers', { n: rowMarkerCount })) : null),
          open ? h(ConflictEditor, {
            item,
            tab: conflictTab,
            onTab: setConflictTab,
            draft: conflictDraft,
            onDraft: setConflictDraft,
            busy: editorBusy,
            onAccept: async (side) => {
              if (editorBusy !== null) return
              setEditorBusy(side)
              setActionError(null)
              try {
                await callApi('conflictAccept', { sessionId, path: item.path, side })
                setConflictDraft(null)
                reload()
                notifyRepoChanged(sessionId)
              } catch (thrown) {
                setActionError({ code: thrown.code, message: thrown.message })
              } finally {
                setEditorBusy(null)
              }
            },
            onSave: async () => {
              if (editorBusy !== null || conflictDraft === null) return
              setEditorBusy('save')
              setActionError(null)
              try {
                await callApi('conflictSave', { sessionId, path: item.path, content: conflictDraft })
                setConflictDraft(null)
                reload()
                notifyRepoChanged(sessionId)
              } catch (thrown) {
                setActionError({ code: thrown.code, message: thrown.message })
              } finally {
                setEditorBusy(null)
              }
            },
          }) : null)
      }


      const reload = () => {
        setNotice(null)
        void loadChanges()
      }

      const resolveConflict = async (path) => {
        if (mergeBusy !== null) return
        setMergeBusy(path)
        setMergeError(null)
        try {
          await callApi('merge.resolve', { sessionId, path })
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setMergeError({ code: thrown.code, message: thrown.message })
        } finally {
          setMergeBusy(null)
        }
      }

      const completeMergeNow = async () => {
        if (mergeBusy !== null) return
        setMergeBusy('complete')
        setMergeError(null)
        try {
          await callApi('merge.complete', { sessionId })
          reload()
          setNotice(t('merge.done', { source: '' }))
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setMergeError({ code: thrown.code, message: thrown.message })
        } finally {
          setMergeBusy(null)
        }
      }

      const abortMergeNow = async () => {
        if (mergeBusy !== null) return
        setMergeBusy('abort')
        setMergeError(null)
        try {
          await callApi('merge.abort', { sessionId })
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setMergeError({ code: thrown.code, message: thrown.message })
        } finally {
          setMergeBusy(null)
        }
      }

      const runAction = async (operation, done) => {
        setActionError(null)
        try {
          await operation()
          if (typeof done === 'function') setNotice(done())
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        }
      }

      const stagePaths = (paths, all) => runAction(
        () => callApi('stage', { sessionId, paths, all }),
        () => null,
      )

      const unstagePaths = (paths, all) => runAction(
        () => callApi('unstage', { sessionId, paths, all }),
        () => null,
      )

      const discardPaths = async () => {
        const paths = discardTarget
        setDiscardTarget(null)
        if (paths === null) return
        setActionError(null)
        try {
          await callApi('discard', { sessionId, paths })
          setUndoDiscard({ count: paths.length })
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        }
      }

      const undoLastDiscard = async () => {
        if (undoDiscard === null) return
        setActionError(null)
        try {
          await callApi('discardUndo', { sessionId })
          setUndoDiscard(null)
          setNotice(t('discard.undone'))
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        }
      }

      const commitNow = async (amendFlag) => {
        if (commitBusy) return
        setCommitBusy(true)
        setActionError(null)
        try {
          const value = await callApi('commit', { sessionId, message, amend: amendFlag })
          setMessage('')
          setAmend(false)
          setDraftSummary(null)
          setHistoryMenu(null)
          setNotice(t(amendFlag ? 'commit.amended' : 'commit.done', { sha: value.commit.sha }))
          void loadChanges()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setCommitBusy(false)
        }
      }

      const modelSelectionLabel = (() => {
        const flat = []
        for (const provider of modelOptions?.providers ?? []) {
          for (const model of provider.models ?? []) {
            flat.push({ provider: provider.provider, name: model.name ?? model.model, model: model.model, efforts: model.efforts ?? [] })
          }
        }
        const current = modelOptions?.current ?? null
        const active = modelChoice !== null
          ? modelChoice
          : current === null
            ? null
            : { provider: current.provider, model: current.model, reasoningEffort: current.reasoningEffort }
        if (active === null) return t('commit.modelBusy')
        const match = flat.find((entry) => entry.provider === active.provider && entry.model === active.model)
        const name = match === undefined ? active.model : match.name
        const matchedKey = `${active.provider}/${active.model}`
        const effortsList = activeModelEfforts !== null && activeModelEfforts.key === matchedKey
          ? activeModelEfforts.efforts
          : (match?.efforts ?? [])
        const effortId = active.reasoningEffort === null || active.reasoningEffort === undefined ? null : active.reasoningEffort
        const effectiveEffortId = effortId ?? (activeModelEfforts !== null && activeModelEfforts.key === matchedKey ? activeModelEfforts.defaultEffort : null)
        const effortName = effectiveEffortId === null || effectiveEffortId === undefined
          ? null
          : (effortsList.find((effort) => effort.id === effectiveEffortId) ?? { name: effectiveEffortId }).name
        const effort = effortName === null ? '' : ` · ${effortName}`
        return `${name}${effort}`
      })()

      const openCommitModelPicker = async (event) => {
        // Two-level inline menu: a summary panel with 模型 / 推理等级 rows, and a
        // separate dropdown list opened from either row.
        const rect = event.currentTarget.getBoundingClientRect()
        const nextOpen = modelMenu === null
        setModelSubmenu(null)
        setModelMenu(nextOpen
          ? {
            left: Math.max(8, Math.min(rect.left, (typeof window === 'undefined' ? 0 : window.innerWidth) - 280)),
            top: Math.max(8, Math.min(rect.top > (typeof window === 'undefined' ? 0 : window.innerHeight) / 2
              ? rect.top - 160
              : rect.bottom + 6, (typeof window === 'undefined' ? 0 : window.innerHeight) - 160)),
          }
          : null)
        if (!nextOpen) return
        setModelMenuEfforts([])
        const active = modelChoice !== null
          ? modelChoice
          : modelOptions !== null && modelOptions.current !== null && modelOptions.current !== undefined
            ? modelOptions.current
            : null
        if (active === null || sessionId === undefined) return
        try {
          const value = await callApi('modelInfo', { sessionId, provider: active.provider, model: active.model })
          setModelMenuEfforts(Array.isArray(value.efforts) ? value.efforts : [])
        } catch {
          setModelMenuEfforts([])
        }
      }

      /** Open the model or effort list next to the summary panel. */
      const openModelSubmenu = (kind, event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const width = 280
        const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
        const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
        const panelLeft = modelMenu === null ? rect.left : modelMenu.left
        const preferredLeft = panelLeft + 260 + 8
        const left = preferredLeft + width <= viewportWidth - 8 ? preferredLeft : Math.max(8, panelLeft - width - 8)
        setModelSubmenu({ kind, left, top: Math.max(8, Math.min(rect.top, viewportHeight - 260)) })
      }

      const closeModelMenu = () => {
        setModelMenu(null)
        setModelSubmenu(null)
      }

      const applyModelFromMenu = (provider, model, reasoningEffort) => {
        if (provider === null) {
          setModelChoice(null)
          writeStoredModelChoice(null)
        } else {
          const next = { provider, model, reasoningEffort: reasoningEffort ?? null }
          setModelChoice(next)
          writeStoredModelChoice(next)
        }
        setModelMenu(null)
        setModelSubmenu(null)
      }

      /** Enter history browsing: the newest subject replaces the box content. */
      const openMessageHistory = () => {
        if (messageHistory.length === 0) return
        setHistoryMenu({ index: 0, draft: message })
        setMessage(messageHistory[0])
      }

      /**
       * Step through history in place. `delta` is +1 for older entries and −1 for
       * newer ones; stepping past the newest restores the original draft.
       */
      const moveMessageHistory = (delta) => {
        if (historyMenu === null) return
        const next = historyMenu.index + delta
        if (next < 0) {
          const draft = historyMenu.draft
          setHistoryMenu(null)
          setMessage(draft)
          return
        }
        if (next >= messageHistory.length) return
        setHistoryMenu({ index: next, draft: historyMenu.draft })
        setMessage(messageHistory[next])
      }

      /** Leave browsing: `restoreDraft` puts back what the user had typed. */
      const closeMessageHistory = (restoreDraft) => {
        if (historyMenu === null) return
        const draft = historyMenu.draft
        setHistoryMenu(null)
        if (restoreDraft === true) setMessage(draft)
      }

      // Keep focus in the box and put the caret at the end while browsing.
      React.useEffect(() => {
        if (historyMenu === null) return
        const node = messageRef.current
        if (node === null) return
        node.focus()
        const end = node.value.length
        node.setSelectionRange(end, end)
      }, [historyMenu === null ? null : historyMenu.index])

      const draftMessage = async () => {
        if (aiBusy) return
        const currentFiles = dataRef.current === null ? [] : dataRef.current.files ?? []
        if (currentFiles.length === 0) {
          setNotice(t('commit.nothingToDraft'))
          return
        }
        setAiBusy(true)
        setActionError(null)
        try {
          const value = await callApi('commitMessage', {
            sessionId,
            language: currentLang(),
            ...(modelChoice === null
              ? {}
              : {
                provider: modelChoice.provider,
                model: modelChoice.model,
                ...(modelChoice.reasoningEffort === null ? {} : { reasoningEffort: modelChoice.reasoningEffort }),
              }),
          })
          setMessage(value.message)
          setDraftSummary({
            scope: value.scope === 'worktree' ? 'worktree' : 'staged',
            files: Array.isArray(value.files) ? value.files : [],
          })
          setCommitHint(value.conventions === undefined || value.conventions === null ? null : value.conventions.summary ?? null)
          if (value.conventions !== undefined && value.conventions !== null && typeof value.conventions.totalMaxLength === 'number') {
            setCommitLimit(value.conventions.totalMaxLength)
          }
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setAiBusy(false)
        }
      }

      const openConventionConfig = async () => {
        setConfigError(null)
        try {
          const value = await callApi('convention', { sessionId })
          const source = value.saved !== null && value.saved !== undefined ? value.saved : value.effective
          setConfigForm({
            types: (source.types ?? []).join(', '),
            scopeRequired: source.scopeRequired === true,
            language: source.language === 'en' ? 'en' : 'zh',
            maxLength: source.maxLength === null || source.maxLength === undefined ? '' : String(source.maxLength),
            totalMaxLength: String(source.totalMaxLength ?? 500),
            vague: (source.vague ?? []).join(', '),
          })
          setShowConfig(true)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        }
      }

      const saveConvention = async (reset) => {
        if (configBusy) return
        setConfigBusy(true)
        setConfigError(null)
        try {
          const request = reset === true
            ? { sessionId, reset: true }
            : {
              sessionId,
              commit: {
                types: configForm.types.split(',').map((type) => type.trim()).filter((type) => type !== ''),
                scopeRequired: configForm.scopeRequired === true,
                language: configForm.language,
                maxLength: configForm.maxLength.trim() === '' ? null : Number(configForm.maxLength),
                totalMaxLength: Number(configForm.totalMaxLength),
                vague: configForm.vague.split(',').map((term) => term.trim()).filter((term) => term !== ''),
              },
            }
          const value = await callApi('convention.save', request)
          setCommitLimit(typeof value.effective.totalMaxLength === 'number' ? value.effective.totalMaxLength : 500)
          setCommitHint(conventionSummary(value.effective))
          setShowConfig(false)
          setNotice(t(reset === true ? 'commit.resetDone' : 'commit.saved'))
          void loadChanges()
        } catch (thrown) {
          setConfigError({ code: thrown.code, message: thrown.message })
        } finally {
          setConfigBusy(false)
        }
      }

      const syncPhaseLabel = () => {
        if (syncPhase === 'pull') return t('sync.phase.pull')
        if (syncPhase === 'push') return t('sync.phase.push')
        return t('sync.sync')
      }

      const runSync = async () => {
        if (remoteBusy !== null || syncPhase !== null) return
        autoPushRef.current = false
        setSyncDismissed(false)
        setSyncReport(null)
        setSyncPendingPush(false)
        setRemoteBusy('sync')
        setSyncPhase('pull')
        setActionError(null)
        try {
          if (message.trim() !== '' && (data === null || (data.repo?.changes?.staged ?? 0) > 0)) {
            await callApi('commit', { sessionId, message, amend: false })
            setMessage('')
          }
          const pullReport = await callApi('syncPull', { sessionId })
          setSyncReport(pullReport)
          void loadChanges()
          notifyRepoChanged(sessionId)
          const pullStatus = pullReport.pull === undefined ? 'error' : pullReport.pull.status
          if (pullStatus !== 'up-to-date' && pullStatus !== 'fast-forward' && pullStatus !== 'merged') {
            if (pullStatus === 'conflict') {
              setSyncPendingPush(true)
              setNotice(null)
            } else if (pullStatus === 'blocked' || pullStatus === 'fetch-error' || pullStatus === 'error') {
              setNotice(null)
            }
            return
          }
          setSyncPhase('push')
          const pushReport = await callApi('syncPush', { sessionId })
          setSyncReport((previous) => Object.assign({}, previous ?? {}, { push: pushReport.push, at: pushReport.at, branch: pushReport.branch }))
          void loadChanges()
          notifyRepoChanged(sessionId)
          const pushStatus = pushReport.push === undefined ? 'error' : pushReport.push.status
          if (pushStatus === 'rejected' || pushStatus === 'blocked') setSyncPendingPush(true)
          else if (pushStatus === 'pushed') setNotice(t('sync.pushed'))
          else setNotice(t('sync.synced'))
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setSyncPhase(null)
          setRemoteBusy(null)
        }
      }

      const retrySyncPush = async () => {
        if (remoteBusy !== null || syncPhase !== null) return
        setSyncDismissed(false)
        setSyncPhase('push')
        setActionError(null)
        try {
          const report = await callApi('syncPush', { sessionId })
          setSyncReport((previous) => Object.assign({}, previous ?? {}, { push: report.push, at: report.at, branch: report.branch }))
          void loadChanges()
          notifyRepoChanged(sessionId)
          const status = report.push === undefined ? 'error' : report.push.status
          if (status === 'pushed') setNotice(t('sync.pushed'))
          if (status === 'rejected' || status === 'blocked') setSyncPendingPush(true)
          else setSyncPendingPush(false)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setSyncPhase(null)
        }
      }

      const copyConflictList = async (paths) => {
        try {
          if (typeof navigator === 'undefined' || navigator.clipboard === undefined) throw new Error('no clipboard')
          await navigator.clipboard.writeText(paths.join('\n'))
          setNotice(t('sync.copied'))
        } catch {
          setNotice(t('sync.copyFailed'))
        }
      }

      const openConflictFile = (path) => {
        setScope('worktree')
        setBaseSel(null)
        setSelected({ path })
        setSyncDismissed(false)
      }

      const remoteAction = async (action) => {
        if (remoteBusy !== null) return
        setRemoteBusy(action)
        setActionError(null)
        try {
          if (action === 'fetch') {
            await callApi('fetch', { sessionId })
            setNotice(t('sync.fetched'))
            void loadChanges()
            notifyRepoChanged(sessionId)
          } else if (action === 'push') {
            const upstream = data !== null && data.repo !== null ? data.repo.upstream : null
            await callApi('push', { sessionId, setUpstream: upstream === null || upstream === undefined })
            setNotice(t('sync.pushed'))
            void loadChanges()
            notifyRepoChanged(sessionId)
          } else {
            await runSync()
          }
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setRemoteBusy(null)
        }
      }

      const repoInfo = data === null ? null : data.repo
      const conflictPaths = repoInfo === null || repoInfo === undefined ? [] : repoInfo.conflictPaths ?? []
      const hasUpstream = repoInfo !== null && repoInfo !== undefined
        && typeof repoInfo.upstream === 'string' && repoInfo.upstream !== ''

      /** Refresh the registered-repository list. */
      const refreshRepositories = async () => {
        try {
          const value = await callApi('repositoryList', { sessionId })
          setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
        } catch {
          setRepositoryEntries([])
        }
      }

      /** Switch the active repository to one registry entry. */
      const selectRepositoryEntry = async (entry) => {
        if (repoBusy) return
        setRepoBusy(true)
        setRepoError(null)
        try {
          const value = await callApi('repositorySelect', { sessionId, repositoryId: entry.id })
          setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
          setRepoMenu(null)
          setSelected(null)
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setRepoError({ code: thrown.code, message: thrown.message })
        } finally {
          setRepoBusy(false)
        }
      }

      /** Go back to the session directory when no registry entry is right. */
      const useSessionRepository = async () => {
        if (repoBusy) return
        setRepoBusy(true)
        setRepoError(null)
        try {
          const value = await callApi('repositorySession', { sessionId })
          setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
          setRepoMenu(null)
          setSelected(null)
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setRepoError({ code: thrown.code, message: thrown.message })
        } finally {
          setRepoBusy(false)
        }
      }

      /** Register one path typed in the repository menu. */
      const addRepositoryPath = async () => {
        if (repoBusy) return
        setRepoBusy(true)
        setRepoError(null)
        try {
          const value = await callApi('repositoryAdd', { sessionId, path: repoInput })
          setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
          setRepoInput('')
          setRepoMenu(null)
          setSelected(null)
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setRepoError({ code: thrown.code, message: thrown.message })
        } finally {
          setRepoBusy(false)
        }
      }

      /** Remove one registry entry (never the directory). */
      const removeRepositoryEntry = async (entry) => {
        if (repoBusy) return
        setRepoBusy(true)
        setRepoError(null)
        try {
          const value = await callApi('repositoryRemove', { sessionId, repositoryId: entry.id })
          setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
          if (entry.active === true) reload()
        } catch (thrown) {
          setRepoError({ code: thrown.code, message: thrown.message })
        } finally {
          setRepoBusy(false)
        }
      }

      /**
       * Load the recursive repository scan for this session directory.
       * `force` asks the Host to drop its cache (manual refresh); otherwise the
       * Host answers from cache while the root/depth/config key still matches.
       */
      const loadRepositoryScan = async (force) => {
        if (sessionId === undefined) return
        const ticket = repoScanTicket.current + 1
        repoScanTicket.current = ticket
        setRepoScanBusy(true)
        setRepoScanError(null)
        try {
          const value = await callApi('repositoryScan', { sessionId, refresh: force === true })
          if (ticket !== repoScanTicket.current) return
          setRepoScan(value)
          repoScanStamp.current = reloadTick
        } catch (thrown) {
          if (ticket !== repoScanTicket.current) return
          setRepoScanError({ code: thrown.code, message: thrown.message })
        } finally {
          if (ticket === repoScanTicket.current) setRepoScanBusy(false)
        }
      }

      /** Open (register and activate) a repository discovered by the scan. */
      const openScannedRepository = async (repo) => {
        if (repoBusy) return
        setRepoBusy(true)
        setRepoError(null)
        try {
          const value = await callApi('repositorySelect', { sessionId, path: repo.path })
          setRepositoryEntries(Array.isArray(value.repositories) ? value.repositories : [])
          setRepoMenu(null)
          setSelected(null)
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setRepoError({ code: thrown.code, message: thrown.message })
        } finally {
          setRepoBusy(false)
        }
      }

      const openRepositoryMenu = (event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        setRepoError(null)
        setRepoMenu({ mode: 'repository', left: rect.left, top: rect.bottom + 6 })
        // Reuse the Host's 30s cache unless repository state moved since the last scan.
        void loadRepositoryScan(repoScanStamp.current !== reloadTick)
      }

      /** Low-frequency remote actions live behind this toolbar menu. */
      const openMoreMenu = (event) => {
        if (repoMenu !== null && repoMenu.mode === 'more') {
          setRepoMenu(null)
          return
        }
        const rect = event.currentTarget.getBoundingClientRect()
        const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
        // The More menu is a compact 280px popup; anchor its right edge to the button.
        const left = Math.max(8, Math.min(rect.right - 280, viewportWidth - 288))
        setRepoError(null)
        setRepoMenu({ mode: 'more', left, top: rect.bottom + 6 })
      }

      const openFileContextMenu = (event, file) => {
        event.preventDefault()
        setRepoMenu({ mode: 'file', file, left: event.clientX, top: event.clientY })
      }

      // ── A4: history / compare / branch ops / advanced Git ────────────────

      const runCompare = async () => {
        if (compareBase === '' || compareTarget === '') return
        setActionBusy('compare')
        try {
          const value = await callApi('compare', { sessionId, base: compareBase, target: compareTarget })
          setCompareValue(value)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const filterHistoryByPath = () => {
        if (selected === null) return
        setHistoryPath(selected.path)
      }

      const showHistoryFileDiff = async (commit, path) => {
        if (typeof commit !== 'string' || typeof path !== 'string') return
        try {
          const value = await callApi('diff', { sessionId, scope: 'commit', commit, path })
          setHistoryFileDiff(value)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        }
      }

      const renameBranchOp = async () => {
        const from = repoInfo?.branch ?? ''
        const to = window.prompt(t('branch.renameTo'), from)
        if (to === null || to.trim() === '' || to.trim() === from) return
        setBranchAction(null)
        setActionBusy('rename')
        try {
          await callApi('branchRename', { sessionId, from, to: to.trim() })
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      /** Open the in-panel "delete branch" view and load local branches for the picker. */
      const openBranchDeleteView = async () => {
        setBranchAction(null)
        setActionError(null)
        setBranchDelete({
          query: '',
          branches: null,
          selected: null,
          preview: null,
          previewBusy: false,
          ackUnmerged: false,
          ackProtected: false,
          busy: false,
          error: null,
        })
        try {
          const value = await callApi('branches', { sessionId })
          const local = Array.isArray(value.local) ? value.local : []
          setBranchNames(local.map((branch) => branch.name))
          setBranchDelete((previous) => (previous === null ? previous : { ...previous, branches: local }))
        } catch (thrown) {
          setBranchDelete((previous) => (previous === null ? previous : {
            ...previous,
            branches: [],
            error: { code: thrown.code, message: thrown.message },
          }))
        }
      }

      const closeBranchDeleteView = () => setBranchDelete(null)

      /** Select one branch and load its deletion facts (merge state, upstream, worktree, protection). */
      const selectDeleteBranch = async (name) => {
        setBranchDelete((previous) => (previous === null ? previous : {
          ...previous,
          selected: name,
          preview: null,
          previewBusy: true,
          ackUnmerged: false,
          ackProtected: false,
          error: null,
        }))
        try {
          const value = await callApi('branchDeletePreview', { sessionId, name })
          setBranchDelete((previous) => (previous === null || previous.selected !== name ? previous : {
            ...previous,
            preview: value.branch,
            previewBusy: false,
          }))
        } catch (thrown) {
          setBranchDelete((previous) => (previous === null || previous.selected !== name ? previous : {
            ...previous,
            previewBusy: false,
            error: { code: thrown.code, message: thrown.message },
          }))
        }
      }

      /** Delete the selected branch; forced/protected deletes need their acknowledgement checkboxes. */
      const confirmDeleteBranch = async () => {
        const view = branchDelete
        if (view === null || view.busy === true || view.preview === null) return
        const facts = view.preview
        if (facts.current === true || facts.checkedOut === true) return
        const needsForce = facts.ahead > 0
        if (needsForce && view.ackUnmerged !== true) return
        if (facts.protected === true && view.ackProtected !== true) return
        setBranchDelete((previous) => (previous === null ? previous : { ...previous, busy: true, error: null }))
        try {
          const value = await callApi('branchDelete', {
            sessionId,
            name: facts.name,
            confirmed: true,
            ...(needsForce ? { force: true } : {}),
            ...(facts.protected === true ? { allowProtected: true } : {}),
          })
          const deleted = value.deleted ?? { name: facts.name, forced: needsForce, backupRef: null }
          setBranchNames(Array.isArray(value.branches?.local) ? value.branches.local.map((branch) => branch.name) : branchNames)
          setBranchDelete(null)
          setRepoMenu(null)
          setNotice(
            deleted.backupRef !== null && deleted.backupRef !== undefined
              ? t('branch.deleteDoneForced', { name: facts.name, ref: deleted.backupRef })
              : t('branch.deleteDone', { name: facts.name }),
          )
          reload()
          notifyRepoChanged(sessionId)
          void refreshAdvanced()
        } catch (thrown) {
          setBranchDelete((previous) => (previous === null ? previous : {
            ...previous,
            busy: false,
            error: { code: thrown.code, message: thrown.message },
          }))
        }
      }

      const rebaseOp = async () => {
        const target = window.prompt(t('branch.rebase'), compareTarget ?? 'main')
        if (target === null || target.trim() === '') return
        setBranchAction(null)
        setActionBusy('rebase')
        try {
          await callApi('rebase', { sessionId, target: target.trim(), confirmed: true })
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
          void loadChanges()
        } finally {
          setActionBusy(null)
        }
      }

      const cherryPickOp = async () => {
        const commit = window.prompt(t('branch.cherryPick'), detailCommit ?? '')
        if (commit === null || commit.trim() === '') return
        setBranchAction(null)
        setActionBusy('cherry-pick')
        try {
          await callApi('cherryPick', { sessionId, commits: [commit.trim()], confirmed: true })
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
          void loadChanges()
        } finally {
          setActionBusy(null)
        }
      }

      const openAdvanced = async (element) => {
        setBranchDelete(null)
        const rect = element?.getBoundingClientRect?.()
        if (rect !== undefined && rect !== null) {
          setRepoMenu({
            mode: 'advanced',
            left: Math.max(8, Math.min(rect.left, (typeof window === 'undefined' ? 0 : window.innerWidth) - 408)),
            top: Math.max(8, Math.min(rect.bottom + 6, (typeof window === 'undefined' ? 0 : window.innerHeight) - 540)),
          })
        } else {
          setRepoMenu({ mode: 'advanced' })
        }
        setActionBusy('load-advanced')
        try {
          const [stashValue, tagValue] = await Promise.all([
            callApi('stashList', { sessionId }),
            callApi('tagList', { sessionId }),
          ])
          setStashEntries(stashValue.entries ?? [])
          setTagList(tagValue.tags ?? [])
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const refreshAdvanced = async () => {
        setActionBusy('load-advanced')
        try {
          const [stashValue, tagValue] = await Promise.all([
            callApi('stashList', { sessionId }),
            callApi('tagList', { sessionId }),
          ])
          setStashEntries(stashValue.entries ?? [])
          setTagList(tagValue.tags ?? [])
        } catch {
          // Keep the previous lists when a refresh fails.
        } finally {
          setActionBusy(null)
        }
      }

      const stashSaveOp = async () => {
        setActionBusy('stash.save')
        try {
          const value = await callApi('stashSave', { sessionId, message: `dsh-git-dock ${new Date().toISOString()}` })
          setStashEntries(value.entries ?? [])
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const stashApplyOp = async (entry, drop) => {
        setActionBusy(`stash.${drop ? 'pop' : 'apply'}`)
        try {
          const value = await callApi('stashApply', { sessionId, ref: entry.ref, drop: drop === true })
          setStashEntries(value.entries ?? [])
          reload()
          notifyRepoChanged(sessionId)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const stashDropOp = async (entry) => {
        setActionBusy('stash.drop')
        try {
          const value = await callApi('stashDrop', { sessionId, ref: entry.ref })
          setStashEntries(value.entries ?? [])
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const tagCreateOp = async () => {
        const name = window.prompt(t('tag.create'), '')
        if (name === null || name.trim() === '') return
        setActionBusy('tag.create')
        try {
          await callApi('tagCreate', { sessionId, name: name.trim(), ref: 'HEAD' })
          await refreshAdvanced()
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const tagDeleteOp = async (tag) => {
        setActionBusy('tag.delete')
        try {
          await callApi('tagDelete', { sessionId, name: tag.name })
          await refreshAdvanced()
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const revertOp = async () => {
        const commit = detailCommit ?? repoInfo?.head ?? ''
        if (!window.confirm(`${t('revert.action')}: ${commit.slice(0, 8)}？`)) return
        setActionBusy('revert')
        try {
          await callApi('revert', { sessionId, commit, confirmed: true })
          reload()
          notifyRepoChanged(sessionId)
          if (scope === 'history') void loadHistory(historyPath)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const resetOp = async (mode) => {
        const commit = detailCommit ?? repoInfo?.head ?? ''
        if (mode === 'hard' && !window.confirm(`${t('reset.mode.hard')}: ${commit.slice(0, 8)}？`)) return
        setActionBusy('reset')
        try {
          await callApi('reset', { sessionId, commit, mode, confirmed: true })
          reload()
          notifyRepoChanged(sessionId)
          if (scope === 'history') void loadHistory(historyPath)
        } catch (thrown) {
          setActionError({ code: thrown.code, message: thrown.message })
        } finally {
          setActionBusy(null)
        }
      }

      const copyPath = async (path) => {
        try {
          if (typeof navigator === 'undefined' || navigator.clipboard === undefined) throw new Error('no clipboard')
          await navigator.clipboard.writeText(path)
          setNotice(t('sync.copied'))
        } catch {
          setNotice(t('sync.copyFailed'))
        }
        setRepoMenu(null)
      }
      const conflictTypes = repoInfo === null || repoInfo === undefined
        ? []
        : repoInfo.conflictTypes !== undefined && repoInfo.conflictTypes.length > 0
          ? repoInfo.conflictTypes
          : conflictPaths.map((path) => ({ path, type: 'other', code: '' }))
      const conflictTypeKeys = {
        content: 'sync.content',
        'both-added': 'sync.bothAdded',
        'both-deleted': 'sync.bothDeleted',
        added: 'sync.added',
        'deleted-modified': 'sync.deletedModified',
        other: 'sync.other',
      }
      const conflictTypeLabel = (type) => {
        const key = conflictTypeKeys[type] ?? 'sync.other'
        const label = t(key)
        return label === key ? t('sync.other') : label
      }
      const visibleConflicts = conflictTypes
        .slice()
        .sort((left, right) => left.path.localeCompare(right.path))
      const mergeInProgress = repoInfo !== null && repoInfo !== undefined && repoInfo.operation === 'merge'
      const hasConflicts = conflictPaths.length > 0

      React.useEffect(() => {
        if (sessionId === undefined || !mergeInProgress) {
          setConflictInfo(null)
          return undefined
        }
        let cancelled = false
        void (async () => {
          try {
            const value = await callApi('conflictInfo', { sessionId })
            if (!cancelled) setConflictInfo(value.conflicts ?? [])
          } catch {
            if (!cancelled) setConflictInfo([])
          }
        })()
        return () => {
          cancelled = true
        }
      }, [sessionId, mergeInProgress, reloadTick])
      const branchLabel = repoInfo === null || repoInfo === undefined
        ? ''
        : repoInfo.detached === true
          ? `${t('chip.detached')} ${(repoInfo.head ?? '').slice(0, 7)}`
          : repoInfo.branch ?? 'HEAD'
      const ahead = repoInfo === null || repoInfo === undefined ? 0 : repoInfo.ahead
      const behind = repoInfo === null || repoInfo === undefined ? 0 : repoInfo.behind
      const aheadBehind = [ahead > 0 ? `↑${ahead}` : '', behind > 0 ? `↓${behind}` : ''].filter((part) => part !== '').join(' ')
      const branchButton = h('button', {
        type: 'button',
        className: 'gdt-btn gdt-branch-btn',
        [CHIP_ATTR]: '1',
        title: t('tab.branchHint'),
        'aria-label': `${t('tab.branch')}: ${branchLabel}`,
        onClick: (event) => {
          openPanel(sessionId, event.currentTarget)
        },
      },
      h(BranchIcon, { size: 12 }),
      h('span', { className: 'gdt-branch-name' }, branchLabel),
      aheadBehind === '' ? null : h('span', { className: 'gdt-summary' }, aheadBehind))

      const scopeButtons = h('div', { className: 'gdt-tabs' },
        h('button', {
          type: 'button',
          className: 'gdt-tab',
          'data-active': scope === 'worktree' ? 'true' : 'false',
          onClick: () => {
            setScope('worktree')
            setBaseSel(null)
            setSelected(null)
          },
        }, t('tab.scope.worktree')),
        h('button', {
          type: 'button',
          className: 'gdt-tab',
          'data-active': scope === 'staged' ? 'true' : 'false',
          onClick: () => {
            setScope('staged')
            setBaseSel(null)
            setSelected(null)
          },
        }, t('tab.scope.staged')),
        h('button', {
          type: 'button',
          className: 'gdt-tab',
          'data-active': scope === 'history' ? 'true' : 'false',
          onClick: () => {
            setScope('history')
            setBaseSel(null)
            setSelected(null)
          },
        }, t('tab.scope.history')),
        h('button', {
          type: 'button',
          className: 'gdt-tab',
          'data-active': scope === 'branch' ? 'true' : 'false',
          onClick: () => {
            setScope('branch')
            setSelected(null)
          },
        }, t('tab.scope.branch')))

      const baseButton = scope === 'branch' && data !== null && data.baseCandidates.length > 0
        ? h('button', {
          type: 'button',
          className: 'gdt-btn gdt-branch-btn',
          'data-dsh-git-dock-base': '1',
          title: t('tab.baseHint'),
          'aria-label': `${t('tab.base')}: ${baseValue}`,
          onClick: (event) => {
            openBasePicker(sessionId, event.currentTarget, data.baseCandidates, baseValue, (name) => {
              setBaseSel(name)
              setSelected(null)
            })
          },
        },
        h(BranchIcon, { size: 12 }),
        h('span', { className: 'gdt-branch-name' }, baseValue === '' ? '—' : baseValue),
        h('span', { className: 'gdt-caret' }, '▾'))
        : null

      const repositoryButton = h('button', {
        type: 'button',
        className: 'gdt-btn gdt-branch-btn',
        'data-gdt-repo-btn': '1',
        title: t('repo.selectHint'),
        'aria-label': `${t('repo.title')}: ${repoInfo === null || repoInfo === undefined ? '' : repoInfo.repoName}`,
        onClick: openRepositoryMenu,
      },
      h('span', { className: 'gdt-model-name' }, repoInfo === null || repoInfo === undefined ? t('repo.title') : (repoInfo.repoName ?? t('repo.title'))),
      h('span', { className: 'gdt-caret' }, '▾'))

      const toolbar = h('div', { className: 'gdt-bar' },
        repositoryButton,
        scopeButtons,
        scope === 'branch' ? branchButton : null,
        baseButton,
        h('span', { className: 'gdt-status-groups' },
          h('span', { className: 'gdt-status-group', title: t('tab.summary') },
            h('span', { className: 'gdt-status-label' }, t('tab.changesLabel')),
            h('span', { className: 'gdt-summary' },
              t('tab.summaryPrefix', { files: files.length }),
              h('span', { className: 'gdt-add' }, `+${additions}`),
              ' ',
              h('span', { className: 'gdt-del' }, `−${deletions}`))),
          commits === '' ? null : h('span', { className: 'gdt-status-group' }, h('span', { className: 'gdt-summary' }, commits)),
          aheadBehind === '' ? null : h('span', { className: 'gdt-status-group', title: t('tab.syncLabel') }, h('span', { className: 'gdt-summary' }, aheadBehind)),
          repoInfo === null || repoInfo === undefined || hasUpstream
            ? null
            : h('span', { className: 'gdt-status-group', title: t('sync.needUpstream') },
              h('span', { className: 'gdt-summary' }, t('sync.noUpstream'))),
          repoInfo === null || repoInfo === undefined || repoInfo.operation === 'none'
            ? null
            : h('span', { className: 'gdt-status-group' }, h('span', { className: 'gdt-summary' }, opName(repoInfo.operation)))),
        h('span', { className: 'gdt-spacer' }),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          title: t('tab.refresh'),
          disabled: status === 'loading' && data !== null,
          onClick: () => {
            void loadChanges()
          },
        }, status === 'loading' && data !== null ? h('span', { className: 'gdt-spinner' }) : h(RefreshIcon, { size: 12 }), t('tab.refresh')),
        scope === 'history'
          ? h('button', {
            type: 'button',
            className: 'gdt-btn',
            title: t('history.compare'),
            onClick: () => setCompareMode((value) => !value),
          }, compareMode ? t('history.title') : t('history.compare'))
          : null,
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          title: t('advanced.title'),
          onClick: (event) => void openAdvanced(event.currentTarget),
        }, t('advanced.title')))

      const statusNodes = []
      if (status === 'error') {
        statusNodes.push(h('div', { key: 'error', className: 'gdt-error', role: 'alert' }, errorText(error)))
      }
      if (status === 'loading' && data === null) {
        statusNodes.push(h('div', { key: 'loading', className: 'gdt-note' }, h('span', { className: 'gdt-spinner' }), ' ', t('tab.loading')))
      }
      if (status !== 'error' && data !== null && files.length === 0) {
        statusNodes.push(h('div', { key: 'empty', className: 'gdt-empty' },
          scope === 'branch' ? t('tab.emptyBranch', { base: data.base ?? '' }) : t('tab.empty')))
      }

      const stagedCount = files.filter((file) => file.staged === true).length
      const worktreeScope = scope === 'worktree' || scope === 'staged'
      /** Partial staging only applies to the index views. */
      const patchDirection = scope === 'staged' ? 'unstage' : 'stage'
      const patchEditable = diff !== null && diff.binary !== true && (scope === 'worktree' || scope === 'staged')
      const patchSelection = patchSelectionPayload()

      const toggleStage = (file) => {
        if (file.staged === true) void unstagePaths([file.path], false)
        else void stagePaths([file.path], false)
      }

      const fileStatusBadges = (file) => {
        const indexLetter = file.indexStatus === undefined
          ? (file.staged === true ? file.status : null)
          : file.indexStatus
        const worktreeLetter = file.worktreeStatus === undefined
          ? (file.unstaged === true ? file.status : null)
          : file.worktreeStatus
        const letters = []
        if (worktreeScope) {
          if (indexLetter !== null && indexLetter !== undefined && indexLetter !== '') letters.push({ letter: indexLetter, kind: 'index' })
          if (worktreeLetter !== null && worktreeLetter !== undefined && worktreeLetter !== '') letters.push({ letter: worktreeLetter, kind: 'worktree' })
          if (letters.length === 0) letters.push({ letter: file.status ?? 'M', kind: 'index' })
        } else {
          letters.push({ letter: file.status ?? 'M', kind: 'index' })
        }
        return h('span', { className: 'gdt-status-pair' }, letters.map((item, position) => h('span', {
          key: `${item.kind}-${position}`,
          className: 'gdt-status',
          'data-status': item.letter,
          'data-kind': item.kind,
          title: t(item.kind === 'index' ? 'stage.indexStatus' : 'stage.worktreeStatus'),
        }, item.letter)))
      }

      const fileRow = (file, index, depth = 0) => {
        const active = selected !== null && selected.path === file.path
        const counts = file.binary === true
          ? h('span', null, 'bin')
          : h(React.Fragment, null,
            h('span', { className: 'gdt-add' }, `+${file.additions ?? '?'}`),
            h('span', { className: 'gdt-del' }, `−${file.deletions ?? '?'}`))
        const label = file.origPath === null || file.origPath === undefined ? file.path : `${file.origPath} → ${file.path}`
        return h('div', {
          key: file.path,
          className: 'gdt-file',
          'data-active': active ? 'true' : 'false',
          role: 'button',
          tabIndex: 0,
          style: depth > 0 ? { paddingLeft: `${6 + depth * 12}px` } : undefined,
          title: `${label} · ${t('preview.dblclick')}`,
          onClick: () => pickFile(file),
          onDoubleClick: () => {
            openDiffPreview(
              sessionId,
              scope,
              scope === 'branch' ? baseValue : null,
              visibleFiles.map((entry) => ({ path: entry.path, status: entry.status, untracked: entry.status === '?' })),
              index,
            )
          },
          onContextMenu: (event) => openFileContextMenu(event, file),
          onKeyDown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              pickFile(file)
            }
          },
        },
        worktreeScope
          ? h('input', {
            type: 'checkbox',
            className: 'gct-check',
            checked: file.staged === true,
            title: t('stage.checkbox'),
            'aria-label': t('stage.checkbox'),
            onClick: (event) => event.stopPropagation(),
            onChange: () => toggleStage(file),
          })
          : null,
        fileStatusBadges(file),
        h('span', { className: 'gdt-path' }, file.path),
        h('span', { className: 'gdt-counts' }, counts),
        h('span', { className: 'gdt-row-actions' },
          worktreeScope
            ? h('button', {
              type: 'button',
              className: 'gdt-btn',
              title: t('discard.action'),
              'aria-label': t('discard.action'),
              onClick: (event) => {
                event.stopPropagation()
                setDiscardTarget([file.path])
              },
            }, t('discard.action'))
            : null))
      }

      const treeRows = (() => {
        if (fileView !== 'tree' || visibleFiles.length === 0) return null
        const root = { children: new Map() }
        for (const file of visibleFiles) {
          const parts = file.path.split('/')
          let node = root
          for (let partIndex = 0; partIndex < parts.length - 1; partIndex += 1) {
            const name = parts[partIndex]
            if (node.children.has(name) !== true) node.children.set(name, { name, dir: true, children: new Map() })
            node = node.children.get(name)
          }
          const leaf = parts[parts.length - 1]
          node.children.set(`\u0000${leaf}`, { name: leaf, file })
        }
        const rows = []
        const walk = (node, depth, prefix) => {
          for (const child of node.children.values()) {
            const full = prefix === '' ? child.name : `${prefix}/${child.name}`
            if (child.dir === true) {
              const open = expandedDirs[full] !== false
              rows.push({ type: 'dir', path: full, name: child.name, depth, open })
              if (open) walk(child, depth + 1, full)
            } else {
              rows.push({ type: 'file', file: child.file, depth })
            }
          }
        }
        walk(root, 0, '')
        return rows
      })()
      const listRows = treeRows === null
        ? visibleFiles.map((file) => ({ type: 'file', file, depth: 0 }))
        : treeRows
      const FILE_ROW_HEIGHT = 28
      const virtualized = listRows.length > 80
      const firstRow = virtualized ? Math.max(0, Math.floor(fileScrollTop / FILE_ROW_HEIGHT) - 6) : 0
      const lastRow = virtualized ? Math.min(listRows.length, firstRow + 40) : listRows.length
      const rowNodes = listRows.slice(firstRow, lastRow).map((row) => {
        if (row.type === 'dir') {
          return h('div', {
            key: `dir:${row.path}`,
            className: 'gdt-dir',
            role: 'button',
            tabIndex: 0,
            style: { paddingLeft: `${6 + row.depth * 12}px` },
            onClick: () => setExpandedDirs((previous) => Object.assign({}, previous, { [row.path]: previous[row.path] === false })),
            onKeyDown: (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              setExpandedDirs((previous) => Object.assign({}, previous, { [row.path]: previous[row.path] === false }))
            },
          },
          h('span', { className: 'gdt-dir-caret' }, row.open ? '▾' : '▸'),
          h('span', { className: 'gdt-path' }, row.name))
        }
        return fileRow(row.file, visibleFiles.indexOf(row.file), row.depth)
      })

      const fileList = visibleFiles.length === 0 ? null : h('div', {
        className: 'gdt-files',
        onScroll: (event) => {
          if (virtualized) setFileScrollTop(event.currentTarget.scrollTop)
        },
      },
      h('div', { className: 'gct-file-head' },
        h('span', { className: 'gdt-summary' }, worktreeScope
          ? t('commit.staged', { n: stagedCount })
          : t('tab.summaryPrefix', { files: files.length })),
        h('span', { className: 'gdt-spacer' }),
        h('button', { type: 'button', className: 'gdt-btn', 'data-active': fileView === 'tree' ? 'true' : 'false', onClick: () => setFileView('tree') }, t('view.tree')),
        h('button', { type: 'button', className: 'gdt-btn', 'data-active': fileView === 'list' ? 'true' : 'false', onClick: () => setFileView('list') }, t('view.list')),
        worktreeScope
          ? h(React.Fragment, null,
            h('button', { type: 'button', className: 'gdt-btn', onClick: () => void stagePaths([], true) }, t('stage.all')),
            h('button', { type: 'button', className: 'gdt-btn', onClick: () => void unstagePaths([], true) }, t('unstage.all')))
          : null),
      virtualized ? h('div', { key: 'top-spacer', style: { height: `${firstRow * FILE_ROW_HEIGHT}px` } }) : null,
      ...rowNodes,
      virtualized ? h('div', { key: 'bottom-spacer', style: { height: `${Math.max(0, (listRows.length - lastRow) * FILE_ROW_HEIGHT)}px` } }) : null)

      const configRow = (label, node) => h('label', { className: 'gct-config-row' },
        h('span', { className: 'gct-config-label' }, label),
        node)

      const configPanel = showConfig && configForm !== null ? h('div', { className: 'gct-config' },
        h('div', { className: 'gct-config-title' }, t('commit.configTitle')),
        configRow(t('commit.types'), h('input', {
          className: 'gdt-input',
          value: configForm.types,
          spellCheck: false,
          onChange: (event) => setConfigForm(Object.assign({}, configForm, { types: event.target.value })),
        })),
        h('div', { className: 'gct-config-row' },
          h('span', { className: 'gct-config-label' }, t('commit.scopeRequired')),
          h('input', {
            type: 'checkbox',
            className: 'gct-check',
            checked: configForm.scopeRequired,
            onChange: (event) => setConfigForm(Object.assign({}, configForm, { scopeRequired: event.target.checked })),
          }),
          h('span', { className: 'gdt-spacer' }),
          h('span', { className: 'gct-config-label' }, t('commit.language')),
          h('select', {
            className: 'gdt-select',
            value: configForm.language,
            'aria-label': t('commit.language'),
            onChange: (event) => setConfigForm(Object.assign({}, configForm, { language: event.target.value })),
          },
          h('option', { value: 'zh' }, t('commit.lang.zh')),
          h('option', { value: 'en' }, t('commit.lang.en')))),
        configRow(t('commit.maxLength'), h('input', {
          className: 'gdt-input',
          type: 'number',
          min: 20,
          max: 300,
          value: configForm.maxLength,
          onChange: (event) => setConfigForm(Object.assign({}, configForm, { maxLength: event.target.value })),
        })),
        configRow(t('commit.totalMaxLength'), h('input', {
          className: 'gdt-input',
          type: 'number',
          min: 100,
          max: 5000,
          value: configForm.totalMaxLength,
          onChange: (event) => setConfigForm(Object.assign({}, configForm, { totalMaxLength: event.target.value })),
        })),
        configRow(t('commit.vague'), h('input', {
          className: 'gdt-input',
          value: configForm.vague,
          spellCheck: false,
          onChange: (event) => setConfigForm(Object.assign({}, configForm, { vague: event.target.value })),
        })),
        configError === null ? null : h('div', { className: 'gdt-error', role: 'alert' }, errorText(configError)),
        h('div', { className: 'gct-actions' },
          h('button', { type: 'button', className: 'gdt-btn', disabled: configBusy, onClick: () => void saveConvention(true) }, t('commit.reset')),
          h('button', { type: 'button', className: 'gdt-btn', disabled: configBusy, onClick: () => setShowConfig(false) }, t('panel.cancel')),
          h('button', { type: 'button', className: 'gdt-btn', disabled: configBusy, onClick: () => void saveConvention(false) },
            configBusy ? t('sync.busy') : t('commit.save')))) : null

      const draftSummaryPanel = draftSummary === null ? null : h('div', { className: 'gct-draft-summary' },
        h('div', { className: 'gct-config-title' }, t('commit.summaryTitle', {
          scope: draftSummary.scope === 'staged' ? t('commit.summaryStaged') : t('commit.summaryWorktree'),
          n: draftSummary.files.length,
        })),
        draftSummary.scope === 'staged' ? null : h('div', { className: 'gdt-summary' }, t('commit.summaryFallback')),
        draftSummary.files.length === 0
          ? h('div', { className: 'gdt-summary' }, t('commit.summaryEmpty'))
          : h('div', { className: 'gct-draft-files' }, draftSummary.files.map((file) => h('div', { key: file.path, className: 'gct-config-row' },
            h('span', { className: 'gdt-path', title: file.path }, file.path),
            h('span', { className: 'gdt-summary', title: t('sync.typeLabel') }, `${file.status}${file.additions === null ? '' : ` +${file.additions}`}${file.deletions === null ? '' : ` −${file.deletions}`}`)))),
        h('div', { className: 'gdt-summary' }, t('commit.summaryHint')))

      const commitBar = worktreeScope
        ? (configPanel !== null ? configPanel : h('div', { className: 'gct-commit' },
          h('textarea', {
            className: 'gct-message',
            rows: 3,
            value: message,
            placeholder: t('commit.messagePlaceholder'),
            'aria-label': t('commit.messagePlaceholder'),
            ref: messageRef,
            onChange: (event) => {
              if (historyMenu !== null) setHistoryMenu(null)
              setMessage(event.target.value)
            },
            onBlur: () => {
              if (historyMenu !== null) setHistoryMenu(null)
            },
            onKeyDown: (event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault()
                void commitNow(amend)
                return
              }
              if (historyMenu !== null) {
                if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  moveMessageHistory(1)
                } else if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  moveMessageHistory(-1)
                } else if (event.key === 'Enter') {
                  event.preventDefault()
                  closeMessageHistory(false)
                } else if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  closeMessageHistory(true)
                }
                return
              }
              // Opening on ArrowUp only when the caret sits at the very start
              // keeps normal multi-line editing intact.
              if (event.key === 'ArrowUp'
                && event.currentTarget.selectionStart === 0
                && event.currentTarget.selectionEnd === 0) {
                event.preventDefault()
                openMessageHistory()
              }
            },
          }),
          h('div', { className: 'gct-commit-row' },
            h('button', {
              type: 'button',
              className: 'gdt-btn gdt-branch-btn gdt-model-btn',
              'data-dsh-git-dock-model': '1',
              title: t('commit.modelHint'),
              disabled: commitBusy,
              onClick: openCommitModelPicker,
            },
            h('span', { className: 'gdt-model-name' }, modelSelectionLabel),
            h('span', { className: 'gdt-caret' }, '▾')),
            h('button', {
              type: 'button',
              className: 'gdt-btn',
              disabled: aiBusy || commitBusy,
              title: t('commit.aiHint'),
              onClick: () => void draftMessage(),
            }, aiBusy ? t('commit.aiBusy') : t('commit.ai')),
            h('label', { className: 'gct-amend' },
              h('input', { type: 'checkbox', checked: amend, onChange: (event) => setAmend(event.target.checked) }),
              t('commit.amend')),
            h('span', {
              className: 'gdt-summary',
              style: message.length > commitLimit ? { color: 'var(--dsw-alias-state-error-primary)' } : undefined,
            }, t('commit.charCount', { n: message.length, max: commitLimit })),
            h('button', {
              type: 'button',
              className: 'gdt-btn',
              disabled: commitBusy,
              title: t('commit.configTitle'),
              onClick: () => void openConventionConfig(),
            }, t('commit.config')),
            h('span', { className: 'gdt-spacer' }),
            h('button', {
              type: 'button',
              className: 'gdt-btn',
              style: { background: 'var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary))', color: 'var(--dsw-alias-label-primary-foreground,#fff)' },
              disabled: commitBusy || message.trim() === '' || message.length > commitLimit || (stagedCount === 0 && amend !== true),
              onClick: () => void commitNow(amend),
            }, commitBusy ? t('commit.busy') : t('commit.submit'))),
          commitHint === null ? null : h('div', { className: 'gdt-summary', style: { fontSize: '11px' } }, t('commit.conventionHint', { summary: commitHint })),
          draftSummaryPanel))
        : null

      const syncStateLabel = (phase) => {
        if (phase === null || phase === undefined) return t('sync.state.skipped')
        const key = `sync.state.${phase.status}`
        const label = t(key)
        return label === key ? phase.status : label
      }

      const toggleSyncLog = async () => {
        const next = !syncLogOpen
        setSyncLogOpen(next)
        if (!next) return
        try {
          const value = await callApi('syncLog', { sessionId })
          setSyncLog(value.entries ?? [])
        } catch {
          setSyncLog([])
        }
      }

      const remoteBar = worktreeScope ? h('div', { className: 'gct-remote' },
        branchButton,
        h('span', { className: 'gdt-spacer' }),
        mergeInProgress
          ? null
          : h('button', {
            type: 'button',
            className: 'gdt-btn',
            'data-dsh-git-dock-merge': '1',
            disabled: remoteBusy !== null,
            title: t('merge.button'),
            onClick: (event) => openMergePicker(sessionId, event.currentTarget, repoInfo),
          }, t('merge.button')),
        hasConflicts
          ? h('button', {
            type: 'button',
            className: 'gdt-btn gdt-ai-btn',
            title: t('ai.hint'),
            disabled: remoteBusy !== null || aiConflictBusy,
            onClick: () => void sendConflictsToAgent(),
          }, aiConflictBusy ? t('ai.sending') : t('ai.title'))
          : null,
        hasConflicts
          ? h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: remoteBusy !== null,
            onClick: () => void copyConflictList(conflictPaths),
          }, t('sync.copyConflicts'))
          : null,
        mergeInProgress
          ? h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: mergeBusy !== null,
            onClick: () => setAbortConfirm(true),
          }, mergeBusy === 'abort' ? t('merge.aborting') : t('merge.abort'))
          : null,
        mergeInProgress
          ? h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: mergeBusy !== null || conflictPaths.length > 0,
            title: conflictPaths.length > 0 ? t('merge.openTitle', { n: conflictPaths.length }) : t('merge.complete'),
            onClick: () => void completeMergeNow(),
          }, mergeBusy === 'complete' ? t('merge.completing') : t('merge.complete'))
          : null,
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          disabled: remoteBusy !== null || !hasUpstream,
          title: hasUpstream ? t('sync.sync') : t('sync.needUpstream'),
          onClick: () => void remoteAction('sync'),
        },
        syncPhase !== null ? syncPhaseLabel() : (remoteBusy === 'sync' ? t('sync.busy') : t('sync.sync'))),
        hasConflicts && syncDismissed
          ? h('button', {
            type: 'button',
            className: 'gdt-badge',
            title: t('sync.badgeHint', { n: conflictPaths.length }),
            onClick: () => {
              setSyncDismissed(false)
              setNotice(null)
            },
          }, String(conflictPaths.length))
          : null,
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-gdt-repo-btn': '1',
          'data-active': repoMenu !== null && repoMenu.mode === 'more' ? 'true' : 'false',
          title: t('more.title'),
          onClick: openMoreMenu,
        }, t('more.label'))) : null

      const conflictSection = repoInfo === null || repoInfo === undefined || (!hasConflicts && !mergeInProgress) ? null : h('div', { className: 'gct-merge' },        h('div', { className: 'gct-config-title' }, hasConflicts
          ? t('merge.openTitle', { n: conflictTypes.length })
          : t('merge.noConflicts')),
        hasConflicts
          ? ((conflictInfo ?? visibleConflicts).length === 0
            ? h('div', { className: 'gdt-note' }, t('panel.empty'))
            : h('div', { className: 'gct-conflict-list' }, (conflictInfo ?? visibleConflicts).map((item) => conflictRow(item))))
          : null,
        abortConfirm && mergeInProgress
          ? h('div', { className: 'gdt-note' },
            h('span', null, t('merge.abortConfirm')),
            h('span', { className: 'gdt-spacer' }),
            h('button', { type: 'button', className: 'gdt-btn', onClick: () => setAbortConfirm(false) }, t('panel.cancel')),
            h('button', {
              type: 'button',
              className: 'gdt-btn',
              disabled: mergeBusy !== null,
              onClick: () => {
                setAbortConfirm(false)
                void abortMergeNow()
              },
            }, t('merge.abortYes')))
          : null,
        mergeError === null ? null : h('div', { className: 'gdt-error', role: 'alert' }, errorText(mergeError)))

      const syncPullStatus = syncReport === null || syncReport.pull === undefined ? null : syncReport.pull.status
      const syncPushStatus = syncReport === null || syncReport.push === undefined ? null : syncReport.push.status
      const syncConflictList = (conflicts) => h('div', null, (conflicts ?? []).map((item) => h('div', { key: item.path, className: 'gct-config-row' },
        h('button', {
          type: 'button',
          className: 'gdt-path gdt-link',
          title: item.path,
          onClick: () => openConflictFile(item.path),
        }, item.path),
        h('span', { className: 'gdt-summary' }, conflictTypeLabel(item.type)))))
      const pullConflictBanner = syncReport === null || syncDismissed || syncPullStatus !== 'conflict' || !hasConflicts
        ? null
        : h('div', {
          key: 'sync-pull-conflict',
          className: 'gdt-sync-banner',
          role: 'alert',
          style: { borderColor: 'var(--dsw-alias-state-warn-primary)' },
        },
        h('div', { className: 'gdt-sync-title', style: { color: 'var(--dsw-alias-state-warn-primary)' } },
          `↓ ${t('sync.pullConflictTitle')}`),
        h('div', { className: 'gdt-summary' }, t('sync.pullConflictHint')),
        syncConflictList(syncReport.pull.conflicts),
        h('div', { className: 'gct-actions' },
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: conflictPaths.length === 0,
            onClick: () => void copyConflictList(conflictPaths),
          }, t('sync.copyConflicts')),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: syncPhase !== null || hasConflicts,
            onClick: () => void retrySyncPush(),
          }, t('sync.retryPush')),
          h('button', { type: 'button', className: 'gdt-btn', onClick: () => setSyncDismissed(true) }, t('sync.later'))))
      const pushConflictBanner = syncReport === null || syncDismissed || syncPushStatus !== 'rejected'
        ? null
        : h('div', {
          key: 'sync-push-conflict',
          className: 'gdt-sync-banner',
          role: 'alert',
          style: { borderColor: 'var(--dsw-alias-state-error-primary)' },
        },
        h('div', { className: 'gdt-sync-title', style: { color: 'var(--dsw-alias-state-error-primary)' } },
          `↑ ${t('sync.pushConflictTitle')}`),
        h('div', { className: 'gdt-summary' }, t('sync.pushConflictHint')),
        syncReport.push !== undefined && typeof syncReport.push.message === 'string' && syncReport.push.message !== ''
          ? h('div', { className: 'gdt-summary' }, t('sync.pushRejected', { message: syncReport.push.message }))
          : null,
        h('div', { className: 'gct-actions' },
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: syncPhase !== null,
            onClick: () => void retrySyncPush(),
          }, t('sync.retryPush')),
          h('button', { type: 'button', className: 'gdt-btn', onClick: () => setSyncDismissed(true) }, t('sync.later'))))
      const pushBlockedBanner = syncReport === null || syncDismissed || (syncPushStatus !== 'blocked' && syncPushStatus !== 'no-upstream')
        ? null
        : h('div', {
          key: 'sync-push-blocked',
          className: 'gdt-sync-banner',
          role: 'alert',
          style: { borderColor: 'var(--dsw-alias-state-error-primary)' },
        },
        h('div', { className: 'gdt-sync-title', style: { color: 'var(--dsw-alias-state-error-primary)' } },
          `↑ ${syncReport.push.reason === 'no-upstream' ? t('sync.state.no-upstream') : t('sync.blockedConflicts')}`),
        hasConflicts ? syncConflictList(conflictTypes) : null,
        h('div', { className: 'gct-actions' },
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: syncPhase !== null || hasConflicts,
            onClick: () => void retrySyncPush(),
          }, t('sync.retryPush')),
          h('button', { type: 'button', className: 'gdt-btn', onClick: () => setSyncDismissed(true) }, t('sync.later'))))
      const syncDetails = !syncLogOpen ? null : h('div', { className: 'gct-merge' },
        h('div', { className: 'gct-config-title' }, t('sync.detailsTitle')),
        syncLog === null
          ? h('div', { className: 'gdt-note' }, t('panel.loading'))
          : syncLog.length === 0
            ? h('div', { className: 'gdt-note' }, t('sync.noLog'))
            : h('div', null, syncLog.map((entry, index) => h('div', { key: `${entry.at}-${index}`, className: 'gct-config-row' },
              h('span', { className: 'gdt-summary' }, `${t('sync.pull')}: ${syncStateLabel(entry.pull)}`),
              h('span', { className: 'gdt-summary' }, `${t('sync.push')}: ${syncStateLabel(entry.push)}`),
              h('span', { className: 'gdt-summary' }, String(entry.at).replace('T', ' ').slice(0, 19)),
              h('span', { className: 'gdt-summary' }, t('sync.typeLabel') + ' ' + String(
                ((entry.pull?.conflicts?.length ?? 0) + (entry.push?.conflicts?.length ?? 0)),
              ))))))

      const banners = [
        actionError === null ? null : h('div', { key: 'action-error', className: 'gdt-error', role: 'alert' }, errorText(actionError)),
        notice === null ? null : h('div', { key: 'notice', className: 'gdt-note' }, notice),
        undoDiscard === null ? null : h('div', { key: 'undo-discard', className: 'gdt-note' },
          h('span', null, t('discard.undoHint', { n: undoDiscard.count })),
          h('span', { className: 'gdt-spacer' }),
          h('button', { type: 'button', className: 'gdt-btn', onClick: () => void undoLastDiscard() }, t('discard.undo'))),
        pullConflictBanner,
        pushConflictBanner,
        pushBlockedBanner,
        repoInfo !== null && repoInfo !== undefined && repoInfo.operation !== 'none' && repoInfo.operation !== 'merge'
          ? h('div', { key: 'operation', className: 'gdt-note' }, t('panel.operation', { op: opName(repoInfo.operation) }))
          : null,
        discardTarget === null ? null : h('div', { key: 'discard', className: 'gdt-error', role: 'alert' },
          h('div', null, t('discard.confirm', { n: discardTarget.length })),
          h('div', { className: 'gct-actions' },
            h('button', { type: 'button', className: 'gdt-btn', onClick: () => setDiscardTarget(null) }, t('panel.cancel')),
            h('button', { type: 'button', className: 'gdt-btn', onClick: () => void discardPaths() }, t('discard.confirmYes')))),
      ].filter((node) => node !== null)

      const modelMenuPopup = modelMenu === null ? null : (() => {
        const flat = []
        for (const provider of modelOptions?.providers ?? []) {
          for (const model of provider.models ?? []) {
            flat.push({ provider: provider.provider, model: model.model, name: model.name ?? model.model, providerName: provider.name ?? provider.provider })
          }
        }
        const active = modelChoice !== null
          ? modelChoice
          : modelOptions !== null && modelOptions.current !== null && modelOptions.current !== undefined
            ? modelOptions.current
            : null
        const activeEffort = active === null ? null : active.reasoningEffort ?? null
        const activeModelName = active === null
          ? t('commit.modelBusy')
          : (flat.find((entry) => entry.provider === active.provider && entry.model === active.model)?.name ?? active.model)
        const activeEffortName = activeEffort === null
          ? t('commit.effortAuto')
          : (modelMenuEfforts.find((effort) => effort.id === activeEffort)?.name ?? activeEffort)

        const rootRow = (key, label, value, kind) => h('div', {
          key,
          className: 'gdt-mp-row',
          role: 'button',
          tabIndex: 0,
          'aria-haspopup': 'listbox',
          'data-active': modelSubmenu !== null && modelSubmenu.kind === kind ? 'true' : 'false',
          onClick: (event) => openModelSubmenu(kind, event),
        },
        h('span', { className: 'gdt-mp-label' }, label),
        h('span', { className: 'gdt-mp-value' },
          h('span', { className: 'gdt-mp-text' }, value),
          h('span', { className: 'gdt-mp-caret' }, '›')))

        const childRow = (key, label, selected, onPick, sub) => h('div', {
          key,
          className: 'gdt-popup-row',
          role: 'button',
          tabIndex: 0,
          'data-active': selected ? 'true' : 'false',
          onClick: onPick,
        },
        h('span', { className: 'gdt-mp-label' }, label),
        sub === undefined || sub === '' ? null : h('span', { className: 'gdt-popup-sub' }, sub),
        selected ? h('span', { className: 'gdt-mp-check' }, '✓') : null)

        const root = h('div', {
          ref: modelMenuRef,
          className: 'gdt-popup',
          style: { left: `${modelMenu.left}px`, top: `${modelMenu.top}px`, width: '260px', maxHeight: 'min(320px,80vh)' },
        },
        h('div', { className: 'gdt-popup-body' },
          rootRow('model', t('commit.modelTitle'), activeModelName, 'models'),
          rootRow('effort', t('commit.effort'), activeEffortName, 'efforts'),
          h('div', { className: 'gdt-popup-sep' }),
          h('button', { type: 'button', className: 'gdt-btn', onClick: closeModelMenu }, t('panel.cancel'))))

        const submenu = modelSubmenu === null ? null : (() => {
          const body = modelSubmenu.kind === 'models'
            ? [
              childRow('follow', t('commit.modelFollow'), modelChoice === null, () => applyModelFromMenu(null, null, null), modelOptions?.current?.model ?? ''),
              modelOptions === null
                ? h('div', { key: 'loading', className: 'gdt-note' }, `${t('panel.loading')} `,
                  h('button', { type: 'button', className: 'gdt-btn', onClick: () => void reloadModelOptions() }, t('tab.refresh')))
                : flat.length === 0
                  ? h('div', { key: 'empty', className: 'gdt-note' }, `${t('commit.modelUnavailable')} `,
                    h('button', { type: 'button', className: 'gdt-btn', onClick: () => void reloadModelOptions() }, t('tab.refresh')))
                  : flat.map((entry) => childRow(
                    `${entry.provider}/${entry.model}`,
                    entry.name,
                    active !== null && active.provider === entry.provider && active.model === entry.model,
                    () => applyModelFromMenu(entry.provider, entry.model, entry.provider === active?.provider && entry.model === active?.model ? activeEffort : null),
                    entry.providerName,
                  )),
            ]
            : [
              childRow('effort-auto', t('commit.effortAuto'), activeEffort === null, () => {
                if (active === null) return
                applyModelFromMenu(active.provider, active.model, null)
              }),
              ...modelMenuEfforts.map((effort) => childRow(`effort-${effort.id}`, effort.name, activeEffort === effort.id, () => {
                if (active === null) return
                applyModelFromMenu(active.provider, active.model, effort.id)
              })),
            ]
          return h('div', {
            ref: modelSubmenuRef,
            className: 'gdt-popup',
            style: { left: `${modelSubmenu.left}px`, top: `${modelSubmenu.top}px`, width: '280px', maxHeight: 'min(320px,80vh)' },
          },
          h('div', { className: 'gdt-popup-body' },
            h('div', { className: 'gdt-popup-title' }, modelSubmenu.kind === 'models' ? t('commit.modelTitle') : t('commit.effort')),
            body))
        })()

        return h(React.Fragment, null, root, submenu)
      })()

      /**
       * One row of the toolbar's More menu: a leading glyph, a label, and an
       * optional right-aligned hint. Disabled rows keep their hint visible so
       * the reason (for example "set an upstream first") stays readable.
       */
      const moreActionRow = (options) => {
        const disabled = options.disabled === true
        const pick = () => {
          if (disabled) return
          options.onPick()
        }
        return h('div', {
          key: options.key,
          className: 'gdt-popup-row',
          role: 'button',
          tabIndex: disabled ? -1 : 0,
          'data-active': options.active === true ? 'true' : 'false',
          'data-disabled': disabled ? 'true' : 'false',
          'aria-disabled': disabled ? 'true' : 'false',
          title: options.title ?? options.label,
          onClick: pick,
          onKeyDown: (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            pick()
          },
        },
        h('span', { className: 'gdt-popup-icon', 'aria-hidden': 'true' }, options.icon),
        h('span', { className: 'gdt-popup-label' }, options.label),
        options.hint === undefined || options.hint === '' ? null : h('span', { className: 'gdt-popup-hint' }, options.hint))
      }

      /** Repository panel: discovered repositories, registered extras, and manual add. */
      const repoPathKey = (value) => String(value ?? '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()
      const scanList = repoScan === null ? [] : repoScan.repositories ?? []
      const scannedPaths = new Set(scanList.map((repo) => repoPathKey(repo.path)))
      const registeredByPath = new Map((repositoryEntries ?? []).map((entry) => [repoPathKey(entry.path), entry]))
      const extraRegistered = (repositoryEntries ?? []).filter((entry) => !scannedPaths.has(repoPathKey(entry.path)))
      const repositoryPanel = h('div', { className: 'gdt-popup-body gdt-repo-panel' },
        h('div', { className: 'gdt-scan-head' },
          h('span', { className: 'gdt-popup-title' }, t('repo.title')),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: repoScanBusy,
            title: t('repo.scanRefresh'),
            onClick: () => void loadRepositoryScan(true),
          }, repoScanBusy ? h('span', { className: 'gdt-spinner' }) : h(RefreshIcon, { size: 12 }), t('tab.refresh'))),
        h('div', { className: 'gdt-scan-meta', title: repoScan === null ? undefined : repoScan.root },
          h('span', { className: 'gdt-scan-root' },
            t('repo.scanRoot') + ': ' + (repoScan === null ? t('repo.scanRootPending') : repoScan.root)),
          repoScan === null
            ? null
            : h('span', { className: 'gdt-scan-count' },
              t('repo.scanSummary', { n: scanList.length, depth: repoScan.config.maxDepth, ms: repoScan.elapsedMs ?? 0 }),
              repoScan.cache !== null && repoScan.cache !== undefined && repoScan.cache.hit === true ? ' · ' + t('repo.scanCached') : '',
              Array.isArray(repoScan.denied) && repoScan.denied.length > 0 ? ' · ' + t('repo.scanDenied', { n: repoScan.denied.length }) : '')),
        repoScanError !== null
          ? h('div', { className: 'gdt-error', role: 'alert' }, errorText(repoScanError))
          : repoScanBusy && repoScan === null
            ? h('div', { className: 'gdt-scan-status' }, h('span', { className: 'gdt-spinner' }), h('span', null, t('repo.scanning')))
            : repoScan === null
              ? h('div', { className: 'gdt-note' }, t('panel.loading'))
              : scanList.length === 0 && extraRegistered.length === 0
                ? h('div', { className: 'gdt-adv-empty gdt-scan-empty' },
                  h('div', { className: 'gdt-scan-empty-title' }, t('repo.scanEmpty')),
                  h('div', { className: 'gdt-scan-empty-hint' }, t('repo.scanEmptyHint', { depth: repoScan.config.maxDepth })))
                : h('div', { className: 'gdt-scan-list' },
                  scanList.map((repo) => {
                    const registered = registeredByPath.get(repoPathKey(repo.path))
                    return h('div', {
                      key: repo.path,
                      className: 'gdt-popup-row gdt-scan-row',
                      role: 'button',
                      tabIndex: 0,
                      'data-active': repo.active === true ? 'true' : 'false',
                      title: repo.path,
                      onClick: () => void openScannedRepository(repo),
                      onKeyDown: (event) => {
                        if (event.key !== 'Enter' && event.key !== ' ') return
                        event.preventDefault()
                        void openScannedRepository(repo)
                      },
                    },
                    h('span', { className: 'gdt-scan-name' }, repo.name),
                    h('span', { className: 'gdt-scan-rel' }, repo.relative === '.' ? t('repo.scanRootRepo') : repo.relative),
                    typeof repo.branch === 'string' && repo.branch !== ''
                      ? h('span', { className: 'gdt-scan-branch', title: t('repo.branch') + ': ' + repo.branch }, h(BranchIcon, { size: 11 }), repo.branch)
                      : null,
                    repo.active === true ? h('span', { className: 'gdt-scan-check', 'aria-label': t('repo.active') }, '✓') : null,
                    registered === undefined
                      ? null
                      : h('button', {
                        type: 'button',
                        className: 'gdt-btn gdt-scan-remove',
                        title: t('repo.remove'),
                        onClick: (event) => {
                          event.stopPropagation()
                          void removeRepositoryEntry(registered)
                        },
                      }, '×'))
                  }),
                  extraRegistered.length === 0
                    ? null
                    : h('div', { className: 'gdt-scan-extra' },
                      h('div', { className: 'gdt-scan-extra-title' }, t('repo.registeredOutside')),
                      extraRegistered.map((entry) => h('div', {
                        key: entry.id,
                        className: 'gdt-popup-row gdt-scan-row',
                        role: 'button',
                        tabIndex: 0,
                        'data-active': entry.active === true ? 'true' : 'false',
                        title: entry.path,
                        onClick: () => void selectRepositoryEntry(entry),
                        onKeyDown: (event) => {
                          if (event.key !== 'Enter' && event.key !== ' ') return
                          event.preventDefault()
                          void selectRepositoryEntry(entry)
                        },
                      },
                      h('span', { className: 'gdt-scan-name' }, entry.name),
                      h('span', { className: 'gdt-scan-rel' }, entry.path),
                      entry.active === true ? h('span', { className: 'gdt-scan-check', 'aria-label': t('repo.active') }, '✓') : null,
                      h('button', {
                        type: 'button',
                        className: 'gdt-btn gdt-scan-remove',
                        title: t('repo.remove'),
                        onClick: (event) => {
                          event.stopPropagation()
                          void removeRepositoryEntry(entry)
                        },
                      }, '×'))))),
        h('div', { className: 'gdt-popup-sep' }),
        h('div', {
          className: 'gdt-popup-row',
          role: 'button',
          tabIndex: 0,
          onClick: () => void useSessionRepository(),
          onKeyDown: (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            void useSessionRepository()
          },
        }, t('repo.session')),
        h('div', { className: 'gdt-popup-add' },
          h('input', {
            className: 'gdt-input',
            placeholder: t('repo.addPlaceholder'),
            value: repoInput,
            spellCheck: false,
            onChange: (event) => setRepoInput(event.target.value),
            onKeyDown: (event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              void addRepositoryPath()
            },
          }),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: repoBusy || repoInput.trim() === '',
            onClick: () => void addRepositoryPath(),
          }, t('repo.add'))),
        repoError === null ? null : h('div', { className: 'gdt-error' }, errorText(repoError)))


      /** One button in the Advanced Git grid. */
      const advButton = (options) => h('button', {
        key: options.key,
        type: 'button',
        className: 'gdt-btn gdt-adv-btn',
        'data-tone': options.tone,
        disabled: options.disabled === true,
        title: options.title ?? options.label,
        onClick: options.onClick,
      }, options.label)

      /** Stash rows: message and short sha on top, actions underneath. */
      const stashRows = (stashEntries ?? []).length === 0
        ? h('div', { className: 'gdt-adv-empty' }, t('advanced.emptyStash'))
        : h('div', { className: 'gdt-adv-list' },
          (stashEntries ?? []).map((entry) => h('div', { key: entry.ref, className: 'gdt-adv-item' },
            h('div', { className: 'gdt-adv-item-head' },
              h('span', { className: 'gdt-adv-item-title', title: entry.message || entry.ref }, entry.message || entry.ref),
              h('span', { className: 'gdt-adv-item-meta' }, entry.commit.slice(0, 8))),
            h('div', { className: 'gdt-adv-item-actions' },
              h('button', { type: 'button', className: 'gdt-btn', disabled: actionBusy !== null, onClick: () => void stashApplyOp(entry, false) }, t('stash.apply')),
              h('button', { type: 'button', className: 'gdt-btn', disabled: actionBusy !== null, onClick: () => void stashApplyOp(entry, true) }, t('stash.pop')),
              h('button', { type: 'button', className: 'gdt-btn', 'data-tone': 'danger', disabled: actionBusy !== null, onClick: () => void stashDropOp(entry) }, t('stash.drop'))))))

      /** Tag rows: name and short sha with one delete action. */
      const tagRows = (tagList ?? []).length === 0
        ? h('div', { className: 'gdt-adv-empty' }, t('advanced.emptyTags'))
        : h('div', { className: 'gdt-adv-list' },
          (tagList ?? []).map((tag) => h('div', { key: tag.name, className: 'gdt-adv-item gdt-adv-item-row' },
            h('div', { className: 'gdt-adv-item-head' },
              h('span', { className: 'gdt-adv-item-title', title: tag.name }, tag.name),
              h('span', { className: 'gdt-adv-item-meta' }, tag.commit.slice(0, 8))),
            h('div', { className: 'gdt-adv-item-actions' },
              h('button', { type: 'button', className: 'gdt-btn', 'data-tone': 'danger', disabled: actionBusy !== null, onClick: () => void tagDeleteOp(tag) }, t('tag.delete'))))))

      /** In-panel "delete branch" view rendered inside the Advanced Git popup. */
      const branchDeletePanel = branchDelete === null ? null : (() => {
        const view = branchDelete
        const facts = view.preview
        const query = view.query.trim().toLowerCase()
        const currentName = repoInfo === null || repoInfo === undefined ? null : repoInfo.branch
        const rows = (view.branches ?? []).filter((branch) => query === '' || branch.name.toLowerCase().includes(query))
        const needsForce = facts !== null && facts.ahead > 0
        const blocked = facts !== null && (facts.current === true || facts.checkedOut === true)
        const canConfirm = facts !== null && blocked !== true && view.busy !== true
          && (needsForce !== true || view.ackUnmerged === true)
          && (facts.protected !== true || view.ackProtected === true)

        const setView = (patch) => setBranchDelete((previous) => (previous === null ? previous : { ...previous, ...patch }))

        const branchRow = (branch) => {
          const isCurrent = branch.current === true || branch.name === currentName
          return h('div', {
            key: branch.name,
            className: 'gdt-popup-row gdt-del-row',
            role: 'button',
            tabIndex: 0,
            'data-active': view.selected === branch.name ? 'true' : 'false',
            'data-disabled': isCurrent ? 'true' : 'false',
            title: branch.subject ?? branch.name,
            onClick: () => {
              if (isCurrent !== true) void selectDeleteBranch(branch.name)
            },
            onKeyDown: (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              if (isCurrent !== true) void selectDeleteBranch(branch.name)
            },
          },
          h('span', { className: 'gdt-del-name' }, branch.name),
          isCurrent ? h('span', { className: 'gdt-del-badge', 'data-tone': 'current' }, t('branch.deleteCurrent')) : null,
          branch.upstream === undefined || branch.upstream === null || branch.upstream === ''
            ? null
            : h('span', { className: 'gdt-del-badge' }, branch.upstream),
          h('span', { className: 'gdt-del-meta' }, branch.subject ?? ''))
        }

        const listBody = view.branches === null
          ? h('div', { className: 'gdt-scan-status' }, h('span', { className: 'gdt-spinner' }), h('span', null, t('panel.loading')))
          : rows.length === 0
            ? h('div', { className: 'gdt-adv-empty' }, t('branch.deleteEmpty'))
            : h('div', { className: 'gdt-del-list' }, rows.map(branchRow))

        const previewBody = facts === null
          ? (view.previewBusy === true
            ? h('div', { className: 'gdt-scan-status' }, h('span', { className: 'gdt-spinner' }), h('span', null, t('panel.loading')))
            : null)
          : h('div', { className: 'gdt-adv-group gdt-del-preview' },
            h('div', { className: 'gdt-adv-group-title' }, t('branch.deletePreview')),
            h('div', { className: 'gdt-adv-item' },
              h('div', { className: 'gdt-adv-item-head' },
                h('span', { className: 'gdt-adv-item-title' }, facts.name),
                h('span', { className: 'gdt-adv-item-meta' }, facts.shortHead)),
              h('div', { className: 'gdt-del-facts' },
                h('span', { className: 'gdt-del-fact', 'data-tone': facts.merged === true ? 'ok' : 'warn' },
                  facts.merged === true ? t('branch.deleteMerged') : t('branch.deleteUnmerged', { n: facts.ahead })),
                facts.subject === '' ? null : h('span', { className: 'gdt-del-fact' }, facts.subject),
                facts.upstream === null
                  ? null
                  : h('span', { className: 'gdt-del-fact' }, t('branch.deleteUpstream') + ': ' + facts.upstream)),
              facts.upstream === null ? null : h('div', { className: 'gdt-del-note' }, t('branch.deleteUpstreamNote')),
              facts.checkedOut === true
                ? h('div', { className: 'gdt-del-warn' }, t('branch.deleteWorktree', { paths: facts.worktrees.join(', ') }))
                : null,
              facts.protected === true
                ? h('label', { className: 'gdt-del-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: view.ackProtected === true,
                    onChange: (event) => setView({ ackProtected: event.target.checked }),
                  }),
                  h('span', null, t('branch.deleteAckProtected')))
                : null,
              needsForce === true
                ? h('label', { className: 'gdt-del-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: view.ackUnmerged === true,
                    onChange: (event) => setView({ ackUnmerged: event.target.checked }),
                  }),
                  h('span', null, t('branch.deleteAckUnmerged', { n: facts.ahead })))
                : null,
              needsForce === true ? h('div', { className: 'gdt-del-note' }, t('branch.deleteBackupNote')) : null,
              h('div', { className: 'gct-actions' },
                h('button', { type: 'button', className: 'gdt-btn gdt-adv-btn', onClick: closeBranchDeleteView }, t('panel.cancel')),
                h('button', {
                  type: 'button',
                  className: 'gdt-btn gdt-adv-btn',
                  'data-tone': 'danger',
                  disabled: canConfirm !== true,
                  onClick: () => void confirmDeleteBranch(),
                }, view.busy === true ? t('sync.busy') : (needsForce === true ? t('branch.deleteForce') : t('branch.deleteConfirm'))))))

        return h('div', { className: 'gdt-adv' },
          h('div', { className: 'gdt-adv-head' },
            h('span', { className: 'gdt-adv-heading' }, t('branch.deleteTitle')),
            h('button', { type: 'button', className: 'gdt-btn', onClick: closeBranchDeleteView }, '← ', t('branch.deleteBack'))),
          h('div', { className: 'gdt-adv-group' },
            h('div', { className: 'gdt-del-search' },
              h('input', {
                className: 'gdt-input',
                placeholder: t('branch.deleteSearch'),
                value: view.query,
                spellCheck: false,
                onChange: (event) => setView({ query: event.target.value }),
              })),
            listBody),
          view.error !== null ? h('div', { className: 'gdt-error', role: 'alert' }, errorText(view.error)) : null,
          previewBody)
      })()

      /** Advanced Git panel: grouped actions, then the stash and tag lists. */
      const advancedPanel = h('div', { className: 'gdt-adv' },
        h('div', { className: 'gdt-adv-head' },
          h('span', { className: 'gdt-adv-heading' }, t('advanced.title')),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: actionBusy === 'load-advanced',
            title: t('tab.refresh'),
            onClick: () => void refreshAdvanced(),
          }, h(RefreshIcon, { size: 12 }), t('tab.refresh'))),
        h('div', { className: 'gdt-adv-group' },
          h('div', { className: 'gdt-adv-group-title' }, t('advanced.group.merge')),
          h('div', { className: 'gdt-adv-grid' },
            advButton({
              key: 'merge',
              label: t('advanced.mergeBranch'),
              tone: mergeInProgress || remoteBusy !== null ? undefined : 'primary',
              disabled: mergeInProgress || remoteBusy !== null,
              title: mergeInProgress ? t('err.merge-open') : t('merge.button'),
              onClick: (event) => {
                setRepoMenu(null)
                openMergePicker(sessionId, event.currentTarget, repoInfo)
              },
            }))),
        h('div', { className: 'gdt-adv-group' },
          h('div', { className: 'gdt-adv-group-title' }, t('advanced.group.branch')),
          h('div', { className: 'gdt-adv-grid gdt-adv-grid-2' },
            advButton({ key: 'rename', label: t('branch.rename'), disabled: actionBusy !== null || scope === 'branch', onClick: () => void renameBranchOp() }),
            advButton({ key: 'delete', label: t('branch.delete'), tone: 'danger', disabled: actionBusy !== null, onClick: () => void openBranchDeleteView() }),
            advButton({ key: 'rebase', label: t('branch.rebaseAction'), disabled: actionBusy !== null, onClick: () => void rebaseOp() }),
            advButton({ key: 'cherry-pick', label: t('branch.cherryPick'), disabled: actionBusy !== null, onClick: () => void cherryPickOp() }))),
        h('div', { className: 'gdt-adv-group' },
          h('div', { className: 'gdt-adv-group-title' }, t('advanced.group.stash')),
          h('div', { className: 'gdt-adv-grid' },
            advButton({ key: 'stash-save', label: actionBusy === 'stash.save' ? t('sync.busy') : t('stash.save'), disabled: actionBusy !== null, onClick: () => void stashSaveOp() })),
          stashRows),
        h('div', { className: 'gdt-adv-group' },
          h('div', { className: 'gdt-adv-group-title' }, t('advanced.group.tags')),
          h('div', { className: 'gdt-adv-grid' },
            advButton({ key: 'tag-create', label: t('tag.create'), disabled: actionBusy !== null, onClick: () => void tagCreateOp() })),
          tagRows),
        h('div', { className: 'gdt-adv-group' },
          h('div', { className: 'gdt-adv-group-title' }, t('advanced.group.history')),
          h('div', { className: 'gdt-adv-grid gdt-adv-grid-2' },
            advButton({ key: 'revert', label: t('revert.action'), disabled: actionBusy !== null, onClick: () => void revertOp() }),
            advButton({ key: 'reset-soft', label: t('reset.mode.soft'), disabled: actionBusy !== null, onClick: () => void resetOp('soft') }),
            advButton({ key: 'reset-mixed', label: t('reset.mode.mixed'), disabled: actionBusy !== null, onClick: () => void resetOp('mixed') }),
            advButton({ key: 'reset-hard', label: t('reset.mode.hard'), tone: 'danger', disabled: actionBusy !== null, onClick: () => void resetOp('hard') }))))


      const menuPopup = repoMenu === null ? null : h('div', {
        ref: popupRef,
        className: repoMenu.mode === 'more' ? 'gdt-popup gdt-popup-narrow' : repoMenu.mode === 'advanced' ? 'gdt-popup gdt-popup-adv' : repoMenu.mode === 'repository' ? 'gdt-popup gdt-popup-repo' : 'gdt-popup',
        style: {
          left: `${Math.max(8, Math.min(repoMenu.left, (typeof window === 'undefined' ? 0 : window.innerWidth) - (repoMenu.mode === 'more' ? 288 : repoMenu.mode === 'advanced' ? 408 : repoMenu.mode === 'repository' ? 448 : 360)))}px`,
          top: `${Math.max(8, Math.min(repoMenu.top, (typeof window === 'undefined' ? 0 : window.innerHeight) - 340))}px`,
        },
      },
      repoMenu.mode === 'repository'
        ? repositoryPanel
        : repoMenu.mode === 'more'
          ? h('div', { className: 'gdt-popup-body' },
            h('div', { className: 'gdt-popup-title' }, t('more.title')),
            moreActionRow({
              key: 'fetch',
              icon: '↓',
              label: remoteBusy === 'fetch' ? t('sync.busy') : t('sync.fetch'),
              hint: hasUpstream ? t('more.fetchHint') : t('sync.needUpstream'),
              disabled: remoteBusy !== null || !hasUpstream,
              title: hasUpstream ? t('sync.fetch') : t('sync.needUpstream'),
              onPick: () => {
                setRepoMenu(null)
                void remoteAction('fetch')
              },
            }),
            moreActionRow({
              key: 'push',
              icon: '↑',
              label: remoteBusy === 'push' ? t('sync.busy') : (hasUpstream ? t('sync.push') : t('sync.pushAndTrack')),
              hint: hasUpstream ? t('more.pushHint') : t('sync.pushAndTrackHint'),
              disabled: remoteBusy !== null,
              title: hasUpstream ? t('sync.push') : t('sync.pushAndTrackHint'),
              onPick: () => {
                setRepoMenu(null)
                void remoteAction('push')
              },
            }),
            h('div', { className: 'gdt-popup-sep' }),
            moreActionRow({
              key: 'details',
              icon: '≡',
              label: t('sync.details'),
              hint: syncLogOpen ? `✓ ${t('more.detailsOpen')}` : t('more.detailsHint'),
              active: syncLogOpen,
              onPick: () => {
                setRepoMenu(null)
                void toggleSyncLog()
              },
            }))
        : repoMenu.mode === 'advanced'
          ? (branchDelete === null ? advancedPanel : branchDeletePanel)
        : h('div', { className: 'gdt-popup-body' },
          h('div', { className: 'gdt-popup-title', title: repoMenu.file.path }, repoMenu.file.path),
          h('div', {
            className: 'gdt-popup-row',
            role: 'button',
            tabIndex: 0,
            onClick: () => {
              setRepoMenu(null)
              openDiffPreview(sessionId, scope, scope === 'branch' ? baseValue : null,
                files.map((entry) => ({ path: entry.path, status: entry.status, untracked: entry.status === '?' })),
                files.indexOf(repoMenu.file))
            },
          }, t('preview.open')),
          worktreeScope
            ? h('div', {
              className: 'gdt-popup-row',
              role: 'button',
              tabIndex: 0,
              onClick: () => {
                setRepoMenu(null)
                toggleStage(repoMenu.file)
              },
            }, repoMenu.file.staged === true ? t('stage.unstage') : t('stage.stage'))
            : null,
          worktreeScope
            ? h('div', {
              className: 'gdt-popup-row',
              role: 'button',
              tabIndex: 0,
              onClick: () => {
                setRepoMenu(null)
                setDiscardTarget([repoMenu.file.path])
              },
            }, t('discard.action'))
            : null,
          h('div', {
            className: 'gdt-popup-row',
            role: 'button',
            tabIndex: 0,
            onClick: () => void copyPath(repoMenu.file.path),
          }, t('repo.copyPath'))))

      const diffLang = selected === null ? null : languageOf(selected.path)
      const diffToolbar = selected === null ? null : h('div', { className: 'gdt-diff-bar' },
        h('span', { className: 'gdt-diff-path', title: selected.path }, selected.path),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-active': view === 'unified' ? 'true' : 'false',
          onClick: () => setView('unified'),
        }, t('tab.unified')),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-active': view === 'side' ? 'true' : 'false',
          onClick: () => setView('side'),
        }, t('tab.side')),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-active': wrap ? 'true' : 'false',
          onClick: () => setWrap((value) => !value),
        }, t('tab.wrap')))

      let diffBody = null
      if (selected !== null) {
        if (diffStatus === 'loading') {
          diffBody = h('div', { className: 'gdt-note' }, h('span', { className: 'gdt-spinner' }), ' ', t('tab.loading'))
        } else if (diffStatus === 'error') {
          diffBody = h('div', { className: 'gdt-error', role: 'alert' }, errorText(diffError))
        } else if (diff === null) {
          diffBody = null
        } else if (diff.binary === true) {
          diffBody = h('div', { className: 'gdt-note' }, t('tab.binary'))
        } else if (diff.hunks.length === 0) {
          diffBody = h('div', { className: 'gdt-note' }, t('tab.empty'))
        } else {
          const diffRowCount = diff.hunks.reduce((sum, hunk) => sum + hunk.lines.length, 0)
          const capped = diffRowCount > 1200 && !diffExpanded
          const shownHunks = capped ? limitDiffHunks(diff.hunks, 1200) : diff.hunks
          const diffProps = {
            hunks: shownHunks,
            wrap,
            lang: diffLang,
            editable: patchEditable && view === 'unified',
            isLineSelected,
            onToggleLine: toggleLineSelection,
            onHunkSelect: selectHunkLines,
          }
          diffBody = h('div', { className: 'gdt-scroll' },
            view === 'side' ? h(SideDiff, diffProps) : h(UnifiedDiff, diffProps),
            capped
              ? h('div', { className: 'gdt-note' }, h('button', {
                type: 'button',
                className: 'gdt-btn',
                onClick: () => setDiffExpanded(true),
              }, t('diff.expand')))
              : null,
            diff.truncated === true ? h('div', { className: 'gdt-note' }, t('tab.truncated')) : null)
        }
      }

      const patchBar = !patchEditable || selected === null
        ? null
        : h('div', { className: 'gdt-patch-bar' },
          h('span', { className: 'gdt-summary' }, t('patch.title', {
            n: patchSelection.count,
            dir: patchDirection === 'unstage' ? t('stage.unstage') : t('stage.stage'),
          })),
          h('span', { className: 'gdt-spacer' }),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: patchBusy || patchSelection.count === 0,
            onClick: () => void applyPatchSelection(patchDirection),
          }, patchBusy ? t('sync.busy') : t('patch.apply')),
          h('button', {
            type: 'button',
            className: 'gdt-btn',
            disabled: patchBusy || patchSelection.count === 0,
            onClick: clearPatchSelection,
          }, t('patch.clear')))

      const diffPane = h('div', { className: 'gdt-diff' },
        selected === null ? null : diffToolbar,
        patchBar,
        diffBody)

      const historyPane = scope !== 'history' ? null : h('div', { className: 'gdt-history' },
        h('div', { className: 'gdt-history-bar' },
          h('span', { className: 'gdt-summary' }, `${t('history.title')} · ${historyTotal}`),
          historyPath === null ? null : h('span', { className: 'gdt-summary' }, `${t('history.pathFilter')}: ${historyPath}`),
          historyPath === null ? null : h('button', { type: 'button', className: 'gdt-btn', onClick: () => setHistoryPath(null) }, t('history.clearPath')),
          h('span', { className: 'gdt-spacer' }),
          h('button', { type: 'button', className: 'gdt-btn', onClick: () => void loadHistory(historyPath) }, t('history.refresh'))),
        compareMode
          ? h('div', { className: 'gdt-history-compare' },
            h('select', {
              className: 'gdt-select',
              value: compareBase,
              'aria-label': t('history.base'),
              onChange: (event) => setCompareBase(event.target.value),
            }, h('option', { value: '' }, t('history.base')), branchNames.map((name) => h('option', { key: `b-${name}`, value: name }, name))),
            h('select', {
              className: 'gdt-select',
              value: compareTarget,
              'aria-label': t('history.target'),
              onChange: (event) => setCompareTarget(event.target.value),
            }, h('option', { value: '' }, t('history.target')), branchNames.map((name) => h('option', { key: `t-${name}`, value: name }, name))),
            h('button', {
              type: 'button',
              className: 'gdt-btn',
              disabled: actionBusy === 'compare' || compareBase === '' || compareTarget === '',
              onClick: () => void runCompare(),
            }, t('history.compare')),
            compareValue === null
              ? null
              : h('span', { className: 'gdt-summary' }, t('history.aheadBehind', { ahead: compareValue.ahead, behind: compareValue.behind })))
          : null,
        h('div', { className: 'gdt-history-split' },
          h('div', { className: 'gdt-history-list' },
            (historyRows ?? []).length === 0
              ? h('div', { className: 'gdt-note' }, t('history.empty'))
              : (historyRows ?? []).map((commit) => h('div', {
                key: commit.id,
                className: 'gdt-history-row',
                'data-active': detailCommit === commit.id ? 'true' : 'false',
                role: 'button',
                tabIndex: 0,
                onClick: () => setDetailCommit(commit.id),
                onKeyDown: (event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  setDetailCommit(commit.id)
                },
              },
              h('span', { className: 'gdt-mono' }, commit.short),
              h('span', { className: 'gdt-history-subject', title: commit.subject }, commit.subject),
              h('span', { className: 'gdt-summary' }, new Date(commit.at * 1000).toLocaleDateString())))),
          h('div', { className: 'gdt-history-detail' },
            detailValue === null
              ? h('div', { className: 'gdt-note' }, t('history.selectFileHint'))
              : h('div', { className: 'gdt-history-commit' },
                h('div', { className: 'gdt-mono', style: { fontSize: '12px' } }, detailValue.commit?.id ?? ''),
                h('div', { className: 'gdt-history-subject' }, detailValue.commit?.subject ?? ''),
                h('div', { className: 'gdt-summary' }, `${detailValue.commit?.author ?? ''} · ${new Date((detailValue.commit?.at ?? 0) * 1000).toLocaleString()}`),
                h('div', { className: 'gdt-summary' }, t('history.files', { n: detailValue.files.length })),
                h('div', { className: 'gdt-history-files' }, detailValue.files.map((file) => h('div', {
                  key: file.path,
                  className: 'gct-config-row',
                  role: 'button',
                  tabIndex: 0,
                  onClick: () => void showHistoryFileDiff(detailCommit, file.path),
                  onKeyDown: (event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return
                    event.preventDefault()
                    void showHistoryFileDiff(detailCommit, file.path)
                  },
                },
                h('span', { className: 'gdt-status', 'data-status': file.status }, file.status),
                h('span', { className: 'gdt-path', title: file.path }, file.path),
                h('span', { className: 'gdt-counts' }, `${file.additions ?? 0} / ${file.deletions ?? 0}`)))),
                historyFileDiff === null ? null : h('div', { className: 'gdt-scroll gdt-history-diff' },
                  h(UnifiedDiff, { hunks: historyFileDiff.hunks, wrap, lang: languageOf(historyFileDiff.path) }))))))

      return h('div', { className: 'gdt-root', ref: rootRef, 'data-narrow': narrow ? 'true' : 'false' },
        toolbar,
        commitBar,
        remoteBar,
        conflictSection,
        syncDetails,
        banners,
        menuPopup,
        modelMenuPopup,
        scope === 'history'
          ? historyPane
          : h('div', { className: 'gdt-split' }, statusNodes, fileList, diffPane))
    }

    // ── Full-screen diff preview (double-click a changed file) ─────────────

    let diffPreview = {
      open: false,
      sessionId: null,
      scope: 'worktree',
      base: null,
      files: [],
      index: 0,
      view: 'side',
      wrap: false,
      diff: null,
      status: 'idle',
      error: null,
    }

    const diffPreviewListeners = new Set()

    function getDiffPreviewState() {
      return diffPreview
    }

    function subscribeDiffPreview(listener) {
      diffPreviewListeners.add(listener)
      return () => diffPreviewListeners.delete(listener)
    }

    function setDiffPreviewState(patch) {
      diffPreview = Object.assign({}, diffPreview, patch)
      for (const listener of diffPreviewListeners) {
        try {
          listener()
        } catch {
          // A broken subscriber must not break the others.
        }
      }
    }

    function useDiffPreviewStore() {
      if (typeof React.useSyncExternalStore === 'function') {
        return React.useSyncExternalStore(subscribeDiffPreview, getDiffPreviewState)
      }
      const [, force] = React.useState(0)
      React.useEffect(() => subscribeDiffPreview(() => force((value) => value + 1)), [])
      return diffPreview
    }

    /** Open the floating preview on one changed file and its sibling list. */
    function openDiffPreview(sessionId, scope, base, files, index) {
      closeMergePicker()
      closeBasePicker()
      closePanel(false)
      const list = Array.isArray(files)
        ? files.filter((file) => file !== null && file !== undefined && typeof file.path === 'string' && file.path !== '')
        : []
      if (list.length === 0) return
      const safeIndex = Math.max(0, Math.min(typeof index === 'number' ? index : 0, list.length - 1))
      setDiffPreviewState({
        open: true,
        sessionId,
        scope: scope === 'branch' ? 'branch' : 'worktree',
        base: base ?? null,
        files: list,
        index: safeIndex,
        diff: null,
        status: 'loading',
        error: null,
      })
    }

    function closeDiffPreview() {
      setDiffPreviewState({ open: false, sessionId: null, files: [], index: 0, diff: null, status: 'idle', error: null })
    }

    function stepDiffPreview(delta) {
      if (diffPreview.open !== true || diffPreview.files.length === 0) return
      const total = diffPreview.files.length
      const next = ((diffPreview.index + delta) % total + total) % total
      setDiffPreviewState({ index: next, diff: null, status: 'loading', error: null })
    }

    /** Full-screen comparison window with keyboard file switching. */
    function DiffPreview() {
      useLang()
      const snapshot = useDiffPreviewStore()
      const panelRef = React.useRef(null)
      React.useEffect(() => {
        ensureStyle()
      }, [])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeDiffPreview()
            return
          }
          if (event.key === 'ArrowDown' || event.key === 'j' || event.key === 'J') {
            event.preventDefault()
            event.stopPropagation()
            stepDiffPreview(1)
            return
          }
          if (event.key === 'ArrowUp' || event.key === 'k' || event.key === 'K') {
            event.preventDefault()
            event.stopPropagation()
            stepDiffPreview(-1)
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [snapshot.open])
      React.useEffect(() => {
        if (snapshot.open !== true) return undefined
        const file = snapshot.files[snapshot.index] ?? null
        if (file === null) return undefined
        let cancelled = false
        setDiffPreviewState({ status: 'loading', error: null, diff: null })
        void (async () => {
          try {
            const value = await callApi('diff', {
              sessionId: snapshot.sessionId,
              scope: snapshot.scope,
              base: snapshot.scope === 'branch' && snapshot.base !== null ? snapshot.base : undefined,
              path: file.path,
              untracked: file.untracked === true,
            })
            if (!cancelled) setDiffPreviewState({ diff: value, status: 'ready' })
          } catch (thrown) {
            if (!cancelled) setDiffPreviewState({ status: 'error', error: { code: thrown.code, message: thrown.message } })
          }
        })()
        return () => {
          cancelled = true
        }
      }, [snapshot.open, snapshot.index, snapshot.sessionId, snapshot.scope, snapshot.base])

      if (snapshot.open !== true) return null
      const file = snapshot.files[snapshot.index] ?? null
      if (file === null) return null
      const language = languageOf(file.path)
      const total = snapshot.files.length
      const body = snapshot.status === 'loading'
        ? h('div', { className: 'gdt-note' }, h('span', { className: 'gdt-spinner' }), ' ', t('tab.loading'))
        : snapshot.status === 'error'
          ? h('div', { className: 'gdt-error', role: 'alert' }, errorText(snapshot.error))
          : snapshot.diff === null
            ? null
            : snapshot.diff.binary === true
              ? h('div', { className: 'gdt-note' }, t('preview.binary'))
              : snapshot.diff.hunks.length === 0
                ? h('div', { className: 'gdt-note' }, t('tab.empty'))
                : h('div', { className: 'gdt-scroll gdt-preview-scroll' },
                  snapshot.view === 'side'
                    ? h(SideDiff, { hunks: snapshot.diff.hunks, wrap: snapshot.wrap, lang: language })
                    : h(UnifiedDiff, { hunks: snapshot.diff.hunks, wrap: snapshot.wrap, lang: language }),
                  snapshot.diff.truncated === true ? h('div', { className: 'gdt-note' }, t('tab.truncated')) : null)

      return h('div', {
        className: 'gdt-preview-backdrop',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) closeDiffPreview()
        },
      },
      h('div', {
        ref: panelRef,
        className: 'gdt-preview-panel',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': file.path,
        onMouseDown: (event) => event.stopPropagation(),
      },
      h('div', { className: 'gdt-preview-head' },
        h('span', { className: 'gdt-preview-title', title: file.path }, file.path),
        h('span', { className: 'gdt-preview-count' }, `${snapshot.index + 1} / ${total}`),
        h('span', { className: 'gdt-spacer' }),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-active': snapshot.view === 'side' ? 'true' : 'false',
          onClick: () => setDiffPreviewState({ view: 'side' }),
        }, t('preview.side')),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-active': snapshot.view === 'unified' ? 'true' : 'false',
          onClick: () => setDiffPreviewState({ view: 'unified' }),
        }, t('preview.unified')),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'data-active': snapshot.wrap ? 'true' : 'false',
          onClick: () => setDiffPreviewState({ wrap: snapshot.wrap !== true }),
        }, t('preview.wrap')),
        h('button', {
          type: 'button',
          className: 'gdt-btn',
          'aria-label': t('preview.close'),
          title: t('preview.close'),
          onClick: closeDiffPreview,
        }, '×')),
      h('div', { className: 'gdt-preview-body' }, body),
      h('div', { className: 'gdt-preview-foot' }, t('preview.hint'))))
    }

    // ── Plugin entry ──────────────────────────────────────────────────────

    /** Whether the right-sidebar tab type has been registered for this plugin. */
    let changesTabTypeRegistered = false

    /**
     * Register the right-sidebar tab type once.
     *
     * The registry may be reachable as a declared injection (`ctx.sidebarRightTabs`)
     * or only through `ctx.get`, and it may mount after this plugin applies, so the
     * caller retries through several paths instead of giving up on one read.
     *
     * @param {object} host - the plugin context (or an injected child context).
     * @returns {boolean} whether the type is registered.
     */
    function registerChangesTabType(host) {
      if (changesTabTypeRegistered) return true
      const read = () => {
        try {
          if (typeof host.get === 'function') {
            const viaGet = host.get('sidebarRightTabs')
            if (viaGet !== undefined && viaGet !== null) return viaGet
          }
        } catch {
          // Fall through to the property read.
        }
        try {
          return host.sidebarRightTabs
        } catch {
          return undefined
        }
      }
      const tabs = read()
      if (tabs === undefined || tabs === null || typeof tabs.register !== 'function') return false
      try {
        host.effect(() => {
          changesTabTypeRegistered = true
          return tabs.register({
            id: CHANGES_TAB_ID,
            kind: CHANGES_KIND,
            priority: 'extension',
            title: () => t('tab.title'),
            guide: [{ id: 'changes', order: 40, title: () => t('tab.title') }],
          })
        }, 'dsh-git-dock: changes tab type')
      } catch (error) {
        console.warn('[dsh-git-dock] changes tab type registration failed', error)
        return false
      }
      changesTabTypeRegistered = true
      return true
    }

    const exportsObject = {}

    exportsObject.inject = ['slots', 'sidebarRightTabs', 'sidebarRight']

    /**
     * Register the two composer seats, the right-sidebar tab type, and its body.
     * The dock entry is the always-on chip; the overlay entry is the branch
     * panel, which must live outside the composer card.
     */
    exportsObject.apply = function apply(ctx) {
      try {
        const slots = typeof ctx.get === 'function' ? ctx.get('slots') : undefined
        if (slots === undefined || typeof slots.inject !== 'function' || typeof slots.register !== 'function') {
          console.warn('[dsh-git-dock] slots service unavailable; entries not registered')
          return
        }
        clientCtx = ctx
        localeService = typeof ctx.get === 'function' ? ctx.get('locale') ?? null : null
        if (localeService !== null && typeof localeService.register === 'function') {
          ctx.effect(() => {
            const offZh = localeService.register(NS, 'zh', DICT.zh)
            const offEn = localeService.register(NS, 'en', DICT.en)
            return () => {
              if (typeof offZh === 'function') offZh()
              if (typeof offEn === 'function') offEn()
            }
          }, 'dsh-git-dock: dictionaries')
        }

        slots.inject('conversation.composer.dock', () => slots.register({
          name: 'conversation.composer.dock',
          id: 'git-dock',
          order: -1,
        }, Chip))

        slots.inject('shell.overlay', () => slots.register({
          name: 'shell.overlay',
          id: 'git-dock-panel',
          order: 100,
        }, Panel))

        slots.inject('shell.overlay', () => slots.register({
          name: 'shell.overlay',
          id: 'git-dock-merge',
          order: 101,
        }, MergePicker))

        slots.inject('shell.overlay', () => slots.register({
          name: 'shell.overlay',
          id: 'git-dock-base',
          order: 102,
        }, BasePicker))

        slots.inject('shell.overlay', () => slots.register({
          name: 'shell.overlay',
          id: 'git-dock-preview',
          order: 105,
        }, DiffPreview))

        // The review surface is a native right-sidebar tab type. The type and
        // its body are two registrations under the SAME id, and the guide entry
        // makes the page discoverable without opening the branch panel first.
        //
        // DSH 0.3 moved the tab registry behind `ctx.sidebarRightTabs`, and the
        // service may mount after this plugin applies, so try the direct read,
        // then a runtime injection, then a short retry instead of failing once.
        registerChangesTabType(ctx)
        if (!changesTabTypeRegistered) {
          try {
            ctx.inject(['sidebarRightTabs'], (injected) => {
              registerChangesTabType(injected)
            })
          } catch (error) {
            console.warn('[dsh-git-dock] sidebarRightTabs injection failed', error)
          }
        }
        if (!changesTabTypeRegistered) {
          let attempts = 0
          const retry = () => {
            if (registerChangesTabType(ctx)) return
            attempts += 1
            if (attempts < 6) setTimeout(retry, 400 * attempts)
          }
          setTimeout(retry, 400)
        }

        slots.inject('sidebar.right.pane.tab', () => slots.register({
          name: 'sidebar.right.pane.tab',
          key: CHANGES_TAB_ID,
        }, ChangesView))
      } catch (error) {
        console.warn('[dsh-git-dock] failed to register entries', error)
      }
    }

    return exportsObject
  },
})
