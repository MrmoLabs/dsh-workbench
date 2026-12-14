const state = { data: null, logEnvironment: null, logKind: 'runtime', pendingRemoval: null, pendingCatalogDelete: null, pendingEnvironmentDelete: null, sourceVersion: null, sourcePath: '', poll: null, settingsDirty: false }
const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]

function applyTheme(theme, { persist = true } = {}) {
  const next = theme === 'dark' ? 'dark' : 'light'
  document.documentElement.dataset.theme = next
  const button = $('#theme-toggle')
  button.textContent = next === 'dark' ? '切换亮色' : '切换深色'
  button.setAttribute('aria-pressed', String(next === 'dark'))
  if (persist) localStorage.setItem('dsh-manager-theme', next)
}

const defaultRecipes = {
  prepare: { file: 'corepack.cmd', args: ['pnpm', 'install', '--frozen-lockfile'] },
  start: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', '--profile', '{profile}', '--port', '{port}', '--no-open'] },
  pluginAdd: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'plugin', '--profile', '{profile}', 'add', '--store-dir', '{storeDir}', '-w', '--save-exact', '{pluginSpec}'] },
  pluginRemove: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'plugin', '--profile', '{profile}', 'remove', '--store-dir', '{storeDir}', '-w', '{pluginName}'] },
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json', ...options.headers } : options.headers,
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || `请求失败：${response.status}`)
  return data
}

function esc(value) {
  return String(value ?? '').replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character])
}

function toast(message, error = false) {
  const element = $('#toast')
  element.textContent = message
  element.className = error ? 'show error' : 'show'
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => { element.className = '' }, 3600)
}

function formatTime(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value))
}

function statusLabel(status) {
  return ({ running: '运行中', stopped: '已停止', unbuilt: '未构建', outdated: '待重建', 'plugins-outdated': '插件待同步' })[status] ?? status
}

function versionName(id) {
  return state.data.catalog.versions.find(item => item.id === id)?.name ?? id
}

function supportsDesktopPlugins(version) {
  return Boolean(version?.recipes?.desktopPluginInit?.file && version.recipes.desktopPluginInstall?.file)
}

function itemName(kind, id) {
  return state.data.catalog[kind].find(item => item.id === id)?.name ?? id
}

async function refresh({ quiet = false } = {}) {
  try {
    state.data = await api('/api/state')
    render()
    $('#manager-status').textContent = '管理服务在线'
    $('#manager-status').className = 'status online'
  } catch (error) {
    $('#manager-status').textContent = '管理服务断开'
    $('#manager-status').className = 'status failed'
    if (!quiet) toast(error.message, true)
  }
}

function render() {
  $('#desktop-threadmap-panel').hidden = !state.data.desktopThreadMapAvailable
  renderSummary()
  renderEnvironments()
  renderOfficialTags()
  renderCatalog()
  renderSharedCache()
  renderActivity()
  populateForms()
  renderSettings()
}

const settingPathLabels = {
  patchDirectory: '补丁默认目录',
  pluginDirectory: '本地插件默认目录',
  portableDirectory: '便携副本默认目录',
  pnpmStore: '共享 pnpm Store',
}

function renderSettings() {
  if (state.settingsDirty) return
  const form = $('#settings-form')
  const settings = state.data.settings
  form.elements.defaultProfile.value = settings.defaultProfile
  form.elements.startPort.value = settings.startPort
  form.elements.pluginCompatibilityPolicy.value = settings.pluginCompatibilityPolicy
  form.elements.theme.value = document.documentElement.dataset.theme
  form.elements.officialRepository.value = state.data.official.repository
  form.elements.officialTagPrefix.value = state.data.official.tagPrefix
  $('#settings-workspace-root').textContent = state.data.resolvedSettings.workspaceRoot
  $('#settings-data-root').textContent = state.data.resolvedSettings.dataRoot
  $('#settings-paths').innerHTML = Object.entries(settingPathLabels).map(([key, label]) => {
    const parsed = parseConfiguredPath(settings.paths[key])
    return `<div class="setting-path" data-setting-path="${esc(key)}"><label>${esc(label)}<select data-path-mode><option value="workspace" ${parsed.mode === 'workspace' ? 'selected' : ''}>项目相对路径</option><option value="data" ${parsed.mode === 'data' ? 'selected' : ''}>管理数据相对路径</option><option value="absolute" ${parsed.mode === 'absolute' ? 'selected' : ''}>绝对路径</option></select></label><label>路径<input data-path-value value="${esc(parsed.value)}" required></label><code>${esc(state.data.resolvedSettings.paths[key])}</code></div>`
  }).join('')
}

function parseConfiguredPath(value) {
  if (value.startsWith('@workspace/')) return { mode: 'workspace', value: value.slice('@workspace/'.length) }
  if (value.startsWith('@data/')) return { mode: 'data', value: value.slice('@data/'.length) }
  return { mode: 'absolute', value }
}

function configuredPathValue(element) {
  const mode = element.querySelector('[data-path-mode]').value
  const value = element.querySelector('[data-path-value]').value.trim().replaceAll('\\', '/')
  return mode === 'workspace' ? `@workspace/${value.replace(/^\/+/, '')}` : mode === 'data' ? `@data/${value.replace(/^\/+/, '')}` : value
}

async function saveSettings(event) {
  event.preventDefault()
  const form = event.currentTarget
  const paths = Object.fromEntries($$('[data-setting-path]').map(element => [element.dataset.settingPath, configuredPathValue(element)]))
  await api('/api/settings', { method: 'POST', body: JSON.stringify({
    defaultProfile: form.elements.defaultProfile.value,
    startPort: Number(form.elements.startPort.value),
    pluginCompatibilityPolicy: form.elements.pluginCompatibilityPolicy.value,
    officialRepository: form.elements.officialRepository.value,
    officialTagPrefix: form.elements.officialTagPrefix.value,
    paths,
  }) })
  applyTheme(form.elements.theme.value)
  state.settingsDirty = false
  toast('设置已保存；共享 Store 路径将在下次启动管理器时生效')
  await refresh({ quiet: true })
}

function renderOfficialTags() {
  const official = state.data.official
  const checking = state.data.jobs.some(job => job.type === 'official-check' && job.status === 'running')
  const button = $('#check-official-tags')
  button.disabled = checking
  button.textContent = checking ? '正在检查…' : '检查新 Tag'
  $('#official-meta').textContent = official.lastCheckedAt
    ? `${official.repository} · 上次检查 ${formatTime(official.lastCheckedAt)}`
    : `${official.repository} · 尚未检查`
  const target = $('#official-tag-list')
  if (!official.tags.length) {
    target.innerHTML = '<p class="meta" style="margin:14px 0 0">点击“检查新 Tag”读取官方 Git 标签。</p>'
    return
  }
  target.innerHTML = official.tags.slice(0, 30).map(tag => {
    const downloadJob = state.data.jobs.find(job => job.type === 'official-download' && job.subject === tag.tag && ['running', 'pausing', 'paused', 'cancelling'].includes(job.status))
    const badge = tag.downloaded
      ? '<span class="badge local">本地基线已就绪</span>'
      : tag.registered ? '<span class="badge">已登记</span>' : '<span class="badge new">新 Tag</span>'
    const adapter = tag.adapterStatus === 'inherited' ? '<span class="badge review">适配器待复核</span>' : ''
    return `<div class="tag-row">
      <div class="tag-main"><strong>${esc(tag.tag)}</strong><p class="meta">${esc(tag.commit.slice(0, 12))} · ${esc(tag.id)}</p></div>
      <div class="tag-actions">${badge}${adapter}${tag.adapterStatus === 'inherited' ? `<button data-review-version="${esc(tag.id)}">复核适配器</button>` : ''}<button data-download-tag="${esc(tag.tag)}" ${tag.downloaded || downloadJob ? 'disabled' : ''}>${downloadJob ? jobStatusLabel(downloadJob.status, downloadJob.type) : tag.downloaded ? '无需重复拉取' : '拉取并登记本地基线'}</button></div>
    </div>`
  }).join('')
}

