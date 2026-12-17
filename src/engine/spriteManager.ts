/**
 * src/engine/spriteManager.ts
 * Bộ tải và lưu đệm (cache) toàn bộ sprite Pixel Adventure 1 từ `/Free/...`
 */

export type CharacterSkin = 'Mask Dude' | 'Virtual Guy' | 'Ninja Frog' | 'Pink Man';

export interface CharacterSprites {
  idle: HTMLImageElement;
  run: HTMLImageElement;
  jump: HTMLImageElement;
  fall: HTMLImageElement;
  wallSlide: HTMLImageElement;
}

class PixelSpriteManager {
  private cache = new Map<string, HTMLImageElement>();
  private started = false;

  public load(path: string): HTMLImageElement {
    const existing = this.cache.get(path);
    if (existing) return existing;
    const img = new Image();
    img.src = encodeURI(path);
    this.cache.set(path, img);
    return img;
  }

  public isReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  public preloadAll(): void {
    if (this.started || typeof Image === 'undefined') return;
    this.started = true;

    const skins: CharacterSkin[] = ['Mask Dude', 'Virtual Guy', 'Ninja Frog', 'Pink Man'];
    for (const skin of skins) {
      this.getCharacterSprites(skin);
    }

    // Backgrounds
    this.load('/Free/Background/Yellow.png');
    this.load('/Free/Background/Blue.png');
    this.load('/Free/Background/Purple.png');

    // Terrain, Boxes, Traps, Saw/Gears, Blocks, Platforms, End Trophy
    this.load('/Free/Terrain/Terrain (16x16).png');
    this.load('/Free/Items/Boxes/Box1/Idle.png');
    this.load('/Free/Items/Boxes/Box2/Idle.png');
    this.load('/Free/Traps/Spikes/Idle.png');
    this.load('/Free/Traps/Saw/On (38x38).png');
    this.load('/Free/Traps/Blocks/Idle.png');
    this.load('/Free/Traps/Platforms/Brown On (32x8).png');
    this.load('/Free/Traps/Platforms/Grey On (32x8).png');
    this.load('/Free/Traps/Platforms/Grey Off.png');
    this.load('/Free/Items/Checkpoints/End/End (Idle).png');
    this.load('/Free/Items/Checkpoints/End/End (Pressed) (64x64).png');
  }

  public getCharacterSprites(skin: CharacterSkin): CharacterSprites {
    const base = `/Free/Main Characters/${skin}`;
    return {
      idle: this.load(`${base}/Idle (32x32).png`),
      run: this.load(`${base}/Run (32x32).png`),
      jump: this.load(`${base}/Jump (32x32).png`),
      fall: this.load(`${base}/Fall (32x32).png`),
      wallSlide: this.load(`${base}/Wall Jump (32x32).png`),
    };
  }
}

export const spriteManager = new PixelSpriteManager();
