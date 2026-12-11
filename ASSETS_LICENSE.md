# 原创虚拟形象版权声明 / Original Character Assets License

**Copyright © 2026 vonzoxo (https://x.com/vonzoxo). All Rights Reserved.**

## 适用范围 / Scope

本声明适用于本仓库中所有与原创虚拟形象 **Pandeer-chan（Pandeer-chan-Q）** 相关的美术设计与图像资产，包括但不限于：

- `public/characters/Pandeer-chan-Q/**`（全部透明拆分图层、头像缩略图与图层清单）
- `docs/preview.png`、`docs/preview-explode.png`（含原创形象的项目演示预览图）
- 任何其他由作者创作的 Pandeer-chan 形象立绘、拆分素材或衍生视觉内容

> **重要说明**：上述原始虚拟形象美术资产**不适用**根目录 [LICENSE](./LICENSE) 中的 GNU AGPL-3.0 协议，作者保留全部著作权与商业权利（**All Rights Reserved**）。

---

## 允许事项 / Permitted Uses

- 仅允许在下载/克隆本仓库后，于**个人本地环境**运行、学习、调试与体验 `Pandeer-chan Live2D Studio` 的技术功能。
- 在保留作者署名（`vonzoxo` / `https://x.com/vonzoxo`）与原始水印的前提下，可用于非商业性质的技术评测、学习笔记或项目介绍。

## 禁止事项 / Prohibited Uses

未经作者 **[vonzoxo](https://x.com/vonzoxo)** 事先书面授权，**严禁**将 `Pandeer-chan` 虚拟形象及上述资产用于以下任何行为：

1. **禁止商业用途**：包括但不限于付费售卖、商业广告、带货推广、收费课程/付费软件内置、商业 SaaS 服务或任何直接/间接盈利活动。
2. **禁止虚拟主播直播与内容变现**：严禁直接提取或使用 `Pandeer-chan-Q` 形象在 Bilibili、YouTube、Twitch、抖音等平台进行直播（无论是否开启打赏）或制作盈利视频。
3. **禁止单独提取与二次分发**：严禁将 `public/characters/Pandeer-chan-Q/layers/` 中的拆分图层、头像或表情图单独打包上传、二次分发、二改换色后冒充原创角色。
4. **禁止用于 AI 模型训练**：严禁将上述原创角色图像用于训练 LoRA、微调模型或生成商业衍生图。

---

## 如何合规使用本开源项目？

本项目的**全部代码、WebGL2 渲染引擎、OBS 同步服务与 `nb3-live2d-character-creator` Skill** 均基于 **GNU AGPL-3.0** 开源（详见 [LICENSE](./LICENSE)）。

如果你希望基于本项目进行公开部署、个人直播或二次开发，请：
1. 删除或替换 `public/characters/Pandeer-chan-Q/`；
2. 放入你自己原创或已获合法授权的新角色包（`public/characters/<你的角色ID>/`），并更新 `public/characters/index.json`；
3. 遵守根目录 [LICENSE](./LICENSE) 的 AGPL-3.0 开源条款。

如需获取 `Pandeer-chan` 形象的商业授权，请联系作者：**https://x.com/vonzoxo**。

---

## 其他演示角色包说明 / Community Demo Character Packs

本仓库同时内置了 `public/characters/DeepSeek-Maid/` 与 `public/characters/Claude-Ojou-sama/` 两个开源演示角色包，用于展示本引擎对不同头身比（长发兽耳女仆 / 纯人类古典大小姐）及 `nb3-live2d-character-creator` Skill 拆图流水线的适配能力：

- **非官方声明（Unofficial Fan-Made Demo）**：上述两个角色均为**粉丝向社区演示角色**，仅用于开源技术展示与学习交流，**与 DeepSeek、Anthropic 及任何对应品牌方无官方隶属或背书关系**；相关商标名称归其各自权利人所有，请勿将其用于商业用途或冒充官方形象。
- **使用说明**：欢迎用于非商业学习、测试与技术演示；如需商业直播或商业分发，请替换为完全归属您自己的原创形象。