function renderSummary() {
  const environments = state.data.environments
  const values = [
    ['实例总数', environments.length],
    ['运行中', environments.filter(item => item.status === 'running').length],
    ['已登记版本', state.data.catalog.versions.length],
    ['补丁 / 插件', `${state.data.catalog.patches.length} / ${state.data.catalog.plugins.length}`],
  ]
  $('#summary').innerHTML = values.map(([label, value]) => `<div class="summary-card"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')
}

function renderEnvironments() {
  const target = $('#environment-list')
  if (!state.data.environments.length) {
    target.innerHTML = '<div class="empty">还没有独立实例。先在“源码与扩展目录”准备一个 DSH 源码基线，再新建实例并选择兼容扩展。</div>'
    return
  }
  target.innerHTML = state.data.environments.map(environment => {
    const running = environment.status === 'running'
    const desktop = environment.target === 'desktop'
    const startDisabled = !['stopped'].includes(environment.status)
    const pluginSyncPending = environment.configurationDrift === 'plugins'
    const coreRebuildPending = environment.configurationDrift === 'core'
    const version = state.data.catalog.versions.find(item => item.id === environment.versionId)
    return `<article class="environment-card" data-environment="${esc(environment.id)}">
      <header><div><h3>${esc(environment.name)}</h3><div class="meta">${esc(environment.id)}</div></div><div><span class="status ${esc(environment.status)}">${statusLabel(environment.status)}</span>${running && pluginSyncPending ? '<span class="badge review">插件待同步</span>' : ''}${running && coreRebuildPending ? '<span class="badge review">配置待重建</span>' : ''}</div></header>
      <dl class="environment-details">
        <div><dt>DSH 版本</dt><dd>${esc(versionName(environment.versionId))}</dd></div>
        <div><dt>构建源码</dt><dd>${esc(versionSourceSummary(version))}</dd></div>
        <div><dt>运行类型</dt><dd>${desktop ? 'DSH Desktop' : 'DSH Web'}</dd></div>
        <div><dt>${desktop ? '调试端口' : '访问地址'}</dt><dd>${desktop ? `${esc(environment.port)}–${esc(environment.port + 2)}` : `127.0.0.1:${esc(environment.port)}`}</dd></div>
        <div><dt>Profile</dt><dd>${esc(environment.profile)}</dd></div>
        <div><dt>最近构建</dt><dd>${esc(formatTime(environment.build?.builtAt))}</dd></div>
      </dl>
      <div><div class="meta">补丁</div><div class="chips">${environment.patchIds.length ? extensionChips(environment, 'patches', environment.patchIds) : '<span class="chip">原版，无补丁</span>'}</div></div>
      <div style="margin-top:10px"><div class="meta">受管插件</div><div class="chips">${environment.pluginIds.length ? extensionChips(environment, 'plugins', environment.pluginIds) : desktop && !supportsDesktopPlugins(version) ? '<span class="chip">在 Desktop 窗口中管理</span>' : '<span class="chip">无受管插件</span>'}</div></div>
      <div class="card-actions">
        <button data-action="edit">配置 / 增减扩展</button>
        <button data-action="duplicate">复制实例</button>
        <button data-action="${pluginSyncPending ? 'sync-plugins' : 'build'}" ${running ? 'disabled' : ''} title="${running && pluginSyncPending ? '请先停止实例，再同步插件' : running && coreRebuildPending ? '请先停止实例，再重新构建' : ''}">${pluginSyncPending ? '同步插件' : environment.build ? '重建' : '构建'}</button>
        ${desktop && supportsDesktopPlugins(version) && environment.build && !coreRebuildPending && !pluginSyncPending ? `<button data-action="sync-plugins" ${running ? 'disabled' : ''}>同步插件</button>` : ''}
        <button data-action="start" ${startDisabled ? 'disabled' : ''}>${desktop ? '启动 Desktop' : '启动'}</button>
        <button data-action="stop" ${running ? '' : 'disabled'}>停止</button>
        <button data-action="restart" ${running && !pluginSyncPending && !coreRebuildPending ? '' : 'disabled'}>重启</button>
        ${desktop ? '' : `<button data-action="open" ${running ? '' : 'disabled'}>打开</button>`}
        <button data-action="logs">日志</button>
        <button class="danger-quiet" data-action="delete" ${running ? 'disabled' : ''}>删除</button>
      </div>
    </article>`
  }).join('')
}

function extensionChips(environment, kind, ids) {
  const disabled = environment.status === 'running' ? 'disabled' : ''
  return ids.map(id => `<span class="chip removable"><span>${esc(itemName(kind, id))}</span><button type="button" data-remove-kind="${kind}" data-remove-id="${esc(id)}" ${disabled} aria-label="从此实例卸载 ${esc(itemName(kind, id))}">卸载</button></span>`).join('')
}

function renderCatalog() {
  $('#plugin-catalog-count').textContent = state.data.catalog.plugins.length
  $('#version-catalog-count').textContent = state.data.catalog.versions.length
  $('#patch-catalog-count').textContent = state.data.catalog.patches.length
  $('#version-list').innerHTML = state.data.catalog.versions.map(item => {
    const sourceBadge = item.source.kind === 'local-git' ? '<span class="badge local">本地基线 · 构建不联网</span>' : '<span class="badge remote">远程源 · 构建会联网</span>'
    const adapterBadge = item.adapterStatus === 'inherited' ? '<span class="badge review">命令待复核</span>' : '<span class="badge">命令已复核</span>'
    return `<div class="catalog-item" data-catalog-kind="versions" data-catalog-id="${esc(item.id)}"><strong>${esc(item.name)}</strong><div class="badge-row">${sourceBadge}${adapterBadge}</div><p>版本标识：${esc(item.id)}</p><p>精确基线：${esc(item.source.ref)}</p><p>来源：${esc(item.source.location)}</p>${catalogActions('versions', item, true)}</div>`
  }).join('') || '<p class="meta">暂无源码基线</p>'
  $('#patch-list').innerHTML = state.data.catalog.patches.map(item => `<div class="catalog-item" data-catalog-kind="patches" data-catalog-id="${esc(item.id)}"><strong>${esc(item.name)}</strong><p>${esc(item.id)} · 应用顺序 ${esc(item.order)}</p><p>兼容 DSH：${esc(compatibilityLabel(item.versions))}</p><p>SHA-256 ${esc(item.sha256.slice(0, 16))}…</p>${catalogActions('patches', item)}</div>`).join('') || '<p class="meta">暂无补丁</p>'
  $('#plugin-list').innerHTML = state.data.catalog.plugins.map(item => {
    const cover = item.media?.find(media => media.id === item.coverMediaId) ?? item.media?.[0]
    const visual = cover ? `<button class="plugin-cover" data-plugin-gallery="${esc(item.id)}" aria-label="查看 ${esc(item.name)} 截图"><img src="${pluginMediaUrl(item.id, cover.id)}" alt="${esc(item.name)} 插件封面"></button>` : '<div class="plugin-cover plugin-cover-empty" aria-hidden="true">NO PREVIEW</div>'
    return `<div class="catalog-item plugin-catalog-item" data-catalog-kind="plugins" data-catalog-id="${esc(item.id)}">${visual}<div><strong>${esc(item.name)}</strong><p>${esc(item.id)} · ${esc(pluginSourceLabel(item))}</p><p>${esc(item.description || '暂无插件说明')}</p><p>安装内容：${esc(item.spec)}</p><p>已验证：${esc(compatibilityLabel(item.versions))}</p>${item.pendingVersions?.length ? `<p class="pending-compatibility">待验证：${esc(compatibilityLabel(item.pendingVersions))}</p>` : ''}${catalogActions('plugins', item)}</div></div>`
  }).join('') || '<p class="meta">暂无插件</p>'
}

function pluginMediaUrl(pluginId, mediaId) {
  return `/api/catalog/plugins/${encodeURIComponent(pluginId)}/media/${encodeURIComponent(mediaId)}`
}

function renderSharedCache() {
  const cache = state.data.sharedCache
  if (!cache) return
  const storeLabel = ({ workspace: '复用工作区现有仓库', configured: '使用指定共享仓库', managed: '管理器专用共享仓库' })[cache.pnpmStoreSource] ?? '共享仓库'
  $('#shared-cache-summary').innerHTML = [
    ['Corepack 工具', cache.corepack, '同一 pnpm 版本只准备一次'],
    ['npm 下载', cache.npm, '跨实例复用包下载'],
    ['pnpm 内容仓库', cache.pnpmStore, storeLabel],
  ].map(([label, path, detail]) => `<div><strong>${esc(label)}</strong><p>${esc(detail)}</p><code>${esc(path)}</code></div>`).join('')
}

function compatibilityLabel(versionIds) {
  return versionIds?.length ? versionIds.map(versionName).join('、') : '所有已登记版本'
}

function versionSourceSummary(version) {
  if (!version) return '未知来源'
  return version.source?.kind === 'local-git' ? '管理器本地基线（不访问 GitHub）' : '远程 Git（构建时联网）'
}

function catalogActions(kind, item, source = false) {
  const review = kind === 'versions' && item.adapterStatus === 'inherited' ? '<button class="primary" data-catalog-action="review">复核适配器</button>' : ''
  const migrate = kind === 'versions' ? '<button data-catalog-action="plugins">继承 / 确认插件</button>' : ''
  return `<div class="catalog-actions">${source ? '<button data-catalog-action="source">查看源码</button>' : ''}${review}${migrate}<button data-catalog-action="edit">编辑</button><button class="danger-quiet" data-catalog-action="delete" ${item.protected ? 'disabled title="内置项目不能删除"' : ''}>删除</button></div>`
}

function pluginSourceLabel(item) {
  return ({ npm: 'npm 包', git: '受管 Git 源码', local: '本地源码' })[item.source?.kind] || (item.spec.startsWith('link:') ? '本地源码' : 'npm 包')
}

function renderActivity() {
  $('#job-list').innerHTML = state.data.jobs.map(job => `<div class="timeline-item ${esc(job.status)}"><span class="timeline-dot"></span><div><p><strong>${esc(job.type)}</strong> · ${esc(job.subject)} · ${esc(jobStatusLabel(job.status, job.type))}</p><p class="meta">${esc(job.lines.at(-1) || job.error || job.status)}</p>${job.progress !== undefined ? `<div class="job-progress"><progress max="100" value="${esc(job.progress)}"></progress><span>${esc(job.phase || 'Git')} · ${esc(job.progress)}%</span></div>` : ''}${jobControls(job)}<time>${formatTime(job.updatedAt)}</time></div></div>`).join('') || '<p class="meta">暂无后台任务</p>'
  $('#activity-list').innerHTML = state.data.activity.map(item => `<div class="timeline-item"><span class="timeline-dot"></span><div><p>${esc(item.message)}</p><time>${formatTime(item.at)}</time></div></div>`).join('') || '<p class="meta">暂无操作记录</p>'
}

function jobStatusLabel(status, type) {
  if (status === 'running') return type === 'official-download' ? '正在下载…' : '正在执行…'
  return ({ pausing: '正在暂停…', paused: '已暂停', cancelling: '正在取消…', cancelled: '已取消', succeeded: '已完成', failed: '失败' })[status] ?? status
}

function jobControls(job) {
  if (job.type !== 'official-download') return ''
  if (job.status === 'running') return `<div class="job-actions"><button data-job-action="pause" data-job-id="${esc(job.id)}">暂停</button><button class="danger-quiet" data-job-action="cancel" data-job-id="${esc(job.id)}">取消</button></div>`
  if (job.status === 'paused') return `<div class="job-actions"><button class="primary" data-job-action="resume" data-job-id="${esc(job.id)}">继续</button><button class="danger-quiet" data-job-action="cancel" data-job-id="${esc(job.id)}">取消</button></div>`
  if (job.status === 'failed') return `<div class="job-actions"><button data-job-action="resume" data-job-id="${esc(job.id)}">重试</button><button class="danger-quiet" data-job-action="cancel" data-job-id="${esc(job.id)}">清理临时数据</button></div>`
  if (['pausing', 'cancelling'].includes(job.status)) return '<div class="job-actions"><button disabled>处理中…</button></div>'
  return ''
}

function populateForms() {
  const versionOptions = state.data.catalog.versions.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')
  const environmentVersion = $('#environment-form [name=versionId]')
  const selectedEnvironmentVersion = environmentVersion.value
  environmentVersion.innerHTML = versionOptions
  if ([...environmentVersion.options].some(option => option.value === selectedEnvironmentVersion)) {
    environmentVersion.value = selectedEnvironmentVersion
  }
  for (const selector of ['#patch-form', '#plugin-form']) {
    const form = $(selector)
    const selected = selectedValues(form, 'versions')
    renderVersionSelector(form, selected)
  }
}

function renderVersionSelector(form, selected) {
  const selectedIds = new Set(selected)
  const target = form.querySelector('[data-version-options]')
  target.innerHTML = state.data.catalog.versions.map(item => `<label><input type="checkbox" name="versions" value="${esc(item.id)}" ${selectedIds.has(item.id) ? 'checked' : ''}><span><strong>${esc(item.name)}</strong><br><span class="meta">${esc(item.id)}</span></span></label>`).join('') || '<span class="meta">还没有已登记的 DSH 版本</span>'
  updateVersionSelectionSummary(form)
}

function updateVersionSelectionSummary(form) {
  const total = form.querySelectorAll('[name=versions]').length
  const selected = selectedValues(form, 'versions').length
  form.querySelector('[data-version-summary]').textContent = total ? `已选 ${selected} / ${total}` : '无可选版本'
}

function showEnvironmentDialog(environment, { duplicate = false, versionChange = false } = {}) {
  const form = $('#environment-form')
  const editing = Boolean(environment) && !duplicate
  const versionLocked = editing && Boolean(environment?.build)
  form.reset()
  form.elements.editing.value = editing ? environment.id : ''
  form.elements.id.value = editing ? environment.id : ''
  form.elements.id.readOnly = editing
  form.elements.name.value = versionChange ? `${environment.name} · 新版本` : duplicate ? `${environment.name} · 新实例` : environment?.name ?? ''
  const alternateVersion = versionChange
    ? state.data.catalog.versions.filter(item => item.id !== environment.versionId).at(-1)?.id
    : undefined
  form.elements.versionId.value = alternateVersion ?? environment?.versionId ?? state.data.catalog.versions[0]?.id ?? ''
  form.elements.versionId.disabled = versionLocked
  form.elements.target.value = environment?.target ?? 'web'
  form.elements.target.disabled = versionLocked
  form.elements.port.value = editing ? environment.port : nextPort(form.elements.target.value)
  form.elements.profile.value = environment?.profile ?? state.data.settings.defaultProfile
  renderCompatibilityChoices(form.elements.versionId.value, environment)
  updateEnvironmentTarget(form)
  $('#environment-version-lock').hidden = !versionLocked
  $('#environment-dialog-title').textContent = versionChange ? '复制为新版本实例' : duplicate ? '复制为独立实例' : editing ? '配置独立实例' : '新建独立实例'
  if (!$('#environment-dialog').open) $('#environment-dialog').showModal()
}

function updateEnvironmentTarget(form) {
  const desktop = form.elements.target.value === 'desktop'
  const version = state.data.catalog.versions.find(item => item.id === form.elements.versionId.value)
  const supported = version?.recipes?.desktopStart?.file && version.recipes.desktopPrepare
  const desktopPlugins = supportsDesktopPlugins(version)
  form.elements.target.setCustomValidity(desktop && !supported ? '该版本未配置 Desktop 命令适配器' : '')
  form.elements.port.max = desktop ? '65533' : '65535'
  form.elements.profile.disabled = desktop
  $('#environment-profile-field').hidden = desktop
  $('#environment-plugin-field').hidden = desktop && !desktopPlugins
  $('#environment-web-hint').hidden = desktop && !desktopPlugins
  $('#environment-desktop-hint').hidden = !desktop
  $('#environment-desktop-manual-plugins').hidden = !desktop || desktopPlugins
  $('#environment-port-label').textContent = desktop ? '调试起始端口' : '启动端口'
}

function copyForVersionChange() {
  const id = $('#environment-form').elements.editing.value
  const environment = state.data.environments.find(item => item.id === id)
  if (!environment) return
  showEnvironmentDialog(environment, { duplicate: true, versionChange: true })
}

function showCatalogDialog(kind, item, { review = false } = {}) {
  const singular = { versions: 'version', patches: 'patch', plugins: 'plugin' }[kind]
  const form = $(`#${singular}-form`)
  form.reset()
  form.dataset.mode = review ? 'review' : 'edit'
  for (const field of ['name', 'sourceKind', 'sourceRef', 'sourceLocation']) {
    if (form.elements[field]) form.elements[field].disabled = false
  }
  form.elements.editing.value = item?.id ?? ''
  form.elements.id.value = item?.id ?? ''
  form.elements.id.readOnly = Boolean(item)
  if (kind === 'versions') {
    form.elements.name.value = item?.name ?? ''
    form.elements.sourceKind.value = item?.source?.kind ?? 'local-git'
    form.elements.sourceLocation.value = item?.source?.location ?? ''
    form.elements.sourceRef.value = item?.source?.ref ?? ''
    form.elements.recipes.value = JSON.stringify(item?.recipes ?? defaultRecipes, null, 2)
    updateVersionSourceHelp(form.elements.sourceKind.value)
    const title = form.querySelector('h2')
    const submit = form.querySelector('button[type="submit"]')
    title.textContent = review ? `复核 ${item.name} 适配器` : item ? '编辑 DSH 版本基线' : '登记自定义 DSH 版本'
    submit.textContent = review ? '确认复核通过' : item ? '保存版本' : '登记版本'
    form.querySelector('details').open = review
    if (review) {
      for (const field of ['name', 'sourceKind', 'sourceRef', 'sourceLocation']) form.elements[field].disabled = true
      form.querySelector('details').open = true
    }
  } else if (kind === 'patches') {
    form.elements.name.value = item?.name ?? ''
    form.elements.file.value = item?.file ?? ''
    form.elements.order.value = item?.order ?? 100
    form.elements.description.value = item?.description ?? ''
    selectVersions(form, item?.versions?.length ? item.versions : state.data.catalog.versions.map(version => version.id))
  } else {
    form.elements.name.value = item?.name ?? ''
    form.elements.sourceKind.value = item?.source?.kind ?? (item?.spec?.startsWith('link:') ? 'local' : 'npm')
    form.elements.spec.value = item?.source?.kind === 'npm' || !item?.source ? item?.spec ?? '' : ''
    form.elements.gitLocation.value = item?.source?.kind === 'git' ? item.source.location : ''
    form.elements.localLocation.value = item?.source?.kind === 'local' ? item.source.location : (item?.spec?.startsWith('link:') ? item.spec.slice(5) : '')
    form.elements.sourceRef.value = item?.source?.requestedRef ?? item?.source?.ref ?? 'HEAD'
    form.elements.packageName.value = item?.packageName ?? ''
    form.elements.description.value = item?.description ?? ''
    selectVersions(form, item?.versions?.length ? item.versions : state.data.catalog.versions.map(version => version.id))
    updatePluginSourceFields(form.elements.sourceKind.value)
    renderPluginMediaEditor(item)
  }
  if (kind !== 'versions') {
    $(`#${singular}-dialog h2`).textContent = `${item ? '编辑' : '登记'}${{ patches: '补丁', plugins: '插件' }[kind]}`
  }
  $(`#${singular}-dialog`).showModal()
}

function renderPluginMediaEditor(plugin) {
  const editor = $('#plugin-media-editor')
  editor.hidden = !plugin
  editor.dataset.pluginId = plugin?.id ?? ''
  $('#plugin-media-input').value = ''
  $('#plugin-media-list').innerHTML = plugin?.media?.map(media => `<div class="plugin-media-thumb ${media.id === plugin.coverMediaId ? 'cover' : ''}"><button type="button" data-plugin-cover="${esc(media.id)}" title="设为封面"><img src="${pluginMediaUrl(plugin.id, media.id)}" alt="${esc(media.name)}"></button><span>${media.id === plugin.coverMediaId ? '封面' : '截图'}</span><button type="button" class="danger-quiet" data-plugin-media-delete="${esc(media.id)}">删除</button></div>`).join('') || '<p class="meta">尚未添加截图</p>'
}

async function uploadPluginMedia(files) {
  const pluginId = $('#plugin-media-editor').dataset.pluginId
  for (const file of files) {
    await fetch(`/api/catalog/plugins/${encodeURIComponent(pluginId)}/media`, { method: 'PUT', headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) }, body: file }).then(async response => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || '截图上传失败')
    })
  }
  await refresh({ quiet: true })
  const plugin = state.data.catalog.plugins.find(item => item.id === pluginId)
  renderPluginMediaEditor(plugin)
  toast('插件截图已保存')
}

