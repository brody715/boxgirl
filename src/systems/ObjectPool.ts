import Phaser from 'phaser';

/**
 * Typed object pool backed by a Phaser Group.
 * Extends Phaser's built-in pooling with type safety and pre-warming.
 */
export class ObjectPool<T extends Phaser.GameObjects.GameObject & { setActive: Function; setVisible: Function }> {
  private group: Phaser.GameObjects.Group;

  constructor(
    scene: Phaser.Scene,
    private factory: (scene: Phaser.Scene) => T,
    prewarm: number = 0,
  ) {
    this.group = scene.add.group({
      runChildUpdate: false,
    });

    for (let i = 0; i < prewarm; i++) {
      const obj = factory(scene);
      obj.setActive(false).setVisible(false);
      this.group.add(obj);
    }
  }

  get(): T {
    const existing = this.group.getFirst(false) as T | null;
    if (existing) {
      existing.setActive(true).setVisible(true);
      return existing;
    }
    const obj = this.factory(this.group.scene);
    this.group.add(obj);
    return obj;
  }

  release(obj: T): void {
    obj.setActive(false).setVisible(false);
    (obj as unknown as { body?: { enable: boolean } }).body?.enable === false;
  }

  getGroup(): Phaser.GameObjects.Group {
    return this.group;
  }
}
