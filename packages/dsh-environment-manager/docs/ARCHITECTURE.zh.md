# 环境管理器结构

## 源码分层

```text
src/
  cli.mjs                    组合依赖、解析启动参数
  core/                      无业务状态的基础能力
    command.mjs              子进程与 Windows 命令包装
    defaults.mjs             默认目录与内置目录项
    portable-paths.mjs       便携路径编码、迁移与旧路径兼容
    shared-cache.mjs         Corepack、npm、pnpm 共享下载层
    util.mjs                 校验、哈希、原子写入
  persistence/
    store.mjs                manager.json、目录项与实例状态
  services/
    environment-manager.mjs  构建、启动、停止、归档实例
    jobs.mjs                 后台任务状态
    official-source.mjs      官方 Tag 检查与本地基线
    plugin-source.mjs        npm、Git、本地插件来源
  http/
    server.mjs               HTTP API 与静态页面
public/                      无构建步骤的管理页面
tests/                       与源码层对应的 Node 测试
```

依赖方向固定为 `cli/http -> services/persistence -> core`。`core` 不依赖业务服务，持久化层不依赖 HTTP，避免 UI、磁盘状态和构建流程互相穿透。

## 可移动数据模型

默认管理数据位于项目内的 `.runtime/environment-manager/`。便携复制会带走版本基线、实例配置、用户数据和管理状态，但排除可以重建的源码工作副本、依赖链接、日志与临时缓存。

`manager.json` 不再保存项目内部的盘符绝对路径：

- `@workspace/...`：相对于项目根目录。
- `@data/...`：相对于管理数据目录。
- 外部用户目录：继续保存绝对路径，因为管理器无法安全猜测另一台电脑上的对应位置。

在另一台电脑或另一个目录启动时，管理器会展开新路径，清除旧电脑的进程 PID 和构建记录，并将原有实例标记为需要重建。实例的 Session、Profile、凭据和设置仍保存在随便携副本复制的 `dsh-home/` 中。

已构建实例的 `node_modules` 包含 pnpm 创建的 Windows Junction，不能作为便携数据。`create-portable-copy.cmd` 会跳过依赖链接、实例源码副本和临时目录；目标电脑重建实例时会基于随副本携带的源码基线、补丁与共享内容仓库重新生成这些机器相关内容。

## 共享与隔离边界

共享：官方源码基线、Corepack 版本、npm 下载缓存、pnpm 内容寻址 Store。

隔离：源码工作副本、补丁结果、`DSH_HOME`、Profile、插件状态、Session、凭据、设置、临时目录、端口和进程。