function showPluginGallery(plugin) {
  if (!plugin.media?.length) return
  $('#plugin-gallery-title').textContent = `${plugin.name} · 截图`
  const cover = plugin.media.find(media => media.id === plugin.coverMediaId) ?? plugin.media[0]
  showGalleryMedia(plugin, cover)
  $('#plugin-gallery-thumbnails').innerHTML = plugin.media.map(media => `<button type="button" data-gallery-media="${esc(media.id)}"><img src="${pluginMediaUrl(plugin.id, media.id)}" alt="${esc(media.name)}"></button>`).join('')
  $('#plugin-gallery-dialog').dataset.pluginId = plugin.id
  $('#plugin-gallery-dialog').showModal()
}

function showGalleryMedia(plugin, media) {
  $('#plugin-gallery-image').src = pluginMediaUrl(plugin.id, media.id)
  $('#plugin-gallery-image').alt = `${plugin.name}：${media.name}`
}

function selectVersions(form, values) {
  const selected = new Set(values)
  for (const input of form.querySelectorAll('[name=versions]')) input.checked = selected.has(input.value)
  updateVersionSelectionSummary(form)
}

function updatePluginSourceFields(kind) {
  $$('[data-plugin-source]').forEach(element => { element.hidden = element.dataset.pluginSource !== kind })
  $('#plugin-form [name=spec]').required = kind === 'npm'
  $('#plugin-form [name=gitLocation]').required = kind === 'git'
  $('#plugin-form [name=localLocation]').required = kind === 'local'
  $('#plugin-source-help').textContent = {
    npm: 'npm 来源只保存包 spec；构建实例时由目标 DSH 的插件命令从 registry 安装到该实例 Profile。',
    git: '登记时管理器把指定 Tag/Commit 拉取到本地一次；实例构建时复制独立快照，再由目标 DSH 的插件命令安装。',
    local: '管理器读取本地 package.json；实例构建时复制独立快照，再由目标 DSH 的插件命令安装，运行实例不会直接引用开发目录。',
  }[kind]
}

