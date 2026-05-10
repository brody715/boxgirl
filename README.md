# Boxgirl: The Slime Wars

## 声明

本项目是对 [Boxhead 2Play Rooms](https://www.crazymonkeygames.com/Boxhead-2Play-Rooms.html) 玩法与体验的个人复刻练习，仅供个人学习、研究与技术验证使用。项目不用于商业发布、售卖或侵犯原作品权益。

## 项目简介

**Boxgirl: The Slime Wars** 是一个 2.5D 街机生存射击游戏。核心玩法参考经典 *Boxhead 2Play*：玩家在竞技场中抵御一波波敌人，通过连续击杀维持连击、提升武器等级、收集补给，并尽可能存活更久。

项目使用 Phaser Canvas 实现，视觉风格为体素 / 像素 3D 的二次元动作射击风格，同时支持桌面键盘操作和移动端触控操作，并预留 Tauri 桌面端与 Android 打包能力。

在线体验地址：[https://game.brody715.com/boxgirl/index.html](https://game.brody715.com/boxgirl/index.html)

![Boxgirl 标题界面](docs/game.png)

## 功能特性

- 2.5D 等距视角竞技场，使用 atlas 资源加载地面、角色、史莱姆、道具、武器和 UI。
- 波次生存玩法，包含基础史莱姆、疾风史莱姆、重甲史莱姆、远程火焰史莱姆和 Boss 类型敌人。
- 连击系统驱动得分倍率和武器等级提升。
- 武器升级时会在装备栏上方显示绿色弹出提示，例如 `Pistol + Fast Fire`。
- 武器包括手枪、UZI、霰弹枪、手榴弹、油桶、火箭筒、轨道枪和空袭。
- 支持弹药箱、医疗箱、爆炸油桶、击退、爆炸、火焰区域和多种 projectile 效果。
- 桌面端支持键盘操作，移动端支持虚拟摇杆、右侧开火和底部装备栏切换。
- 菜单、游戏结束界面和运行时 UI 均使用项目内 v3 atlas / bg 资源。
- 已接入 AI 生成的标题页 BGM 和主游戏 BGM，并提供游戏内音量设置面板，可分别调节 BGM 与音效大小。

## 操作方式

桌面端：

- 移动：`WASD` 或方向键
- 开火：`Space`
- 切换武器：数字键 `1`-`8`

移动端：

- 屏幕左侧：虚拟摇杆，控制移动和朝向
- 屏幕右侧：开火 / 放置类操作
- 底部装备栏：点击整个武器按钮区域切换武器

## 技术栈

- [Phaser 3](https://phaser.io/)：Canvas 游戏运行时
- [Vite](https://vite.dev/)：开发服务器与 Web 构建
- [TypeScript](https://www.typescriptlang.org/)：主要开发语言
- [Tauri 2](https://tauri.app/)：桌面端与 Android 打包目标

## 项目结构

```text
src/
  config/          游戏常量、武器配置
  entities/        玩家、敌人、子弹、掉落物
  resources/       统一资源加载器
  scenes/          启动、菜单、游戏、Game Over 场景
  systems/         连击、波次、武器、音效系统
  utils/           地图生成和触控控制

public/assets/v3/
  textures/atlas/  角色、史莱姆、地面、UI、武器等运行时 atlas
  textures/bg/     菜单和 Game Over 背景图
  audios/bgm/       AI 生成的标题页和主游戏循环 BGM

docs/
  image.png        README 宣传图
  game.png         README 标题界面图
```

## 本地开发

安装依赖：

```bash
pnpm install
```

启动 Web 开发服务器：

```bash
pnpm dev
```

构建 Web 版本：

```bash
pnpm build
```

预览构建产物：

```bash
pnpm preview
```

## Native 构建

启动 Tauri 开发模式：

```bash
pnpm tauri dev
```

构建桌面端包：

```bash
pnpm tauri build
```

Android 相关脚本：

```bash
pnpm tauri:android:dev
pnpm tauri:android:build
pnpm tauri:android:debug
```

## 资源说明

游戏运行时美术资源主要从 `public/assets/v3/textures/atlas` 加载。代码中通过 `src/resources/ResourceLoader.ts` 统一管理 atlas key、frame 名称和显示缩放。

游戏 BGM 位于 `public/assets/v3/audios/bgm`，当前包含 AI 生成的标题页音乐和主游戏音乐。音效仍由运行时代码合成。

后续新增 gameplay 资源时，尽量不要在场景或实体代码中直接硬编码资源路径；应优先通过 `ResourceLoader` 统一接入。
