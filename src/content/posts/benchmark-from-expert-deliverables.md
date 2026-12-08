---
title: "分享｜从高质量成果出发，构造领域 benchmark"
published: 2026-12-08
description: "分享 James Zhu 的思路：从专家成果中提取任务和验收标准，构造领域评测。"
tags: [分享, AI, 评测, Benchmark]
category: 阅读分享
lang: zh-CN
draft: false
---

分享 James Zhu 的[《从 P vs NP 聊聊造 benchmark》](https://x.com/JamesZhu1102/status/2129974615502209272)。作者建议从专家已经交付的成果出发，寻找模型难以完成、结果却能可靠验证的任务。

做法可以概括为三步：

1. **找成果：** 确认任务已有可行解。
2. **写验收：** 提取需求与检查标准，再让模型独立完成任务。
3. **跑评测：** 观察模型失败或钻规则漏洞的行为，继续修正验证器。

这让领域专家积累的成品有了另一种用途：作为构建评测的起点。不过，验收规则仍需要专家审查，不能只看模型是否拿到高分。

> 来源：James Zhu（@JamesZhu1102），《从 P vs NP 聊聊造 benchmark》，2026 年 12 月 8 日（北京时间）发表于 X。本文为简短导读。[阅读原文及讨论](https://x.com/JamesZhu1102/status/2129974615502209272)