function updateVersionSourceHelp(kind) {
  $('#version-source-help').textContent = kind === 'local-git'
    ? '实例构建时从这个本地仓库创建独立副本，不访问 GitHub。官方 Tag 请优先使用页面上的“拉取到本地”，无需重复登记。'
    : '这是远程 Git 来源：每次构建实例都会访问该地址。若是官方 Tag，建议改用“拉取到本地”建立缓存基线。'
}

function renderCompatibilityChoices(versionId, environment) {
  const patches = state.data.catalog.patches.filter(item => !item.versions.length || item.versions.includes(versionId))
  const plugins = state.data.catalog.plugins.filter(item => pluginCompatibility(item, versionId) !== 'unsupported')
  $('#environment-patches').innerHTML = choices('patchIds', patches, environment?.patchIds ?? [])
  $('#environment-plugins').innerHTML = choices('pluginIds', plugins, environment?.pluginIds ?? [])
}

function choices(name, items, selected) {
  if (!items.length) return '<span class="meta">此版本没有兼容项</span>'
  return items.map(item => {
    const compatibility = name === 'pluginIds' && pluginCompatibility(item, $('#environment-form [name=versionId]').value) === 'pending' ? ' · 待验证' : ''
    const source = name === 'pluginIds' ? ` · ${pluginSourceLabel(item)}${compatibility}` : ''
    return `<label><input type="checkbox" name="${name}" value="${esc(item.id)}" ${selected.includes(item.id) ? 'checked' : ''}><span><strong>${esc(item.name)}</strong><br><span class="meta">${esc(item.description || item.id)}${esc(source)}</span></span></label>`
  }).join('')
}

