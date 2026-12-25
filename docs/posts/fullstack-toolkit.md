---
title: 全栈程序员的一周：我的技术栈与工具盘点
date: 2026-12-24
category: 技术
tag:
  - 全栈
  - 技术栈
  - 工具
---

工作之后，我的日常被需求、代码评审和线上问题切割成碎片。这篇文章盘点我作为全栈程序员日常高频使用的技术栈和工具——不是炫技，而是每隔一段时间复盘一次自己的工具箱，看看哪些值得继续投入。

<!-- more -->

## 前端：Vue 为主，React 为辅

工作中主技术栈是 **Vue 3 + TypeScript + Vite**：

- 组合式 API + `<script setup>` 已经是肌肉记忆
- 状态管理直接用 Pinia，不再碰 Vuex
- UI 库视项目而定，Element Plus / Ant Design Vue 都用过

React 主要用于维护一些老项目和接手的开源模块，Hooks 的心智模型和 Vue 的组合式 API 相通，切换成本不高。

```ts
// 一个典型的 Vue 3 组合式函数：封装接口请求
import { ref, watchEffect } from 'vue'

export function useFetch<T>(url: string) {
  const data = ref<T | null>(null)
  const loading = ref(true)
  const error = ref<Error | null>(null)

  watchEffect(async () => {
    loading.value = true
    try {
      data.value = await fetch(url).then(r => r.json())
    } catch (e) {
      error.value = e as Error
    } finally {
      loading.value = false
    }
  })

  return { data, loading, error }
}
```

## 后端：Node.js 最快，Java 最稳

- **Node.js（NestJS / Express）**：和前端共用 TypeScript 类型，中小型项目开发效率极高
- **Java（Spring Boot）**：公司主力，生态成熟，适合复杂业务和长周期维护
- **Go**：写过一些 CLI 工具和边缘服务，编译快、部署只要一个二进制文件，体验很好

## 数据库与缓存

MySQL 是主存储，设计表结构时越来越倾向于**先想查询场景再定字段**。Redis 用来做缓存和分布式锁，PostgreSQL 在个人项目上用得越来越多——JSONB 和丰富的索引类型真香。

## 离不开的工具

- **编辑器**：VS Code + Vim 插件，Remote-SSH 开发是刚需
- **终端**：iTerm2 + zsh，配上 starship 提示符
- **容器**：Docker Desktop + docker compose，本地环境一键起
- **API 调试**：Apifox / curl，视心情切换
- **AI 助手**：写代码、读源码、起名字都在用，效率提升明显，但要保持自己的判断

## 下一步想深入的方向

1. 服务端渲染与边缘渲染（Nuxt / SSR 原理）
2. 可观测性建设（日志、链路、指标三件套）
3. 给个人项目补齐测试——这是目前最明显的短板

工具会过时，但**理解问题、拆解问题**的能力会沉淀下来。保持学习，保持输出。
