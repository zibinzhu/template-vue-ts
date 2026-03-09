import { Scene } from 'phaser';
import { ShopCard } from '../data/shopCards';

export class ShopPopup {
  private scene: Scene;
  private container!: Phaser.GameObjects.Container;
  private cards: ShopCard[];
  private onCardClick: (card: ShopCard) => void;
  private onCardDragEnd: (card: ShopCard, x: number, y: number) => { placed: boolean; cardContainer?: Phaser.GameObjects.Container };
  private onClose: () => void;
  private cardObjects: Map<string, Phaser.GameObjects.Container> = new Map();

  constructor(
    scene: Scene,
    cards: ShopCard[],
    onCardClick: (card: ShopCard) => void,
    onCardDragEnd: (card: ShopCard, x: number, y: number) => { placed: boolean; cardContainer?: Phaser.GameObjects.Container },
    onClose: () => void
  ) {
    this.scene = scene;
    this.cards = cards;
    this.onCardClick = onCardClick;
    this.onCardDragEnd = onCardDragEnd;
    this.onClose = onClose;
  }

  show(centerX: number, centerY: number): void {
    const width = 500;
    const height = 320;

    const gameWidth = this.scene.scale.width;
    const gameHeight = this.scene.scale.height;

    let popupX = centerX;
    let popupY = centerY - 100;

    if (popupX - width / 2 < 20) {
      popupX = width / 2 + 20;
    } else if (popupX + width / 2 > gameWidth - 20) {
      popupX = gameWidth - width / 2 - 20;
    }

    if (popupY - height / 2 < 20) {
      popupY = height / 2 + 20;
    } else if (popupY + height / 2 > gameHeight - 20) {
      popupY = gameHeight - height / 2 - 20;
    }

    this.container = this.scene.add.container(popupX, popupY);
    this.container.setDepth(1000);

    const bg = this.scene.add.rectangle(0, 0, width, height, 0x2a2a4a).setOrigin(0.5);
    bg.setStrokeStyle(3, 0xffd700);

    const title = this.scene.add.text(0, -height / 2 + 30, '卡牌商店', {
      fontFamily: 'Arial Black',
      fontSize: 24,
      color: '#ffd700'
    }).setOrigin(0.5);

    const closeBtn = this.scene.add.text(width / 2 - 30, -height / 2 + 30, '✕', {
      fontFamily: 'Arial',
      fontSize: 24,
      color: '#ff6b6b'
    }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => closeBtn.setScale(1.2))
      .on('pointerout', () => closeBtn.setScale(1))
      .on('pointerdown', () => this.hide());

    this.container.add([bg, title, closeBtn]);

    const cardWidth = 120;
    const cardHeight = 160;
    const cardGap = 30;
    const startX = -((this.cards.length - 1) * (cardWidth + cardGap)) / 2;

    this.cards.forEach((card, index) => {
      const cardContainer = this.createCard(card, startX + index * (cardWidth + cardGap), 20, cardWidth, cardHeight);
      this.cardObjects.set(card.id, cardContainer);
      this.container.add(cardContainer);
    });
  }

  private createCard(card: ShopCard, x: number, y: number, w: number, h: number): Phaser.GameObjects.Container {
    const container = this.scene.add.container(x, y);

    const bg = this.scene.add.rectangle(0, 0, w, h, 0x4a5568).setOrigin(0.5);
    bg.setStrokeStyle(2, 0x718096);

    const nameText = this.scene.add.text(0, -h / 4, card.name, {
      fontFamily: 'Arial',
      fontSize: 16,
      color: '#ffffff'
    }).setOrigin(0.5);

    const priceText = this.scene.add.text(0, h / 4 - 10, `💰 ${card.price}`, {
      fontFamily: 'Arial',
      fontSize: 18,
      color: '#ffd700'
    }).setOrigin(0.5);

    const statsText = this.scene.add.text(0, 0, `⚔️${card.attack} 🛡️${card.defense}`, {
      fontFamily: 'Arial',
      fontSize: 14,
      color: '#a0aec0'
    }).setOrigin(0.5);

    container.add([bg, nameText, priceText, statsText]);

    const hitArea = new Phaser.Geom.Rectangle(-w/2, -h/2, w, h);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);
    this.scene.input.setDraggable(container);

    let isDragging = false;

    container.on('pointerover', () => {
      this.scene.input.setDefaultCursor('pointer');
      bg.setStrokeStyle(3, 0x4fd1c5);
    });

    container.on('pointerout', () => {
      this.scene.input.setDefaultCursor('default');
      const border = container.getAt(0) as Phaser.GameObjects.Rectangle;
      border.setStrokeStyle(2, 0x718096);
    });

    container.on('pointerdown', () => {
      isDragging = false;
    });

    container.on('drag', () => {
      isDragging = true;
    });

    container.on('pointerup', () => {
      if (!isDragging) {
        this.onCardClick(card);
      }
    });

    container.on('dragend', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (isDragging) {
        const result = this.onCardDragEnd(card, dragX, dragY);
        if (!result.placed) {
          this.scene.tweens.add({
            targets: container,
            x: x,
            y: y,
            duration: 200,
            ease: 'Power2'
          });
        } else {
          this.scene.tweens.add({
            targets: container,
            alpha: 0,
            duration: 150,
            onComplete: () => {
              container.setVisible(false);
            }
          });
        }
      } else {
        this.scene.tweens.add({
          targets: container,
          x: x,
          y: y,
          duration: 200,
          ease: 'Power2'
        });
      }
      isDragging = false;
    });

    return container;
  }

  flashRedBorder(cardId: string): void {
    const cardContainer = this.cardObjects.get(cardId);
    if (!cardContainer) return;

    const bg = cardContainer.getAt(0) as Phaser.GameObjects.Rectangle;
    let flashCount = 0;
    const maxFlashes = 6;

    const flashEvent = this.scene.time.addEvent({
      delay: 150,
      callback: () => {
        if (flashCount % 2 === 0) {
          bg.setStrokeStyle(3, 0xff0000);
        } else {
          bg.setStrokeStyle(2, 0x718096);
        }
        flashCount++;
        if (flashCount >= maxFlashes) {
          flashEvent.remove();
          bg.setStrokeStyle(2, 0x718096);
        }
      },
      repeat: maxFlashes
    });
  }

  hide(): void {
    if (this.container) {
      this.container.destroy();
    }
    this.onClose();
  }
}
