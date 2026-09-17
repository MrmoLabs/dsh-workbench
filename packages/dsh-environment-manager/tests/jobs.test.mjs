import assert from 'node:assert/strict'
import test from 'node:test'
import { JobManager } from '../src/services/jobs.mjs'

async function waitFor(jobs, id, status) {
  for (let index = 0; index < 100; index += 1) {
    const job = jobs.get(id)
    if (job.status === status) return job
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  throw new Error(`任务未进入状态 ${status}`)
}

test('download jobs expose progress and can pause then resume', async () => {
  const jobs = new JobManager()
  let attempt = 0
  const job = jobs.create('official-download', 'dsh-v-test', async (log, { signal }) => {
    attempt += 1
    log(attempt === 1 ? 'Receiving objects: 42% (42/100)' : 'Receiving objects: 100% (100/100)')
    if (attempt === 1) {
      await new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }))
    }
  })
  await new Promise(resolve => setTimeout(resolve, 0))
  jobs.pause(job.id)
  const paused = await waitFor(jobs, job.id, 'paused')
  assert.equal(paused.progress, 42)
  assert.equal(paused.phase, 'Receiving objects')
  jobs.resume(job.id)
  const complete = await waitFor(jobs, job.id, 'succeeded')
  assert.equal(complete.progress, 100)
  assert.equal(attempt, 2)
})

test('cancelling a paused download runs partial-data cleanup', async () => {
  const jobs = new JobManager()
  let cleaned = false
  const job = jobs.create('official-download', 'dsh-v-cancel', async (_log, { signal }) => {
    await new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }))
  }, { onCancel: async () => { cleaned = true } })
  await new Promise(resolve => setTimeout(resolve, 0))
  jobs.pause(job.id)
  await waitFor(jobs, job.id, 'paused')
  await jobs.cancel(job.id)
  assert.equal(jobs.get(job.id).status, 'cancelled')
  assert.equal(cleaned, true)
})

test('failed downloads can retry or clean partial data', async () => {
  const jobs = new JobManager()
  let attempt = 0
  let cleaned = false
  const job = jobs.create('official-download', 'dsh-v-retry', async () => {
    attempt += 1
    if (attempt === 1) throw new Error('network unavailable')
  }, { onCancel: async () => { cleaned = true } })
  await waitFor(jobs, job.id, 'failed')
  jobs.resume(job.id)
  await waitFor(jobs, job.id, 'succeeded')
  assert.equal(attempt, 2)

  const failed = jobs.create('official-download', 'dsh-v-clean', async () => { throw new Error('network unavailable') }, { onCancel: async () => { cleaned = true } })
  await waitFor(jobs, failed.id, 'failed')
  await jobs.cancel(failed.id)
  assert.equal(jobs.get(failed.id).status, 'cancelled')
  assert.equal(cleaned, true)
})
