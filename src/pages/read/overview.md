---
layout: ../../layouts/Reader.astro
title: "阅读目录"
source: "docs/11-手册/05-自动化手册/README.md"
---

# 从这里认识HiveFlow

你在群里报告“导出少了一页”后，可以拿到真实问题编号，随时知道谁在处理、改完能不能试用。HiveFlow把反馈调查、任务整理、修改、检查和结果通知串成一条可核对的自动化开发流水线。

项目负责人（Director）负责设定范围，并在需要决策的节点审批——比如决定是否采纳、先看代码还是做到约定环境可试用。日常步骤在已批准的范围内自动衔接。

## 第一次来，先读这三篇

1. [HiveFlow是什么](/flow/read/introduction/)：为什么要把开发者反馈接成自动化流水线。
2. [一条反馈怎样处理](/flow/read/workflow/)：跟着“导出缺页”案例走完调查、审批、开发、验收和通知。
3. [完整案例与对话](/flow/read/owner-commands/)：看群里提问、审批回复与交付回执的真实对话节奏。

## 按你要做的事继续读

|你想了解什么|从哪里开始|
|---|---|
|我在开发者群里反馈问题|[怎样在群里反馈](/flow/read/user-guide/)|
|我要让日常研发自动推进|[原生自动化](/flow/read/automation/)|
|我需要设定审批边界与交付终点|[采纳与授权](/flow/read/authorization/)、[两种交付](/flow/read/delivery/)|
|我想了解流水线用了哪些工具|[角色与工具](/flow/read/adapters/)|
|我想接入自己的项目|[接入流水线](/flow/read/acceptance/)|
|我想速查术语和常见问题|[术语与常见问题](/flow/read/glossary/)|

## Director怎样审批

Director预先批准目标、项目、权限、环境和交付终点。符合条件的任务按约定自动推进；遇到需要采纳、调整范围、PR待审后决定是否合并部署，或出现新风险时，提交Director审批。

依赖审批的后续步骤先等待，批准后沿已有成果继续。已经批准的同范围例行步骤不重复确认，已有修改和有效检查直接复用，不从头开发。

在蜂巢采用的工具分工中，Hermes协调远程开发机上的Codex；Director也可以直接在MacMini上与Codex协同开发。具体分工见[角色与工具](/flow/read/adapters/)。

## 需要接入和维护时再查这些内容

- [事项状态](/flow/read/status/)：看清评审决定、处理进度和正式登记三个独立维度。
- [交付与回执](/flow/read/receipts/)：了解阶段回执、按批次发版公告和防重发核对。
- [采纳交接](/flow/read/adoption/)：换会话或换机器时怎样安全认领、接棒和恢复。
- [调查与恢复](/flow/read/recovery/)：任务中断、超时或结果不明时怎样查原事实。
- [反馈接收要点](/flow/read/group-intake/)、[安全与隐私](/flow/read/security/)、[执行前须知](/flow/read/agents/)：供负责接入和运行的人查阅。

网站的版本和取材说明见[内容来源与网站维护](/flow/read/contributing/)。公开参考项目和网站源码均采用Apache-2.0许可，具体见各仓库的LICENSE与NOTICE。