function pluginCompatibility(plugin, versionId) {
  if (plugin.versions?.includes(versionId) || !plugin.versions?.length && !plugin.pendingVersions?.length) return 'verified'
  if (plugin.pendingVersions?.includes(versionId)) return 'pending'
  return 'unsupported'
}

function showPluginCompatibilityDialog(version) {
  const form = $('#plugin-compatibility-form')
  form.reset()
  form.elements.targetVersionId.value = version.id
  form.elements.targetVersionName.value = version.name
  const candidates = state.data.catalog.versions.filter(item => item.id !== version.id)
  form.elements.sourceVersionId.innerHTML = candidates.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')
  form.elements.sourceVersionId.value = version.adapterSourceVersionId && candidates.some(item => item.id === version.adapterSourceVersionId)
    ? version.adapterSourceVersionId
    : candidates.at(-1)?.id ?? ''
  renderPluginMigrationChoices(form)
  $('#plugin-compatibility-dialog').showModal()
}

function renderPluginMigrationChoices(form) {
  const sourceVersionId = form.elements.sourceVersionId.value
  const targetVersionId = form.elements.targetVersionId.value
  const plugins = state.data.catalog.plugins.filter(item => pluginCompatibility(item, sourceVersionId) !== 'unsupported')
  $('#plugin-migration-list').innerHTML = plugins.map(item => `<label><input type="checkbox" name="pluginIds" value="${esc(item.id)}" ${pluginCompatibility(item, targetVersionId) !== 'unsupported' ? 'checked' : ''}><span><strong>${esc(item.name)}</strong><br><span class="meta">${esc(item.description || item.id)} · 当前目标状态：${pluginCompatibility(item, targetVersionId) === 'verified' ? '已验证' : pluginCompatibility(item, targetVersionId) === 'pending' ? '待验证' : '未支持'}</span></span></label>`).join('') || '<span class="meta">来源版本没有可继承插件</span>'
  updatePluginMigrationSummary()
}

function updatePluginMigrationSummary() {
  const inputs = $$('#plugin-migration-list [name=pluginIds]')
  $('#plugin-migration-summary').textContent = `已选 ${inputs.filter(input => input.checked).length} / ${inputs.length}`
}

async function savePluginCompatibility(event) {
  event.preventDefault()
  const form = event.currentTarget
  const submitter = event.submitter
  const pluginIds = selectedValues(form, 'pluginIds')
  if (!pluginIds.length) throw new Error('请至少选择一个插件')
  await api(`/api/catalog/versions/${encodeURIComponent(form.elements.targetVersionId.value)}/plugin-compatibility`, {
    method: 'POST',
    body: JSON.stringify({ sourceVersionId: form.elements.sourceVersionId.value, pluginIds, status: submitter?.value ?? 'pending' }),
  })
  $('#plugin-compatibility-dialog').close()
  toast(submitter?.value === 'verified' ? '已批量确认插件兼容' : '已批量继承插件并标记为待验证')
  await refresh({ quiet: true })
}

function nextPort(target) {
  const ports = (type, port) => type === 'desktop' ? [port, port + 1, port + 2] : [port]
  const used = new Set(state.data.environments.flatMap(item => ports(item.target, item.port)))
  used.add(Number(window.location.port))
  let port = state.data.settings.startPort
  const max = target === 'desktop' ? 65533 : 65535
  while (port <= max && ports(target, port).some(candidate => used.has(candidate))) port += 1
  return port <= max ? port : ''
}

function selectedValues(form, name) {
  return [...form.querySelectorAll(`[name=${name}]:checked`)].map(input => input.value)
}

