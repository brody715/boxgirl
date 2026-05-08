# Boxgirl — MVP1 Spec

> 复刻经典 Flash 游戏 Boxhead: The Zombie Wars (aka Boxhead 2Play)
> 目标平台：移动端 Web（PWA），16:9 竖屏，后打包原生

---

## 1. 原始游戏完整流程

从 SWF 解包素材（376 sprites, 147 texts, 34 sounds, 63 scripts）反推的完整游戏：

### 1.1 场景流转

```
Intro → Main Menu → Select World → Loading → Game → Debrief → Highscores
                   ↳ Instructions   ↳ Series  ↳ Options    ↳ Death Match
```

### 1.2 Main Menu（主菜单）

- SINGLE PLAY — 单人模式，选地图
- COOPERATIVE — 双人合作，同屏
- DEATH MATCH — PvP 对战，计分数制（First to 5/10/20/50）
- INSTRUCTIONS — 操作说明
- OPTIONS — 设置
- VIEW TRAILER — 预告片

### 1.3 Options（设置）

| 选项 | 说明 |
|------|------|
| Object Collision | ON/OFF — 僵尸碰撞、假墙、油桶碰撞，关闭后丧失高分资格 |
| Devils | ON/OFF — 恶魔是否出现，关闭后丧失高分资格 |
| Friendly Fire | ON/OFF — 友军伤害开关（油桶伤害始终有效） |
| Game Speed | SLOW / NORMAL / FAST — 速度 x0.5 / x1 / x2 |
| Controls | 自定义按键（重定义九宫格 0-9、P 暂停等） |

### 1.4 Select World（18 张地图）

| # | 名称 | # | 名称 | # | 名称 |
|---|------|---|------|---|------|
| 1 | BOXY | 7 | CASTLE | 13 | MASSIVE |
| 2 | MAZEY | 8 | BIG BOXY | 14 | THIN LINE |
| 3 | GLADIATOR | 9 | RECTY | 15 | 4 CASTLES |
| 4 | STRIP | 10 | PATCHY | 16 | THE STRIPS |
| 5 | TIGHT | 11 | FOREST BOX | 17 | BIG ONE |
| 6 | COLUMNS | 12 | TIGHT 2 | 18 | (unnamed) |

### 1.5 Game 核心玩法

```
                        ┌──────────────────────────┐
                        │        GAME LOOP          │
                        │                           │
  Wave Start ──→ Kill All Enemies ──→ Wave Clear   │
       │              │                    │        │
       │         Pickups Drop             │        │
       │         (ammo/health/armor)      │        │
       │              │                    │        │
       └──────────────┴────────────────────┘        │
                        │                           │
              New Weapon Unlock (kill milestones)    │
              Upgrades (90+ via combo kills)         │
                        └──────────────────────────┘
```

**难度等级：** Beginner → Intermediate → Expert → Nightmare

**波次递进：**
- 每波僵尸数量递增
- 后期混合僵尸 + 恶魔
- Nightmare 难度更快更多

### 1.6 武器系统（12 种）

| Key | 武器 | 说明 |
|-----|------|------|
| 1 | Pistol | 手枪，无限弹药，基础伤害 |
| 2 | UZI | 乌兹冲锋枪，高速连射 |
| 3 | Shotgun | 霰弹枪，扇形散射 |
| 4 | Barrel | 油桶放置，射击引爆 |
| 5 | Rocket | 火箭筒，爆炸范围伤害 |
| 6 | Grenade | 手榴弹，抛物线投掷 |
| 7 | Mine | 地雷，放置后敌人触发 |
| 8 | Railgun | 轨道炮，穿透直线 |
| 9 | ChargePack | 充电包，蓄力攻击 |
| 0 | SmartBomb | 智能炸弹，全屏清场 |
| - | Devastator | 毁灭者，最强武器 |
| - | FakeWall | 假墙放置，地形改造 |

**弹药管理：** 每种武器独立弹药，击杀掉落补充。手枪无限弹药。

### 1.7 敌人系统

| 敌人 | 行为 | 伤害 | 速度 |
|------|------|------|------|
| Zombie | 追踪玩家，接触攻击 | 中等 | 慢 |
| Devil | 保持距离，发射火球 | 高 | 中 |

**AI 状态机：** idle → chase → attack → retreat（受伤/被击退）

**4 方向精灵：** 正面/背面/侧面/顶面（top-down 视角）

### 1.8 掉落系统

- 弹药补给（按武器类型）
- 生命恢复（Health）
- 护甲（Armor）
- 击杀一定数量的僵尸掉落

### 1.9 升级系统（90+ Upgrades）

通过 combo 连续击杀解锁升级，改变属性数值：
- 伤害提升、射速提升、弹匣扩容
- 移速提升、生命上限
- 每种武器独立升级线

