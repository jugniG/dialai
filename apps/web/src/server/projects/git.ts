import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'

const run = promisify(execFile)

const IDENTITY = [
  '-c',
  'user.name=DialSite',
  '-c',
  'user.email=builder@dialsite.local',
]

async function git(cwd: string, args: string[]): Promise<string> {
  const { stdout } = await run('git', [...IDENTITY, ...args], {
    cwd,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  })
  return stdout
}

export async function ensureRepo(cwd: string): Promise<void> {
  try {
    await fs.access(path.join(cwd, '.git'))
    return
  } catch {
    await git(cwd, ['init', '-b', 'main'])
  }
}

export async function commitAll(cwd: string, message: string): Promise<string> {
  await ensureRepo(cwd)
  await git(cwd, ['add', '-A'])
  await git(cwd, ['commit', '--allow-empty', '-m', message])
  return (await git(cwd, ['rev-parse', 'HEAD'])).trim()
}

export async function commitCount(cwd: string): Promise<number> {
  try {
    const out = await git(cwd, ['rev-list', '--count', 'HEAD'])
    return Number(out.trim())
  } catch {
    return 0
  }
}

export async function revertLastCommit(cwd: string): Promise<void> {
  if ((await commitCount(cwd)) <= 1) {
    throw new Error('There is no earlier version to go back to yet.')
  }
  await git(cwd, ['revert', 'HEAD', '--no-edit'])
}

export async function rollbackToHead(cwd: string): Promise<void> {
  await git(cwd, ['reset', '--hard', 'HEAD'])
  await git(cwd, ['clean', '-fd'])
}
