---
title: SemVer 语义化版本与 npm 版本控制
description: 从主次修订号、先行版本到 npm 依赖范围与锁文件，理解版本号如何表达兼容性。
pubDate: 2026-08-24
category: 技术
kind: tech
readingMinutes: 7
---

SemVer（Semantic Versioning，语义化版本）是一套软件版本命名规范。它让版本号不只是发布编号，也能表达一次更新的变化程度和兼容性。

本文基于 [Semantic Versioning 2.0.0 中文规范](https://semver.org/lang/zh-CN/) 和 npm 使用的 [node-semver](https://github.com/npm/node-semver) 实现。

## 1. SemVer 版本格式

一个完整的语义化版本由主版本号、次版本号和修订号组成：

```text
MAJOR.MINOR.PATCH
  1  .  2  .  3
```

- **主版本号（MAJOR）**：发生不兼容的 API 变更时递增。
- **次版本号（MINOR）**：以向后兼容的方式新增功能时递增。
- **修订号（PATCH）**：进行向后兼容的问题修复时递增。

例如，`1.4.2` 升级到 `1.5.0` 表示增加了兼容的新功能；升级到 `2.0.0` 则意味着使用方可能需要修改代码。

在 `0.y.z` 阶段，软件通常仍处于初始开发期，公共 API 可能随时变化。`1.0.0` 则用于界定稳定的公共 API。

## 2. 先行版本与构建元数据

SemVer 还支持先行版本（Prerelease）和构建元数据（Build Metadata）：

```text
1.2.3-alpha.1+20230315
│ │ │ └──┬───┘ └───┬───┘
│ │ │  先行版本    构建元数据
└─┴─┴─ 主版本、次版本、修订号
```

- **先行版本**：写在短横线之后，例如 `1.0.0-alpha.1`、`1.0.0-beta.2`、`1.0.0-rc.1`。它的优先级低于对应的正式版本。
- **构建元数据**：写在加号之后，例如 `1.0.0+20230315`。它可以区分不同构建，但不参与版本优先级比较。

因此，`1.0.0-rc.1` 低于 `1.0.0`；而 `1.0.0+build.1` 和 `1.0.0+build.2` 在 SemVer 优先级上相同。

## 3. 使用 semver 库校验版本

Node.js 项目可以直接使用 `semver` 库解析版本号：

```javascript
const semver = require("semver");

console.log(semver.valid("1.0.0"));         // "1.0.0"
console.log(semver.valid("1.2.3-alpha.1")); // "1.2.3-alpha.1"
console.log(semver.valid("v1.0.0"));        // "1.0.0"
console.log(semver.valid("1.0"));           // null
```

严格的 SemVer 版本号不包含 `v` 前缀，但 node-semver 为兼容历史用法，会忽略开头的 `v` 或 `=`。如果只接受规范字符串，可以额外比较输入值和 `semver.valid()` 的返回值。

`semver.satisfies(version, range)` 可以判断某个版本是否满足指定范围：

```javascript
console.log(semver.satisfies("1.5.0", ">=1.0.0 <2.0.0")); // true
console.log(semver.satisfies("2.0.0", ">=1.0.0 <2.0.0")); // false
```

## 4. npm 中的版本范围

npm 在 `package.json` 中使用 SemVer 范围描述可接受的依赖版本。

| 写法 | 含义 | 示例解析 |
| --- | --- | --- |
| `^` | 不改变最左侧非零版本号 | `^1.2.3` 等价于 `>=1.2.3 <2.0.0` |
| `~` | 指定次版本时，只接受修订号更新 | `~1.2.3` 等价于 `>=1.2.3 <1.3.0` |
| `>` | 大于指定版本 | `>1.2.3` |
| `<` | 小于指定版本 | `<1.2.3` |
| `>=` | 大于或等于指定版本 | `>=1.2.3` |
| `<=` | 小于或等于指定版本 | `<=1.2.3` |
| `-` | 包含两端的版本区间 | `1.2.3 - 1.3.0` |
| `*` | 任意非先行版本 | `*` |

最常见的是 `^` 和 `~`：

```json
{
  "dependencies": {
    "lodash": "^4.17.20",
    "express": "~4.17.1"
  }
}
```

- `^4.17.20` 接受 `>=4.17.20 <5.0.0` 的版本。
- `~4.17.1` 接受 `>=4.17.1 <4.18.0` 的版本。

需要特别注意 `0.x` 版本：`^0.2.3` 只接受 `>=0.2.3 <0.3.0`，而 `^0.0.3` 只接受 `>=0.0.3 <0.0.4`。

## 5. latest 是发布标签

`latest` 不是 SemVer 范围，而是 npm registry 的默认发布标签（dist-tag）。执行 `npm install package-name` 时，npm 默认安装 `latest` 指向的版本。

项目也可以发布 `beta`、`next`、`canary` 等标签：

```bash
npm publish --tag beta
npm install package-name@beta
```

标签只是版本的别名，不代表版本之间的大小关系。

## 6. package.json 与锁文件

`package.json` 中的范围表达“允许安装哪些版本”，`package-lock.json` 则记录一次解析得到的精确依赖树。将锁文件提交到版本库，可以让开发、CI 和部署环境安装一致的依赖版本。

在 CI 中使用 `npm ci` 时，如果锁文件与 `package.json` 不一致，命令会直接失败，而不会自动修改锁文件。这比普通的 `npm install` 更适合可复现构建。

可以把两者简单理解为：版本范围定义升级边界，锁文件固定当前结果。