### 1.10 HUD

- 血量条 + 护甲条
- 当前武器 + 弹药数
- 分数 + 击杀数
- 波次指示
- 武器切换栏（0-9）

---

## 2. MVP1 范围定义

**目标：** 跑通完整游戏闭环，单人模式，1 张地图，2 种敌人，3 种武器。

### 2.1 MVP1 包含

| 模块 | 范围 |
|------|------|
| 场景 | Boot → Menu → Game → GameOver（4 个完整场景） |
| 地图 | 1 张（BOXY），tilemap 方式渲染 |
| 玩家 | 8 方向移动 + 射击，双摇杆触控 |
| 武器 | Pistol + UZI + Shotgun（3 种） |
| 敌人 | Zombie（近战）+ Devil（远程火球） |
| 波次 | 递增波次，每波敌人数量 +2 |
| 掉落 | 弹药 + 生命 |
| HUD | 血量、弹药、分数、波次 |
| 音效 | 射击、爆炸、拾取、受伤 |
| 存储 | localStorage 最高分 |

### 2.2 MVP1 不包含

- 双人模式 / Death Match
- 武器解锁进度（MVP1 直接可用 3 种武器）
- 90+ 升级系统
- 地图选择（只做 1 张）
- Options 设置面板
- 在线排行榜
- 剩余 9 种武器
- ChargePack / 蓄力类武器
- 假墙放置

---

## 3. 技术架构

### 3.1 项目结构

```
src/
├── main.ts                  # Phaser Game 配置 + 启动
├── config/
│   ├── weapons.ts           # 武器数据配置
│   ├── enemies.ts           # 敌人数据配置
│   ├── waves.ts             # 波次配置
│   └── constants.ts         # 全局常量（分辨率/物理参数）
├── scenes/
│   ├── BootScene.ts         # 资源加载 + 进度条
│   ├── MenuScene.ts         # 主菜单
│   ├── GameScene.ts         # 核心游戏场景（主循环）
│   └── GameOverScene.ts     # 结算展示
├── entities/
│   ├── Player.ts            # 玩家（移动 + 射击 + 动画）
│   ├── Enemy.ts             # 敌人基类
│   ├── Zombie.ts            # 僵尸（继承 Enemy）
│   ├── Devil.ts             # 恶魔（继承 Enemy）
│   ├── Bullet.ts            # 子弹（玩家 + 敌人）
│   └── Pickup.ts            # 掉落物
├── systems/
│   ├── WaveManager.ts       # 波次控制
│   ├── WeaponManager.ts     # 武器切换 + 射击逻辑
│   ├── ScoreManager.ts      # 计分
│   └── ObjectPool.ts        # 对象池（子弹复用）
└── utils/
    ├── touch.ts             # 双摇杆触控
    └── storage.ts           # localStorage 封装
```

### 3.2 核心类关系

```
GameScene
  ├── Player (Phaser.Physics.Arcade.Sprite)
  │     └── WeaponManager (持有当前武器，管理弹药)
  ├── Phaser.Physics.Arcade.Group<Zombie>
  ├── Phaser.Physics.Arcade.Group<Devil>
  ├── Phaser.Physics.Arcade.Group<Bullet>    (玩家子弹)
  ├── Phaser.Physics.Arcade.Group<Bullet>    (敌人火球)
  ├── Phaser.Physics.Arcade.Group<Pickup>
  ├── WaveManager (控制波次生成)
  └── ScoreManager (分数 + combo)
```

### 3.3 物理碰撞矩阵

```
Player   ↔ WorldBounds   (受限地图内)
Player   ↔ MapWalls      (tilemap 碰撞层)
Bullet   ↔ MapWalls      (子弹撞墙消失)
Bullet   ↔ Zombie/Devil  (子弹对敌人伤害)
Fireball ↔ Player        (敌人火球伤玩家)
Zombie   ↔ Player        (接触伤害)
Player   ↔ Pickup        (拾取)
Enemy    ↔ MapWalls      (敌人受限于地图)
```

### 3.4 数据流

```
┌──────────┐   shoot()   ┌──────────────┐   bullet hit   ┌──────────┐
│  Player  │ ──────────→ │ WeaponManager │ ──────────────→ │  Enemy   │
│          │             │              │                 │          │
│  hp      │             │ currentWeapon │                 │ hp -= dmg│
│  speed   │             │ ammo[]        │                 │          │
└──────────┘             └──────────────┘                 └──────────┘
                                                               │
                                                    onDeath()  │
                                                               ▼
┌──────────┐   Enemy killed  ┌──────────────┐
│  Score   │ ←────────────── │   DropTable  │ ──→ spawn Pickup
│  Manager │                 │              │
└──────────┘                 └──────────────┘
```

---

## 4. 移动端适配

