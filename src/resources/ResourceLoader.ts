import Phaser from 'phaser';

export const ASSET_KEYS = {
  ui: 'atlas_ui',
  menuBg: 'bg_open_screen',
  gameOverBg: 'bg_game_over',
  player: 'atlas_character_b',
  ground: 'atlas_ground_base',
  groundDecor: 'atlas_ground_decoration',
  groundTransition: 'atlas_ground_transition',
  placeables: 'atlas_placeables',
  weaponUiIcons: 'atlas_weapon_ui',
  slimeBasic: 'atlas_slime_basic',
  slimeSwift: 'atlas_slime_swift',
  slimeBulwark: 'atlas_slime_bulwark',
  slimeEmber: 'atlas_slime_ember',
  slimeKing: 'atlas_slime_king',
  bullet: 'bullet',
  fireball: 'fireball',
  explosionParticle: 'explosion_particle',
  settingsIcon: 'icon_settings',
  exitIcon: 'icon_exit',
  titleBgm: 'bgm_title',
  gameBgm: 'bgm_game',
} as const;

type ImageSpec = {
  key: string;
  path: string;
};

type AtlasSpec = {
  key: string;
  texturePath: string;
  atlasPath: string;
};

type AudioSpec = {
  key: string;
  path: string;
};

type SvgSpec = {
  key: string;
  path: string;
};

const V3_ATLAS_BASE = 'assets/v3/textures/atlas';

const directionFrames = {
  e: 'idle/e_000.png',
  se: 'idle/se_000.png',
  s: 'idle/s_000.png',
  sw: 'idle/sw_000.png',
  w: 'idle/w_000.png',
  nw: 'idle/nw_000.png',
  n: 'idle/n_000.png',
  ne: 'idle/ne_000.png',
} as const;

export const ASSET_FRAMES = {
  ui: {
    open: {
      title: 'screen-open/title-boxgirl.png',
      subtitle: 'screen-open/sub-title-slime-world.png',
      startPrimary: 'screen-open/btn-staret-primary.png',
      startSecondary: 'screen-open/btn-start-2.png',
      highScore: 'screen-open/btn-high-score.png',
      emptyButton: 'screen-open/btn-no-text.png',
      handleLeft: 'screen-open/handle-left-corner.png',
      handleMiddle: 'screen-open/handle-middile.png',
      handleRight: 'screen-open/handle-right-corner.png',
    },
    gameOver: {
      title: 'screen-game-over/title-game-over.png',
      labelScore: 'screen-game-over/label-score.png',
      labelWave: 'screen-game-over/label-wave.png',
      labelBest: 'screen-game-over/label-best.png',
      retry: 'screen-game-over/btn-retry.png',
      menu: 'screen-game-over/btn-menu.png',
    },
  },
  player: directionFrames,
  slime: directionFrames,
  placeable: {
    ammo: 'ammo-box_idle_000.png',
    barrel: 'barrel_idle_000.png',
    firePatch: 'fire-patch_idle_000.png',
    health: 'health-box_idle_000.png',
    mines: 'mines_idle_000.png',
  },
  ground: {
    base: [
      'sand-light-clean.png',
      'sand-mottled.png',
      'sand-warm-clean.png',
      'sand-cracked.png',
    ],
    edge: [
      'grass-clover.png',
      'grass-dark-clean.png',
      'grass-light-clean.png',
      'grass-sand-speckled.png',
    ],
    transition: [
      'grass-east-sand-west-variant.png',
      'grass-north-sand-south.png',
      'grass-southeast-corner.png',
      'grass-southwest-corner.png',
      'grass-southwest-sand-northeast.png',
      'grass-west-sand-east.png',
      'grass-with-sand-islands.png',
      'grass-with-sand-patches.png',
      'sand-north-grass-south.png',
      'sand-west-grass-east.png',
      'sand-with-grass-corners.png',
      'sand-with-grass-islands.png',
    ],
    decoration: [
      'flower-blue-cluster.png',
      'flower-white-cluster.png',
      'flower-yellow-single.png',
      'grass-clover-cluster.png',
      'grass-short-reeds.png',
      'sand-patch-light.png',
      'stone-pebbles-small.png',
      'stone-rubble-gray.png',
    ],
    sandTexture: [
      'sand-patch-light.png',
      'sand-scatter-light.png',
      'sandstone-pavers-large.png',
      'sandstone-pavers-scattered.png',
      'sandstone-tiles-small.png',
    ],
    centerDecoration: [
      'dirt-patch-brown.png',
      'flower-gray-cluster.png',
      'flower-white-cluster.png',
      'grass-clover-cluster.png',
      'grass-creeping-vines.png',
      'sand-scatter-light.png',
      'slime-drops-small.png',
      'stone-pebbles-small.png',
    ],
    edgeDecoration: [
      'flower-blue-cluster.png',
      'flower-mixed-cluster.png',
      'flower-white-cluster.png',
      'flower-yellow-single.png',
      'grass-broadleaf-bush.png',
      'grass-short-reeds.png',
      'grass-tall-reeds.png',
      'stone-rubble-gray.png',
    ],
  },
  weaponUi: {
    pistol: 'pistol_000.png',
    uzi: 'uzi_000.png',
    shotgun: 'shotgun_000.png',
    grenade: 'grenade_000.png',
    barrel: 'barrel_000.png',
    rocket: 'rocket_000.png',
    railgun: 'railgun_000.png',
    airstrike: 'airstrike_000.png',
  },
} as const;

