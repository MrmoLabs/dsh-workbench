import { EventEmitter } from 'node:events'
import { makeId, nowIso } from '../core/util.mjs'

export class JobManager extends EventEmitter {
  constructor() {
    super()
    this.jobs = new Map()
  }

  list() {
    return [...this.jobs.values()].map(job => this.publicJob(job)).slice(-30).reverse()
  }

  get(id) {
    const job = this.jobs.get(id)
    if (!job) throw new Error(`找不到任务：${id}`)
    return this.publicJob(job)
  }

  create(type, subject, work, options = {}) {
    const job = {
      id: makeId('job-'),
      type,
      subject,
      status: 'running',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      lines: [],
      work,
      onCancel: options.onCancel,
    }
    this.jobs.set(job.id, job)
    this.run(job)
    return this.publicJob(job)
  }

  run(job) {
    job.status = 'running'
    job.error = undefined
    job.requestedStatus = undefined
    job.controller = new AbortController()
    const log = value => {
      for (const line of String(value).split(/[\r\n]+/).filter(Boolean)) {
        job.lines.push(line)
        const progress = [...line.matchAll(/(\d{1,3})%/g)].at(-1)
        if (progress) {
          job.progress = Math.min(100, Number(progress[1]))
          job.phase = line.replace(/\s*\(.*$/, '').replace(/:\s*\d+%.*$/, '').trim()
        }
      }
      job.lines = job.lines.slice(-500)
      job.updatedAt = nowIso()
      this.emit('changed', this.publicJob(job))
    }
    queueMicrotask(async () => {
      try {
        await job.work(log, { signal: job.controller.signal })
        job.status = 'succeeded'
      } catch (error) {
        if (job.requestedStatus === 'paused') {
          job.status = 'paused'
          log('下载已暂停，已下载的数据会保留')
        } else if (job.requestedStatus === 'cancelled') {
          job.status = 'cancelled'
          log('下载已取消，临时数据已清理')
        } else {
          job.status = 'failed'
          job.error = error instanceof Error ? error.message : String(error)
          log(job.error)
        }
      } finally {
        job.controller = undefined
        job.updatedAt = nowIso()
        this.emit('changed', this.publicJob(job))
      }
    })
  }

  pause(id) {
    const job = this.jobs.get(id)
    if (!job) throw new Error(`找不到任务：${id}`)
    if (job.status !== 'running') throw new Error('只有运行中的任务可以暂停')
    job.requestedStatus = 'paused'
    job.status = 'pausing'
    job.updatedAt = nowIso()
    job.controller.abort('paused')
    return this.publicJob(job)
  }

  resume(id) {
    const job = this.jobs.get(id)
    if (!job) throw new Error(`找不到任务：${id}`)
    if (!['paused', 'failed'].includes(job.status)) throw new Error('只有已暂停或失败的任务可以继续')
    this.run(job)
    return this.publicJob(job)
  }

  async cancel(id) {
    const job = this.jobs.get(id)
    if (!job) throw new Error(`找不到任务：${id}`)
    if (!['running', 'pausing', 'paused', 'failed'].includes(job.status)) throw new Error('该任务不能取消或清理')
    job.requestedStatus = 'cancelled'
    if (job.controller) {
      job.status = 'cancelling'
      job.controller.abort('cancelled')
    } else {
      await job.onCancel?.()
      job.status = 'cancelled'
    }
    job.updatedAt = nowIso()
    this.emit('changed', this.publicJob(job))
    return this.publicJob(job)
  }

  publicJob(job) {
    return {
      id: job.id,
      type: job.type,
      subject: job.subject,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      error: job.error,
      progress: job.progress,
      phase: job.phase,
      lines: [...job.lines],
    }
  }
}
