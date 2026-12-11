# 角色包架构说明（Single-Folder Character Pack）

所有虚拟形象已统一为**单目录角色包**，全部存放在 `public/characters/` 下，**无需修改任何 TypeScript 源码、无需重新编译**即可新增或热插拔角色：

```text
public/characters/
├── index.json                  # 角色包索引（开发服与 OBS 服还会自动扫描新目录）
├── character.schema.json       # JSON Schema（IDE 自动补全与字段校验）
└── <角色ID>/
    ├── character.json          # 角色配置（支持最小化精简配置或完整配置）
    ├── avatar.png              # 顶部切换器与头像缩略图（建议 256×256）
    └── layers/
        ├── manifest.json       # 可选：图层 bbox 信息
        └── *.png               # 透明 RGBA 分层图片（只放该角色拥有的部位）
```

## 最小化角色配置示例

如果新角色没有尾巴/鹿角/背包，表情和互动动作也较少，只需填写必要字段，其余会自动降级兜底：

```json
{
  "$schema": "../character.schema.json",
  "id": "MyCharacter",
  "name": "MyCharacter",
  "layers": [
    { "id": "back_hair", "label": "后发", "visible": true, "explode": [-120, 0] },
    { "id": "body_base", "label": "身体", "visible": true, "explode": [0, 80] },
    { "id": "head", "label": "头部", "visible": true, "explode": [0, -50] },
    { "id": "hair_bangs", "label": "刘海", "visible": true, "explode": [0, -110] }
  ],
  "expressions": [
    { "id": "default", "label": "😊 微笑" },
    { "id": "happy", "label": "😆 开心" }
  ],
  "actions": [
    { "id": "headpat", "label": "💕 摸摸头" }
  ]
}
```

## 使用 Agent Skill 自动拆解新角色

项目内置了 `.agents/skills/nb3-live2d-character-creator/SKILL.md`，在 Antigravity 或兼容 Agent 中直接提供一张立绘并要求「按规范拆解为 Live2D 角色包」即可全自动生成并接入。
