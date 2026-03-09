import { Scene } from 'phaser';
import { EventBus } from '../EventBus';

export class BattleScene extends Scene {
  constructor() {
    super('Battle');
  }

  create() {
    // Aesthetic gradient background for the battle scene
    const width = this.scale.width;
    const height = this.scale.height;
    const topColor = { r: 10, g: 20, b: 60 };
    const bottomColor = { r: 40, g: 110, b: 180 };
    const stripeH = 16;
    for (let y = 0; y < height; y += stripeH) {
      const t = y / height;
      const r = Math.round(topColor.r * (1 - t) + bottomColor.r * t);
      const g = Math.round(topColor.g * (1 - t) + bottomColor.g * t);
      const b = Math.round(topColor.b * (1 - t) + bottomColor.b * t);
      const color = Phaser.Display.Color.GetColor(r, g, b);
      this.add.rectangle(0, y, width, stripeH, color).setOrigin(0, 0);
    }
    const originX = 100;
    const originY = 120; // 上方对手区域起始Y
    const cols = 5, rows = 2;
    const cellW = 80, cellH = 110;
    const gapX = 16, gapY = 20;

    // 对手对战卡牌区（上方）
    let idx = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = originX + c * (cellW + gapX);
        const y = originY + r * (cellH + gapY);
        this.add.rectangle(x, y, cellW, cellH, 0x3333aa).setOrigin(0);
        this.add.text(x + 8, y + 8, `OP${idx}`, { fontFamily: 'monospace', color: '#fff', fontSize: '14px' });
        idx++;
      }
    }

    // 玩家对战卡牌区（下方）
    idx = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = originX + c * (cellW + gapX);
        const y = originY + 240 + r * (cellH + gapY);
        this.add.rectangle(x, y, cellW, cellH, 0x4a9d2a).setOrigin(0);
        this.add.text(x + 8, y + 8, `PL${idx}`, { fontFamily: 'monospace', color: '#fff', fontSize: '14px' });
        idx++;
      }
    }

    // 玩家与对手头像占位
    this.add.rectangle(originX - 60, originY + (rows * (cellH + gapY)) / 2, 48, 48, 0xFFD700); // 对手头像
    this.add.rectangle(originX - 60, originY + 240 + (rows * (cellH + gapY)) / 2, 48, 48, 0xAD8A00); // 玩家头像

    // 通知就绪
    EventBus.emit('current-scene-ready', this);
  }
}