async function saveEnvironment(event) {
  event.preventDefault()
  const form = event.currentTarget
  const desktop = form.elements.target.value === 'desktop'
  const version = state.data.catalog.versions.find(item => item.id === form.elements.versionId.value)
  const payload = {
    editingId: form.elements.editing.value || undefined,
    id: form.elements.id.value,
    name: form.elements.name.value,
    versionId: form.elements.versionId.value,
    target: form.elements.target.value,
    port: Number(form.elements.port.value),
    profile: form.elements.profile.value,
    patchIds: selectedValues(form, 'patchIds'),
    pluginIds: desktop && !supportsDesktopPlugins(version) ? [] : selectedValues(form, 'pluginIds'),
  }
  await api('/api/environments', { method: 'POST', body: JSON.stringify(payload) })
  $('#environment-dialog').close()
  const changedBuiltEnvironment = Boolean(form.elements.editing.value && state.data.environments.find(item => item.id === form.elements.editing.value)?.build)
  toast(desktop ? 'Desktop 实例配置已保存' : changedBuiltEnvironment ? '实例配置已保存；只改插件时点击“同步插件”，补丁变化才需要重建' : '实例配置已保存；点击“构建”安装所选补丁与插件')
  await refresh({ quiet: true })
}

async function environmentAction(card, action) {
  const id = card.dataset.environment
  const environment = state.data.environments.find(item => item.id === id)
  if (action === 'edit') return showEnvironmentDialog(environment)
  if (action === 'duplicate') return showEnvironmentDialog(environment, { duplicate: true })
  if (action === 'open') return window.open(`/api/environments/${encodeURIComponent(id)}/open`, '_blank', 'noopener')
  if (action === 'logs') return openLogs(id)
  if (action === 'delete') return showEnvironmentDelete(environment)
  if (action === 'build') {
    await api(`/api/environments/${encodeURIComponent(id)}/build`, { method: 'POST', body: JSON.stringify({ prepare: true }) })
    const version = state.data.catalog.versions.find(item => item.id === environment.versionId)
    toast(version?.source?.kind === 'local-git'
      ? '构建已开始：从本地源码基线创建实例副本，不会重新访问 GitHub'
      : '构建已开始：此版本登记的是远程 Git 来源，构建会访问远程仓库')
    switchTab('activity')
  } else if (action === 'sync-plugins') {
    await api(`/api/environments/${encodeURIComponent(id)}/plugins/sync`, { method: 'POST' })
    toast('插件同步已开始：只更新此实例的 Profile，不重建 DSH 源码')
    switchTab('activity')
  } else {
    await api(`/api/environments/${encodeURIComponent(id)}/${action}`, { method: 'POST' })
    toast(action === 'stop' ? '环境已停止' : environment.target === 'desktop' ? '正在打开 Desktop，请查看窗口或运行日志' : '环境已启动')
  }
  await refresh({ quiet: true })
}

async function openLogs(id, kind = 'runtime') {
  state.logEnvironment = id
  state.logKind = kind
  const environment = state.data.environments.find(item => item.id === id)
  $('#log-title').textContent = `${environment.name} · 日志`
  $$('.log-tabs button').forEach(button => button.classList.toggle('active', button.dataset.logKind === kind))
  if (!$('#log-dialog').open) $('#log-dialog').showModal()
  const result = await api(`/api/environments/${encodeURIComponent(id)}/logs?kind=${kind}`)
  $('#log-content').textContent = result.content || '暂无日志'
  $('#log-content').scrollTop = $('#log-content').scrollHeight
}

async function registerPatch(event) {
  event.preventDefault()
  const form = event.currentTarget
  const versions = selectedValues(form, 'versions')
  if (!versions.length) throw new Error('请至少选择一个兼容的 DSH 版本')
  await api('/api/catalog/patches', { method: 'POST', body: JSON.stringify({
    id: form.elements.id.value,
    name: form.elements.name.value,
    file: form.elements.file.value,
    versions,
    order: Number(form.elements.order.value),
    description: form.elements.description.value,
  }) })
  $('#patch-dialog').close(); form.reset(); toast('补丁已登记并固定校验值'); await refresh({ quiet: true })
}

async function registerPlugin(event) {
  event.preventDefault()
  const form = event.currentTarget
  const editing = Boolean(form.elements.editing.value)
  const versions = selectedValues(form, 'versions')
  if (!versions.length) throw new Error('请至少选择一个兼容的 DSH 版本')
  await api('/api/catalog/plugins', { method: 'POST', body: JSON.stringify({
    id: form.elements.id.value,
    name: form.elements.name.value,
    spec: form.elements.spec.value,
    sourceKind: form.elements.sourceKind.value,
    sourceLocation: form.elements.sourceKind.value === 'git' ? form.elements.gitLocation.value : form.elements.localLocation.value,
    sourceRef: form.elements.sourceRef.value,
    packageName: form.elements.packageName.value,
    versions,
    description: form.elements.description.value,
  }) })
  $('#plugin-dialog').close()
  form.reset()
  toast(`${editing ? '插件更新' : '插件登记'}任务已开始；当前保留在插件目录，可在“任务与记录”查看进度`)
  await refresh({ quiet: true })
  focusCatalogSection('plugin-catalog-panel')
}

function showRemoveDialog(environment, kind, extensionId) {
  const label = kind === 'patches' ? '补丁' : '插件'
  const name = itemName(kind, extensionId)
  state.pendingRemoval = { environmentId: environment.id, kind, extensionId }
  $('#remove-title').textContent = `从 ${environment.name} 卸载${label}`
  $('#remove-summary').textContent = `${name} 只会从这个实例中移除，其他实例不会变化。`
  $('#remove-detail').textContent = environment.build
    ? kind === 'patches'
      ? '确认后会从官方干净基线自动重建此实例，不会对现有源码做反向强拆。'
      : '确认后只会从此实例的 Profile 中移除插件；不会重建或重新下载 DSH 源码。'
    : '此实例尚未构建，确认后只会更新它的配置。'
  $('#remove-dialog').showModal()
}

async function confirmRemoval() {
  const pending = state.pendingRemoval
  if (!pending) return
  const button = $('#confirm-remove')
  button.disabled = true
  try {
    const result = await api(`/api/environments/${encodeURIComponent(pending.environmentId)}/${pending.kind}/${encodeURIComponent(pending.extensionId)}`, { method: 'DELETE' })
    $('#remove-dialog').close()
    state.pendingRemoval = null
    toast(result.job ? (pending.kind === 'plugins' ? '插件卸载已开始：只更新实例 Profile' : '补丁卸载已开始：实例将自动重建') : '已从未构建实例中移除')
    await refresh({ quiet: true })
    if (result.job) switchTab('activity')
  } finally {
    button.disabled = false
  }
}

