Plan: rm/1.0.0_build_game_map

目标
- 将 rm/1.0.0_build_game_map.md 描述的场景布局转化为可运行的 MVP 骨架，包含 Prep（备战）场景与 Battle（对战）场景，具备 5x2 的格子区、双方头像区等基本结构，并可切换场景。 

范围
- 场景骨架：PrepScene、BattleScene；网格布局工具 GridLayout；数据模型 CardModel、CardSlot；场景切换与事件总线交互（EventBus）。
- 与现有 Phasers 框架的对接：通过现有 EventBus 在 Vue 与 Phaser 之间进行事件通信。 
- MVP 骨架不包含深度美术资源，采用占位图形实现布局。 

交付物（草案）
- Plan 文档：plan.md（当前文档）
- 需求计划：plan/1.0.0_build_game_map_plan.md
- 源码骨架：src/game/scenes/PrepScene.ts、BattleScene.ts
- 数据模型：src/game/models/CardModel.ts、CardSlot.ts
- 网格布局工具：src/game/core/GridLayout.ts
- 场景注册与启动：修改 src/game/main.ts 以加载新场景
- 事件清单：src/game/EventBus.ts 的使用示例与注释

时间线（初版）
- Milestone 1：需求对齐与场景草图（1-2 天）
- Milestone 2：数据模型与网格布局（3-4 天）
- Milestone 3：BattleScene 骨架与场景切换（3-5 天）
- Milestone 4：集成测试与验收（2-3 天）

验收标准
- PrepScene 和 BattleScene 能渲染 5x2 的格子区，以及双方头像区域的占位元素
- 场景切换（Prep -> Battle）可正常进行，且卡牌格区域保持一致
- 基本的出牌/放置接口可供后续实现对战逻辑

风险与缓解
- 风险：对需求理解不一致
  缓解：通过明确的场景参数表来固定网格、坐标与命名
- 风险：Vue 与 Phaser 的通信契约未完全明确
  缓解：在草案阶段锁定一份事件清单，并在实现中严格遵循

后续步骤
- 一旦确认，将逐步实现上述草案中的各个文件，确保 MVP 能跑通。 