### 4.1 操控方案

```
┌──────────────────────────────┐
│  HUD (血量/弹药/波次)        │
│                              │
│                              │
│        [游戏区域]             │
│                              │
│                              │
│  ┌─────┐          ┌─────┐   │
│  │ 左   │          │ 右  │   │
│  │摇杆  │          │摇杆  │   │
│  │移动  │          │射击  │   │
│  └─────┘          └─────┘   │
│                              │
│  武器选择栏                  │
└──────────────────────────────┘
```

- **左摇杆：** 移动（八方向），相对触控，触摸区域左下 1/4 屏幕
- **右摇杆：** 瞄准 + 射击（360 度方向），触摸区域右下 1/4 屏幕
- **武器切换：** 底部水平滚动条，点击切换
- **暂停按钮：** 左上角

### 4.2 双摇杆实现思路

```typescript
// 左摇杆返回 normalized 方向向量 (dx, dy)，控制 Player 速度
// 右摇杆返回角度 (radians)，每帧自动向该方向射击
// 武器有 fireRate (ms)，在 update 中通过 game.time 控制射击间隔
```

### 4.3 分辨率策略

- 设计分辨率：720 x 1280（16:9 竖屏）
- `Phaser.Scale.FIT` + `CENTER_BOTH`
- Canvas 渲染，`image-rendering: pixelated`（像素风格）

---

## 5. 资源导入计划

从 SWF 解码素材中提取：

| 素材 | 来源 | 格式 |
|------|------|------|
| 玩家精灵 | DefineSprite_842 (CThing_Creature_Player) | 4 方向 spritesheet |
| 僵尸精灵 | DefineSprite_844 (CThing_Creature_Zombie) 含 Skin/Body | 4 方向 spritesheet |
| 恶魔精灵 | DefineSprite_843 (CThing_Creature_Devil) 含 Skin/Body | 4 方向 spritesheet |
| 子弹 | DefineSprite_812 (CThing_Shot_Bullet) | single frame |
| 火球 | DefineSprite_817 (CThing_Shot_FireBall) | animation |
| 油桶 | DefineSprite_805 (CThing_Object_Barrel) | single frame |
| 掉落物 | DefineSprite_809 (CThing_Object_Pickup) | single frame |
| 特效 | 命中/爆炸/血池/烟雾 等 | animation |
| 音效 | 手枪/UZI/霰弹/爆炸/拾取/僵尸/受伤 | mp3/wav |
| 地图 | ROOM_Single 系列 → 需要还原 tile 数据 | tilemap JSON |

> **注意：** SWF 素材是矢量形状（shapes），需要导出为 PNG spritesheet 才能在 Phaser 中使用。这一步需要额外处理（如用 FFDec / JPEXS 批量导出，或者手动按原素材的尺寸重绘）。

---

## 6. 实施步骤

### Phase 1：裸跑闭环（3 种武器 + 2 种敌人 + 1 张地图）

1. **资源导出** — 用 JPEXS/FFDec 批量导出核心 PNG spritesheet
2. **BootScene** — 加载 spritesheet + 音效，进度条
3. **碰撞世界** — 手动搭建 BOXY 地图 tilemap（先用色块占位）
4. **Player** — 8 方向移动 + 4 方向动画 + 双摇杆操控
5. **WeaponManager** — Pistol/UZI/Shotgun 3 武器 + 弹药管理
6. **Zombie** — AI 追踪 + 接触攻击 + 受击反馈
7. **Devil** — AI 保持距离 + 火球远程 + 受击反馈
8. **WaveManager** — 波次递增生成
9. **Pickup** — 掉落表 + 拾取逻辑
10. **HUD** — 血量/弹药/分数/波次
11. **GameOver** — 结算 + 最高分
12. **Menu** — 开始按钮 + 最高分展示

### Phase 2：完整功能（后续版本）

- 更多武器 + 升级系统
- 全部 18 张地图
- 音效/音乐
- 双人模式
- Settings 面板
- 在线排行榜

---

## 7. 关键设计决策

| 决策 | 选择 | 理由 |
|------|------|------|
| 碰撞检测 | Arcade Physics | Boxhead 全是 AABB 碰撞，不需要 Matter.js 的力/扭矩 |
| 敌人 AI | 有限状态机 | 简单可预测，idle→chase→attack→retreat 足够 |
| 地图格式 | Phaser Tilemap (JSON) | 编辑器和工具链成熟，支持 collision layer |
| 子弹管理 | ObjectPool | 高频创建/销毁，需要对象池避免 GC 停顿 |
| 存档 | localStorage | 只存最高分，不需要 IndexedDB/SQLite |
| 渲染 | Canvas (非 WebGL) | 像素风格不需要 GPU 后处理，Canvas 兼容性更好 |