async function openSource(versionId, path = '') {
  state.sourceVersion = versionId
  state.sourcePath = path
  const result = await api(`/api/catalog/versions/${encodeURIComponent(versionId)}/source?path=${encodeURIComponent(path)}`)
  const version = state.data.catalog.versions.find(item => item.id === versionId)
  $('#source-title').textContent = `${version.name} · 源码`
  $('#source-path').textContent = result.path || '/'
  $('#source-up').disabled = !result.path
  if (result.type === 'directory') {
    $('#source-content').innerHTML = result.entries.map(entry => `<button class="source-entry" data-source-path="${esc([result.path, entry.name].filter(Boolean).join('/'))}"><span>${entry.type === 'directory' ? 'DIR' : 'FILE'}</span>${esc(entry.name)}</button>`).join('') || '<p class="meta">空目录</p>'
  } else {
    $('#source-content').innerHTML = result.binary ? `<p class="meta">二进制文件或文件超过 300 KB，大小 ${esc(result.size)} 字节。</p>` : `<pre>${esc(result.content)}</pre>`
  }
  if (!$('#source-dialog').open) $('#source-dialog').showModal()
}

function showCatalogDelete(kind, item) {
  state.pendingCatalogDelete = { kind, id: item.id }
  $('#catalog-delete-title').textContent = `删除${{ versions: '版本', patches: '补丁', plugins: '插件' }[kind]}`
  $('#catalog-delete-summary').textContent = `将从管理目录删除“${item.name}”。仍被实例使用时，管理器会拒绝删除；外部补丁文件不会被删除。`
  $('#catalog-delete-dialog').showModal()
}

function showEnvironmentDelete(environment) {
  state.pendingEnvironmentDelete = environment.id
  $('#environment-delete-title').textContent = `删除 ${environment.name}`
  $('#environment-delete-dialog input[value=archive]').checked = true
  $('#environment-delete-dialog').showModal()
}

async function confirmCatalogDelete() {
  const pending = state.pendingCatalogDelete
  if (!pending) return
  await api(`/api/catalog/${pending.kind}/${encodeURIComponent(pending.id)}`, { method: 'DELETE' })
  $('#catalog-delete-dialog').close()
  state.pendingCatalogDelete = null
  toast('目录项已删除')
  await refresh({ quiet: true })
}

async function confirmEnvironmentDelete() {
  if (!state.pendingEnvironmentDelete) return
  const mode = $('#environment-delete-dialog input[name=deleteMode]:checked').value
  await api(`/api/environments/${encodeURIComponent(state.pendingEnvironmentDelete)}?mode=${mode}`, { method: 'DELETE' })
  $('#environment-delete-dialog').close()
  state.pendingEnvironmentDelete = null
  toast(mode === 'archive' ? '实例已归档，数据可恢复' : '实例及其数据已彻底删除')
  await refresh({ quiet: true })
}

async function registerVersion(event) {
  event.preventDefault()
  const form = event.currentTarget
  if (form.dataset.mode === 'review') {
    await api(`/api/catalog/versions/${encodeURIComponent(form.elements.id.value)}/adapter-review`, {
      method: 'POST',
      body: JSON.stringify({ recipes: JSON.parse(form.elements.recipes.value) }),
    })
    $('#version-dialog').close(); form.reset(); toast('命令适配器已复核'); await refresh({ quiet: true })
    return
  }
  await api('/api/catalog/versions', { method: 'POST', body: JSON.stringify({
    id: form.elements.id.value,
    name: form.elements.name.value,
    source: { kind: form.elements.sourceKind.value, location: form.elements.sourceLocation.value, ref: form.elements.sourceRef.value },
    recipes: JSON.parse(form.elements.recipes.value),
  }) })
  $('#version-dialog').close(); form.reset(); toast('DSH 版本已登记'); await refresh({ quiet: true })
}

