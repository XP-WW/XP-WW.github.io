import { normalizeCaption } from '../photoCaption.js'
import { places } from '../data/places.js'
import { validTakenAt } from '../photoTimeline.js'

// 令牌只在当前页面的模块内存中使用，避免出现在响应式状态、URL 或浏览器存储中。
const owner = 'XP-WW'
const ownerId = 127263448
const repo = '/repos/XP-WW/XP-WW.github.io'
let credential = ''

export const isPublisher = () => Boolean(credential)
export function signOut() {
  credential = ''
}

async function github(token, path, body) {
  const headers = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token }
  if (body) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch('https://api.github.com' + path, {
      method: body ? 'POST' : 'GET', headers,
      body: body && JSON.stringify(body),
      cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(body ? 90000 : 20000),
    })
  } catch {
    throw new Error(body?.variables?.input ? '未收到提交结果，请先查看仓库再决定是否重试。' : '无法连接 GitHub，请检查网络后重试。')
  }
  if (response.status === 401) {
    if (credential === token) signOut()
    throw new Error('令牌无效或已过期，请重新验证。')
  }
  if (response.status === 429 || (!response.ok && response.headers.get('x-ratelimit-remaining') === '0')) {
    throw new Error('GitHub 请求次数已达上限，请稍后再试。')
  }
  if (response.status === 403 || response.status === 404) {
    throw new Error('没有仓库权限，请检查所选仓库和 Contents 读写权限。')
  }
  if (response.status === 409 || response.status === 422) {
    throw new Error('文件已存在或提交冲突，请检查仓库或更换标题。')
  }
  if (!response.ok) throw new Error('GitHub 请求失败（' + response.status + '），请稍后再试。')
  return response.json()
}

export async function signIn(value) {
  const token = value.trim()
  if (!/^github_pat_[a-zA-Z0-9_]+$/.test(token)) throw new Error('请使用 GitHub 细粒度个人访问令牌。')
  const user = await github(token, '/user')
  if (user.id !== ownerId || user.login !== owner) throw new Error('仅限 XP-WW 账号发布照片。')
  const repository = await github(token, repo)
  if (repository.owner?.id !== ownerId || !repository.permissions?.push) {
    throw new Error('请确认你有博客仓库的写入权限。')
  }
  credential = token
}

export function validTitle(title) {
  return /^[\p{L}\p{M}\p{N} _，。、（）()·-]{1,60}$/u.test(title.trim())
}

// 在同一版本中检查重名并提交照片和描述，远程分支有新提交时由 GitHub 拒绝覆盖。
const albumQuery = `query {
  repository(owner: "XP-WW", name: "XP-WW.github.io") {
    ref(qualifiedName: "refs/heads/main") {
      target { ... on Commit {
        oid
        file(path: "photos") { object { ... on Tree { entries { name type } } } }
      } }
    }
  }
}`
const commitMutation = `mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}`

function encode(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取照片或描述失败，请重新选择。'))
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.readAsDataURL(blob)
  })
}

export async function publishPhoto({
  title, photo, description, existing, place = existing?.place || '', takenAt = existing?.takenAt || '',
}) {
  const token = credential
  if (!token) throw new Error('请先验证站长身份。')
  if (!existing && (!validTitle(title) || !photo)) throw new Error('请选择照片并填写有效标题。')
  if (place && !places.some(item => item.name === place)) throw new Error('请从公开足迹中选择地点。')
  if (takenAt && !validTakenAt(takenAt)) throw new Error('请填写有效的拍摄年月或日期。')
  const name = existing ? existing.id : title.trim() + '.jpg'
  const note = name + '.txt'
  const location = name + '.place.txt'
  const date = name + '.date.txt'
  const caption = normalizeCaption(description)
  const album = await github(token, '/graphql', { query: albumQuery })
  const head = album.data?.repository?.ref?.target
  const entries = head?.file?.object?.entries
  if (album.errors || !entries) throw new Error('无法读取相册，请检查仓库权限后再试。')
  const files = new Set(entries.map(item => item.name))
  if (existing) {
    if (!entries.some(item => item.name === name && item.type === 'blob')) throw new Error('照片已移除，请刷新照片墙。')
  } else if ([name, note, location, date].some(file => files.has(file))) {
    throw new Error('文件已存在，请更换标题。')
  }

  const additions = []
  const deletions = []
  if (!existing) additions.push({ path: 'photos/' + name, contents: await encode(photo) })
  // 只更新本次编辑的字段，其他旁文件保持不变。
  for (const [file, value, previous] of [
    [note, caption, existing?.description], [location, place, existing?.place], [date, takenAt, existing?.takenAt],
  ]) {
    if (value === (previous || '')) continue
    const path = 'photos/' + file
    if (value) additions.push({ path, contents: await encode(new Blob([value + '\n'])) })
    else if (files.has(file)) deletions.push({ path })
  }
  if (!additions.length && !deletions.length) throw new Error('没有可保存的修改，请刷新照片墙。')

  const input = {
    branch: { repositoryNameWithOwner: 'XP-WW/XP-WW.github.io', branchName: 'main' },
    expectedHeadOid: head.oid,
    message: { headline: (existing ? 'photos: 更新照片信息 ' : 'photos: ') + title.trim() },
    fileChanges: { additions, deletions },
  }
  const result = await github(token, '/graphql', { query: commitMutation, variables: { input } })
  if (result.errors?.some(error => error.type === 'FORBIDDEN')) throw new Error('请检查令牌的 Contents 读写权限。')
  const sha = result.data?.createCommitOnBranch?.commit?.oid
  if (!sha) throw new Error('提交失败，请检查分支是否已更新及令牌的 Contents 读写权限。')
  return sha
}