export const ASSET_SCALES = {
  player: 0.29,
  pickup: 0.3,
  barrel: 0.32,
  firePatch: 0.5,
  slime: {
    zombie: 0.5,
    fastZombie: 0.48,
    fatZombie: 0.52,
    devil: 0.48,
    bossDevil: 0.72,
  },
} as const;

const ATLASES: AtlasSpec[] = [
  {
    key: ASSET_KEYS.ui,
    texturePath: `${V3_ATLAS_BASE}/ui/ui.png`,
    atlasPath: `${V3_ATLAS_BASE}/ui/ui.json`,
  },
  {
    key: ASSET_KEYS.player,
    texturePath: `${V3_ATLAS_BASE}/characters/character-b.png`,
    atlasPath: `${V3_ATLAS_BASE}/characters/character-b.json`,
  },
  {
    key: ASSET_KEYS.placeables,
    texturePath: `${V3_ATLAS_BASE}/items/placeable.png`,
    atlasPath: `${V3_ATLAS_BASE}/items/placeable.json`,
  },
  {
    key: ASSET_KEYS.ground,
    texturePath: `${V3_ATLAS_BASE}/ground/base.png`,
    atlasPath: `${V3_ATLAS_BASE}/ground/base.json`,
  },
  {
    key: ASSET_KEYS.groundDecor,
    texturePath: `${V3_ATLAS_BASE}/ground/decoration.png`,
    atlasPath: `${V3_ATLAS_BASE}/ground/decoration.json`,
  },
  {
    key: ASSET_KEYS.groundTransition,
    texturePath: `${V3_ATLAS_BASE}/ground/transition.png`,
    atlasPath: `${V3_ATLAS_BASE}/ground/transition.json`,
  },
  {
    key: ASSET_KEYS.weaponUiIcons,
    texturePath: `${V3_ATLAS_BASE}/weapons/ui.png`,
    atlasPath: `${V3_ATLAS_BASE}/weapons/ui.json`,
  },
  {
    key: ASSET_KEYS.slimeBasic,
    texturePath: `${V3_ATLAS_BASE}/slimes/basic.png`,
    atlasPath: `${V3_ATLAS_BASE}/slimes/basic.json`,
  },
  {
    key: ASSET_KEYS.slimeSwift,
    texturePath: `${V3_ATLAS_BASE}/slimes/swift.png`,
    atlasPath: `${V3_ATLAS_BASE}/slimes/swift.json`,
  },
  {
    key: ASSET_KEYS.slimeBulwark,
    texturePath: `${V3_ATLAS_BASE}/slimes/bulwark.png`,
    atlasPath: `${V3_ATLAS_BASE}/slimes/bulwark.json`,
  },
  {
    key: ASSET_KEYS.slimeEmber,
    texturePath: `${V3_ATLAS_BASE}/slimes/ember-caster.png`,
    atlasPath: `${V3_ATLAS_BASE}/slimes/ember-caster.json`,
  },
  {
    key: ASSET_KEYS.slimeKing,
    texturePath: `${V3_ATLAS_BASE}/slimes/king.png`,
    atlasPath: `${V3_ATLAS_BASE}/slimes/king.json`,
  },
];

const IMAGES: ImageSpec[] = [
  { key: ASSET_KEYS.menuBg, path: 'assets/v3/textures/bg/bg-open-screen.png' },
  { key: ASSET_KEYS.gameOverBg, path: 'assets/v3/textures/bg/bg-game-over.png' },
];

const AUDIOS: AudioSpec[] = [
  { key: ASSET_KEYS.titleBgm, path: 'assets/v3/audios/bgm/boxgirl_title_bgm1.mp3' },
  { key: ASSET_KEYS.gameBgm, path: 'assets/v3/audios/bgm/boxgirl_game_bgm1.mp3' },
];

const SVGS: SvgSpec[] = [
  { key: ASSET_KEYS.settingsIcon, path: 'assets/v3/textures/icons/settings.svg' },
  { key: ASSET_KEYS.exitIcon, path: 'assets/v3/textures/icons/log-out.svg' },
];

export class ResourceLoader {
  static preload(scene: Phaser.Scene): void {
    for (const image of IMAGES) {
      scene.load.image(image.key, image.path);
    }

    for (const atlas of ATLASES) {
      scene.load.atlas(atlas.key, atlas.texturePath, atlas.atlasPath);
    }

    for (const audio of AUDIOS) {
      scene.load.audio(audio.key, audio.path);
    }

    for (const svg of SVGS) {
      scene.load.svg(svg.key, svg.path, { width: 32, height: 32 });
    }
  }
}