function switchTab(name) {
  $$('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === name))
  $$('.view').forEach(view => view.classList.toggle('active', view.id === `view-${name}`))
}

function focusCatalogSection(id, { behavior = 'auto' } = {}) {
  switchTab('catalog')
  const section = document.getElementById(id)
  if (!section) return
  $$('.catalog-nav button').forEach(button => {
    const active = button.dataset.catalogTarget === id
    button.classList.toggle('active', active)
    if (active) button.setAttribute('aria-current', 'location')
    else button.removeAttribute('aria-current')
  })
  section.classList.remove('catalog-focus')
  section.scrollIntoView({ behavior, block: 'start' })
  requestAnimationFrame(() => section.classList.add('catalog-focus'))
  clearTimeout(focusCatalogSection.timer)
  focusCatalogSection.timer = setTimeout(() => section.classList.remove('catalog-focus'), 1200)
}

document.addEventListener('click', async event => {
  const tab = event.target.closest('[data-tab]')
  if (tab) switchTab(tab.dataset.tab)
  const opener = event.target.closest('[data-open]')
  if (opener) {
    const type = opener.dataset.open
    if (type === 'environment') showEnvironmentDialog()
    else showCatalogDialog({ version: 'versions', patch: 'patches', plugin: 'plugins' }[type])
  }
  const catalogTarget = event.target.closest('[data-catalog-target]')
  if (catalogTarget) focusCatalogSection(catalogTarget.dataset.catalogTarget)
  const versionAction = event.target.closest('[data-version-action]')
  if (versionAction) {
    const form = versionAction.closest('form')
    const checked = versionAction.dataset.versionAction === 'all'
    for (const input of form.querySelectorAll('[name=versions]')) input.checked = checked
    updateVersionSelectionSummary(form)
  }
  const closer = event.target.closest('[data-close]')
  if (closer) {
    closer.closest('dialog').close()
    if (closer.closest('#remove-dialog')) state.pendingRemoval = null
  }
  const removeButton = event.target.closest('[data-remove-kind]')
  if (removeButton) {
    const card = removeButton.closest('[data-environment]')
    const environment = state.data.environments.find(item => item.id === card.dataset.environment)
    showRemoveDialog(environment, removeButton.dataset.removeKind, removeButton.dataset.removeId)
  }
  const action = event.target.closest('[data-action]')
  if (action) {
    const immediate = ['edit', 'duplicate', 'open', 'logs', 'delete'].includes(action.dataset.action)
    if (!immediate) action.disabled = true
    try { await environmentAction(action.closest('[data-environment]'), action.dataset.action) }
    catch (error) { toast(error.message, true) }
    finally { if (immediate) action.disabled = false }
  }
  const catalogAction = event.target.closest('[data-catalog-action]')
  if (catalogAction) {
    const card = catalogAction.closest('[data-catalog-kind]')
    const kind = card.dataset.catalogKind
    const item = state.data.catalog[kind].find(entry => entry.id === card.dataset.catalogId)
    if (catalogAction.dataset.catalogAction === 'edit') showCatalogDialog(kind, item)
    else if (catalogAction.dataset.catalogAction === 'review') showCatalogDialog(kind, item, { review: true })
    else if (catalogAction.dataset.catalogAction === 'plugins') showPluginCompatibilityDialog(item)
    else if (catalogAction.dataset.catalogAction === 'delete') showCatalogDelete(kind, item)
    else if (catalogAction.dataset.catalogAction === 'source') openSource(item.id).catch(error => toast(error.message, true))
  }
  const galleryButton = event.target.closest('[data-plugin-gallery]')
  if (galleryButton) {
    const plugin = state.data.catalog.plugins.find(item => item.id === galleryButton.dataset.pluginGallery)
    if (plugin) showPluginGallery(plugin)
  }
  const galleryMedia = event.target.closest('[data-gallery-media]')
  if (galleryMedia) {
    const plugin = state.data.catalog.plugins.find(item => item.id === $('#plugin-gallery-dialog').dataset.pluginId)
    const media = plugin?.media?.find(item => item.id === galleryMedia.dataset.galleryMedia)
    if (plugin && media) showGalleryMedia(plugin, media)
  }
  const coverButton = event.target.closest('[data-plugin-cover]')
  if (coverButton) {
    const pluginId = $('#plugin-media-editor').dataset.pluginId
    await api(`/api/catalog/plugins/${encodeURIComponent(pluginId)}/media/${encodeURIComponent(coverButton.dataset.pluginCover)}/cover`, { method: 'POST' })
    await refresh({ quiet: true })
    renderPluginMediaEditor(state.data.catalog.plugins.find(item => item.id === pluginId))
  }
  const mediaDelete = event.target.closest('[data-plugin-media-delete]')
  if (mediaDelete) {
    const pluginId = $('#plugin-media-editor').dataset.pluginId
    await api(`/api/catalog/plugins/${encodeURIComponent(pluginId)}/media/${encodeURIComponent(mediaDelete.dataset.pluginMediaDelete)}`, { method: 'DELETE' })
    await refresh({ quiet: true })
    renderPluginMediaEditor(state.data.catalog.plugins.find(item => item.id === pluginId))
  }
  const reviewButton = event.target.closest('[data-review-version]')
  if (reviewButton) {
    const item = state.data.catalog.versions.find(entry => entry.id === reviewButton.dataset.reviewVersion)
    if (item) showCatalogDialog('versions', item, { review: true })
  }
  const sourceEntry = event.target.closest('[data-source-path]')
  if (sourceEntry) openSource(state.sourceVersion, sourceEntry.dataset.sourcePath).catch(error => toast(error.message, true))
  const logButton = event.target.closest('[data-log-kind]')
  if (logButton && state.logEnvironment) {
    try { await openLogs(state.logEnvironment, logButton.dataset.logKind) }
    catch (error) { toast(error.message, true) }
  }
  const downloadButton = event.target.closest('[data-download-tag]')
  if (downloadButton) {
    downloadButton.disabled = true
    try {
      await api(`/api/official/tags/${encodeURIComponent(downloadButton.dataset.downloadTag)}/download`, { method: 'POST' })
      toast(`${downloadButton.dataset.downloadTag} 已加入下载任务`)
      await refresh({ quiet: true })
    } catch (error) {
      toast(error.message, true)
      downloadButton.disabled = false
    }
  }
  const jobButton = event.target.closest('[data-job-action]')
  if (jobButton) {
    jobButton.disabled = true
    try {
      await api(`/api/jobs/${encodeURIComponent(jobButton.dataset.jobId)}/${jobButton.dataset.jobAction}`, { method: 'POST' })
      toast(({ pause: '正在暂停下载', resume: '正在继续或重试下载', cancel: '正在取消并清理下载' })[jobButton.dataset.jobAction])
      await refresh({ quiet: true })
    } catch (error) {
      toast(error.message, true)
      jobButton.disabled = false
    }
  }
})

$('#environment-form [name=versionId]').addEventListener('change', event => {
  renderCompatibilityChoices(event.target.value)
  updateEnvironmentTarget(event.target.form)
})
$('#environment-form [name=target]').addEventListener('change', event => {
  const form = event.target.form
  if (!form.elements.editing.value) form.elements.port.value = nextPort(event.target.value)
  updateEnvironmentTarget(form)
})
$('#settings-form').addEventListener('submit', event => saveSettings(event).catch(error => toast(error.message, true)))
$('#settings-form').addEventListener('input', () => { state.settingsDirty = true })
$('#desktop-threadmap-form').addEventListener('submit', async event => {
  event.preventDefault()
  const form = event.currentTarget
  const button = form.querySelector('[type=submit]')
  const status = $('#desktop-threadmap-status')
  button.disabled = true
  status.textContent = '正在检测 Desktop 版本、下载并校验安装包…'
  try {
    const { desktopVersion, pluginVersion } = await api('/api/desktop/threadmap/install', {
      method: 'POST',
      body: JSON.stringify({ desktopExe: form.elements.desktopExe.value.trim(), dshHome: form.elements.dshHome.value.trim() }),
    })
    status.textContent = `已为 DSH Desktop ${desktopVersion} 安装 ThreadMap ${pluginVersion}。重新打开 Desktop 后，在会话右栏进入 ThreadMap。`
  } catch (error) {
    status.textContent = error.message
    toast(error.message, true)
  } finally {
    button.disabled = false
  }
})
$('#theme-toggle').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'))
$('#environment-form').addEventListener('submit', event => saveEnvironment(event).catch(error => toast(error.message, true)))
$('#copy-for-version-change').addEventListener('click', copyForVersionChange)
$('#patch-form').addEventListener('submit', event => registerPatch(event).catch(error => toast(error.message, true)))
$('#plugin-form').addEventListener('submit', event => registerPlugin(event).catch(error => toast(error.message, true)))
$('#plugin-form [name=sourceKind]').addEventListener('change', event => updatePluginSourceFields(event.target.value))
$('#plugin-media-input').addEventListener('change', event => uploadPluginMedia([...event.target.files]).catch(error => toast(error.message, true)))
for (const form of [$('#patch-form'), $('#plugin-form')]) {
  form.addEventListener('change', event => {
    if (event.target.matches('[name=versions]')) updateVersionSelectionSummary(form)
  })
}
$('#version-form').addEventListener('submit', event => registerVersion(event).catch(error => toast(error.message, true)))
$('#plugin-compatibility-form').addEventListener('submit', event => savePluginCompatibility(event).catch(error => toast(error.message, true)))
$('#plugin-compatibility-form [name=sourceVersionId]').addEventListener('change', event => renderPluginMigrationChoices(event.target.form))
$('#plugin-migration-list').addEventListener('change', updatePluginMigrationSummary)
$$('[data-plugin-migration-action]').forEach(button => button.addEventListener('click', () => {
  const checked = button.dataset.pluginMigrationAction === 'all'
  $$('#plugin-migration-list [name=pluginIds]').forEach(input => { input.checked = checked })
  updatePluginMigrationSummary()
}))
$('#version-form [name=sourceKind]').addEventListener('change', event => updateVersionSourceHelp(event.target.value))
$('#refresh').addEventListener('click', () => refresh())
$('#check-official-tags').addEventListener('click', async event => {
  event.currentTarget.disabled = true
  try {
    await api('/api/official/check', { method: 'POST' })
    toast('正在检查官方 Tag')
    await refresh({ quiet: true })
  } catch (error) {
    toast(error.message, true)
    event.currentTarget.disabled = false
  }
})
$('#confirm-remove').addEventListener('click', () => confirmRemoval().catch(error => toast(error.message, true)))
$('#confirm-catalog-delete').addEventListener('click', () => confirmCatalogDelete().catch(error => toast(error.message, true)))
$('#confirm-environment-delete').addEventListener('click', () => confirmEnvironmentDelete().catch(error => toast(error.message, true)))
$('#source-up').addEventListener('click', () => {
  const parent = state.sourcePath.split('/').slice(0, -1).join('/')
  openSource(state.sourceVersion, parent).catch(error => toast(error.message, true))
})

applyTheme(document.documentElement.dataset.theme, { persist: false })
await refresh()
state.poll = setInterval(() => refresh({ quiet: true }), 3000)
