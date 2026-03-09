import { Scene } from 'phaser';
import { EventBus } from '../EventBus';
import { ShopPopup } from '../components/ShopPopup';
import { shopCards, ShopCard } from '../data/shopCards';
import { CardModel } from '../models/CardModel';

export class PrepScene extends Scene {
  private isBattleMode: boolean = false;
  private topAvatar!: Phaser.GameObjects.Container;
  private cardSlots: Phaser.GameObjects.Container[] = [];
  private titleText!: Phaser.GameObjects.Text;
  private cardAreaLabel!: Phaser.GameObjects.Text;
  private topNicknameText!: Phaser.GameObjects.Text;
  private bottomAvatar!: Phaser.GameObjects.Container;
  private bottomNicknameText!: Phaser.GameObjects.Text;
  private playerCardAreaLabel!: Phaser.GameObjects.Text;
  private playerCardSlots: Phaser.GameObjects.Container[] = [];
  private shopPopup: ShopPopup | null = null;
  private prepCards: CardModel[] = [];
  private battleCards: CardModel[] = [];
  private prepCardObjects: Phaser.GameObjects.Container[] = [];
  private battleCardObjects: Phaser.GameObjects.Container[] = [];
  private prepAreaBackground!: Phaser.GameObjects.Rectangle;
  private battleAreaBackground!: Phaser.GameObjects.Rectangle;
  private prepDashedLines!: Phaser.GameObjects.Graphics;
  private battleDashedLines!: Phaser.GameObjects.Graphics;
  private prepRedBorder!: Phaser.GameObjects.Graphics;
  private battleRedBorder!: Phaser.GameObjects.Graphics;
  private cardW: number = 70;
  private cardH: number = 90;
  private cardGapX: number = 8;
  private cardCols: number = 10;
  private prepSlotOccupied: boolean[] = Array(10).fill(false);
  private battleSlotOccupied: boolean[] = Array(10).fill(false);

  constructor() {
    super('Prep');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.createBackground(width, height);
    this.createTitle(width);
    this.createLayout(width, height);
    this.createEnterButton(width, height);
    this.initShop();

    EventBus.emit('current-scene-ready', this);
  }

  private createBackground(width: number, height: number): void {
    const topColor = { r: 2, g: 20, b: 60 };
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
  }

  private createTitle(width: number): void {
    this.titleText = this.add.text(width / 2, 40, '准备阶段', {
      fontFamily: 'Arial Black', fontSize: 32, color: '#ffffff',
      align: 'center'
    }).setOrigin(0.5).setShadow(2, 2, '#000', 2);
  }

  private createLayout(width: number, height: number): void {
    const centerY = height / 2;
    const avatarSize = 60;
    const nicknameGap = 18;
    const avatarNicknameGap = 12;
    const cardLabelGap = 20;
    const cardRowGap = 10;
    
    // 使用类属性 cardCols, cardW, cardH, cardGapX
    const cardAreaWidth = this.cardCols * this.cardW + (this.cardCols - 1) * this.cardGapX;
    const cardAreaStartX = (width - cardAreaWidth) / 2;

    const totalContentHeight = avatarSize + nicknameGap + avatarNicknameGap + cardLabelGap + this.cardH + cardRowGap + this.cardH + avatarNicknameGap + avatarSize;
    const contentStartY = centerY - totalContentHeight / 2;

    let currentY = contentStartY;

    this.topAvatar = this.createAvatar(width / 2, currentY + avatarSize / 2, 0xFFD700);
    currentY += avatarSize;

    this.topNicknameText = this.add.text(width / 2, currentY + nicknameGap / 2, '卡牌商店', {
      fontFamily: 'Arial', fontSize: 16, color: '#ffffff'
    }).setOrigin(0.5);
    currentY += nicknameGap + avatarNicknameGap;

    this.cardAreaLabel = this.add.text(cardAreaStartX, currentY + cardLabelGap / 2, '备战卡牌区', {
      fontFamily: 'Verdana', fontSize: 16, color: '#aaaaaa'
    }).setOrigin(0, 0.5);
    currentY += cardLabelGap;

    // 创建备战区长矩形背景
    this.prepAreaBackground = this.add.rectangle(cardAreaStartX, currentY, cardAreaWidth, this.cardH, 0x4a90e2)
      .setOrigin(0)
      .setAlpha(0.3); // 半透明背景

    // 创建备战区虚线图形（初始隐藏）
    this.prepDashedLines = this.add.graphics();
    this.updateDashedLines(this.prepDashedLines, cardAreaStartX, currentY, this.cardW, this.cardH, this.cardGapX, this.cardCols);
    this.prepDashedLines.setVisible(false);

    // 创建备战区红框提醒（初始隐藏）
    this.prepRedBorder = this.add.graphics();
    this.prepRedBorder.lineStyle(4, 0xff0000, 1);
    this.prepRedBorder.strokeRect(cardAreaStartX - 2, currentY - 2, cardAreaWidth + 4, this.cardH + 4);
    this.prepRedBorder.setVisible(false);

    // 创建透明槽位，用于位置计算
    for (let c = 0; c < this.cardCols; c++) {
      const x = cardAreaStartX + c * (this.cardW + this.cardGapX);
      const slot = this.createCardSlot(x, currentY, this.cardW, this.cardH, c + 1);
      this.cardSlots.push(slot);
    }
    currentY += this.cardH + cardRowGap;

    this.playerCardAreaLabel = this.add.text(cardAreaStartX, currentY + cardLabelGap / 2, '对战卡牌区', {
      fontFamily: 'Verdana', fontSize: 16, color: '#aaaaaa'
    }).setOrigin(0, 0.5);
    currentY += cardLabelGap;

    // 创建对战卡牌区长矩形背景
    this.battleAreaBackground = this.add.rectangle(cardAreaStartX, currentY, cardAreaWidth, this.cardH, 0x7f7f7f)
      .setOrigin(0)
      .setAlpha(0.3); // 半透明背景

    // 创建对战卡牌区虚线图形（初始隐藏）
    this.battleDashedLines = this.add.graphics();
    this.updateDashedLines(this.battleDashedLines, cardAreaStartX, currentY, this.cardW, this.cardH, this.cardGapX, this.cardCols);
    this.battleDashedLines.setVisible(false);

    // 创建对战卡牌区红框提醒（初始隐藏）
    this.battleRedBorder = this.add.graphics();
    this.battleRedBorder.lineStyle(4, 0xff0000, 1);
    this.battleRedBorder.strokeRect(cardAreaStartX - 2, currentY - 2, cardAreaWidth + 4, this.cardH + 4);
    this.battleRedBorder.setVisible(false);

    // 创建透明槽位，用于位置计算
    for (let c = 0; c < this.cardCols; c++) {
      const x = cardAreaStartX + c * (this.cardW + this.cardGapX);
      const slot = this.createCardSlot(x, currentY, this.cardW, this.cardH, c + 1, 0x7f7f7f);
      this.playerCardSlots.push(slot);
    }
    currentY += this.cardH + avatarNicknameGap;

    this.bottomAvatar = this.createAvatar(width / 2, currentY + avatarSize / 2, 0x4a9d2a);
    currentY += avatarSize;

    this.bottomNicknameText = this.add.text(width / 2, currentY + nicknameGap / 2, '玩家', {
      fontFamily: 'Arial', fontSize: 16, color: '#ffffff'
    }).setOrigin(0.5);
  }

  private createAvatar(x: number, y: number, color: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const bg = this.add.circle(0, 0, 30, color);
    const icon = this.add.text(0, 0, '头像', {
      fontFamily: 'Arial', fontSize: 12, color: '#000000'
    }).setOrigin(0.5);
    container.add([bg, icon]);
    return container;
  }

  private createCardSlot(x: number, y: number, w: number, h: number, index: number, color: number = 0x4a90e2): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    
    // 创建透明背景，用于 switchToBattle 中的颜色切换
    const bg = this.add.rectangle(0, 0, w, h, color).setOrigin(0).setAlpha(0);
    // 不添加边框和索引文本，使格子不可见
    container.add([bg]);
    return container;
  }

  private updateDashedLines(graphics: Phaser.GameObjects.Graphics, startX: number, startY: number, slotWidth: number, slotHeight: number, gapX: number, cols: number): void {
    graphics.clear();
    graphics.lineStyle(2, 0xffffff, 0.5);
    for (let i = 1; i < cols; i++) {
      const x = startX + i * slotWidth + (i - 1) * gapX;
      graphics.beginPath();
      graphics.moveTo(x, startY);
      graphics.lineTo(x, startY + slotHeight);
      graphics.strokePath();
    }
  }

  private getCardDisplayWidth(cardWidth: number): number {
    // 基础卡牌宽度为60，格子间隔为8
    const baseCardWidth = 60;
    const gap = this.cardGapX;
    return baseCardWidth * cardWidth + gap * (cardWidth - 1);
  }

  private createEnterButton(width: number, height: number): void {
    const btnY = height - 50;
    const btn = this.add.rectangle(width / 2, btnY, 160, 44, 0x1e90ff).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.add.text(width / 2, btnY, '进入对战', {
      fontFamily: 'Arial', fontSize: 18, color: '#ffffff'
    }).setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0x3ca0ff));
    btn.on('pointerout', () => btn.setFillStyle(0x1e90ff));
    btn.on('pointerdown', () => this.switchToBattle());
  }

  private switchToBattle(): void {
    this.isBattleMode = !this.isBattleMode;

    if (this.isBattleMode) {
      this.titleText.setText('对战阶段');
      this.topNicknameText.setText('对手');
      const topCircle = this.topAvatar.getAt(0) as any;
      topCircle.setFillStyle(0xaa3333);
      
      const bottomCircle = this.bottomAvatar.getAt(0) as any;
      bottomCircle.setFillStyle(0x4a9d2a);
      
      this.cardAreaLabel.setText('对手对战区');
      this.playerCardAreaLabel.setText('玩家对战区');

      // 更新长矩形背景颜色
      this.prepAreaBackground.setFillStyle(0x3333aa);
      this.battleAreaBackground.setFillStyle(0x4a9d2a);

      this.cardSlots.forEach((slot) => {
        const bg = slot.getAt(0) as any;
        bg.setFillStyle(0x3333aa);
      });
      this.playerCardSlots.forEach((slot) => {
        const bg = slot.getAt(0) as any;
        bg.setFillStyle(0x4a9d2a);
      });
    } else {
      this.titleText.setText('准备阶段');
      this.topNicknameText.setText('卡牌商店');
      const topCircle = this.topAvatar.getAt(0) as any;
      topCircle.setFillStyle(0xFFD700);
      
      const bottomCircle = this.bottomAvatar.getAt(0) as any;
      bottomCircle.setFillStyle(0x4a9d2a);
      
      this.bottomNicknameText.setText('玩家');
      this.cardAreaLabel.setText('备战卡牌区');
      this.playerCardAreaLabel.setText('对战卡牌区');

      // 更新长矩形背景颜色
      this.prepAreaBackground.setFillStyle(0x4a90e2);
      this.battleAreaBackground.setFillStyle(0x7f7f7f);

      this.cardSlots.forEach((slot) => {
        const bg = slot.getAt(0) as any;
        bg.setFillStyle(0x4a90e2);
      });
      this.playerCardSlots.forEach((slot) => {
        const bg = slot.getAt(0) as any;
        bg.setFillStyle(0x7f7f7f);
      });
    }
  }

  private initShop(): void {
    const hitArea = new Phaser.Geom.Circle(0, 0, 30);
    this.topAvatar.setInteractive(hitArea, Phaser.Geom.Circle.Contains, true);
    this.topAvatar.on('pointerdown', () => this.openShop());
  }

  private openShop(): void {
    if (this.shopPopup) {
      return;
    }

    const shopX = this.topAvatar.x;
    const shopY = this.topAvatar.y;

    this.shopPopup = new ShopPopup(
      this,
      shopCards,
      (card: ShopCard) => this.handleCardClick(card),
      (card: ShopCard, x: number, y: number) => this.handleCardDragEnd(card, x, y),
      () => this.closeShop()
    );

    this.shopPopup.show(shopX, shopY);
  }

  private closeShop(): void {
    this.shopPopup = null;
  }

  private handleCardClick(card: ShopCard): void {
    if (this.prepCards.length >= 10) {
      this.shopPopup?.flashRedBorder(card.id);
      return;
    }

    this.addCardToPrep(card);
  }

  private handleCardDragEnd(card: ShopCard, x: number, y: number): { placed: boolean; cardContainer?: Phaser.GameObjects.Container } {
    const shopX = this.topAvatar.x;
    const shopY = this.topAvatar.y;
    const shopThreshold = 80;

    if (Math.abs(x - shopX) < shopThreshold && Math.abs(y - shopY) < shopThreshold) {
      return { placed: true };
    }

    const cardWidth = card.width || 1;
    const nearestSlot = this.findNearestSlotForCard(x, y, cardWidth);

    if (!nearestSlot) {
      return { placed: false };
    }

    const targetArea = nearestSlot.area;
    const targetIndex = nearestSlot.index;

    if (targetArea === 'prep') {
      const cardContainer = this.addCardToPrepAtSlot(card, targetIndex);
      return { placed: true, cardContainer };
    } else {
      const cardContainer = this.addCardToBattleAtSlot(card, targetIndex);
      return { placed: true, cardContainer };
    }
  }

  private addCardToPrep(card: ShopCard): void {
    const cardModel: CardModel = { ...card };
    this.prepCards.push(cardModel);

    const slotIndex = this.prepCards.length - 1;
    this.renderPrepCard(cardModel, slotIndex);
    this.updateSlotOccupancy();
  }

  private addCardToPrepAtSlot(card: ShopCard, slotIndex: number): Phaser.GameObjects.Container {
    const cardModel: CardModel = { ...card };

    if (slotIndex < this.prepCards.length) {
      this.prepCards.splice(slotIndex, 0, cardModel);
    } else {
      this.prepCards.push(cardModel);
      slotIndex = this.prepCards.length - 1;
    }

    const cardWidth = this.getCardDisplayWidth(cardModel.width);
    const cardContainer = this.createCardDisplay(cardModel, 0, 0, cardWidth, 80, 'prep', slotIndex);

    if (slotIndex < this.prepCardObjects.length) {
      this.prepCardObjects.splice(slotIndex, 0, cardContainer);
    } else {
      this.prepCardObjects.push(cardContainer);
    }

    this.updateAllCardPositions();
    this.updateSlotOccupancy();

    return cardContainer;
  }

  private getSlotX(area: 'prep' | 'battle', index: number): number {
    if (area === 'prep') {
      return (this.cardSlots[index]?.x ?? 0) + 35;
    } else {
      return (this.playerCardSlots[index]?.x ?? 0) + 35;
    }
  }

  private getSlotY(area: 'prep' | 'battle', index: number): number {
    if (area === 'prep') {
      return (this.cardSlots[index]?.y ?? 0) + 45;
    } else {
      return (this.playerCardSlots[index]?.y ?? 0) + 45;
    }
  }

  private addCardToBattle(card: ShopCard): void {
    const cardModel: CardModel = { ...card };
    this.battleCards.push(cardModel);

    const slotIndex = this.battleCards.length - 1;
    this.renderBattleCard(cardModel, slotIndex);
  }

  private addCardToBattleAtSlot(card: ShopCard, slotIndex: number): Phaser.GameObjects.Container {
    const cardModel: CardModel = { ...card };

    if (slotIndex < this.battleCards.length) {
      this.battleCards.splice(slotIndex, 0, cardModel);
    } else {
      this.battleCards.push(cardModel);
      slotIndex = this.battleCards.length - 1;
    }

    const cardWidth = this.getCardDisplayWidth(cardModel.width);
    const cardContainer = this.createCardDisplay(cardModel, 0, 0, cardWidth, 80, 'battle', slotIndex);

    if (slotIndex < this.battleCardObjects.length) {
      this.battleCardObjects.splice(slotIndex, 0, cardContainer);
    } else {
      this.battleCardObjects.push(cardContainer);
    }

    this.updateAllCardPositions();
    this.updateSlotOccupancy();

    return cardContainer;
  }

  private updateAllCardPositions(): void {
    for (let i = 0; i < this.prepCards.length; i++) {
      const cardObj = this.prepCardObjects[i];
      if (cardObj && this.cardSlots[i]) {
        const slot = this.cardSlots[i];
        cardObj.setData('area', 'prep');
        cardObj.setData('index', i);
        this.tweens.add({
          targets: cardObj,
          x: slot.x + 35,
          y: slot.y + 45,
          duration: 150,
          ease: 'Power2'
        });
        cardObj.setData('originalX', slot.x + 35);
        cardObj.setData('originalY', slot.y + 45);
      }
    }

    for (let i = 0; i < this.battleCards.length; i++) {
      const cardObj = this.battleCardObjects[i];
      if (cardObj && this.playerCardSlots[i]) {
        const slot = this.playerCardSlots[i];
        cardObj.setData('area', 'battle');
        cardObj.setData('index', i);
        this.tweens.add({
          targets: cardObj,
          x: slot.x + 35,
          y: slot.y + 45,
          duration: 150,
          ease: 'Power2'
        });
        cardObj.setData('originalX', slot.x + 35);
        cardObj.setData('originalY', slot.y + 45);
      }
    }
  }

  private renderPrepCard(card: CardModel, index: number): void {
    if (index >= this.cardSlots.length) return;

    const slot = this.cardSlots[index];
    const cardWidth = this.getCardDisplayWidth(card.width);
    const cardContainer = this.createCardDisplay(card, slot.x + 35, slot.y + 45, cardWidth, 80, 'prep', index);
    this.prepCardObjects.push(cardContainer);
  }

  private renderBattleCard(card: CardModel, index: number): void {
    if (index >= this.playerCardSlots.length) return;

    const slot = this.playerCardSlots[index];
    const cardWidth = this.getCardDisplayWidth(card.width);
    const cardContainer = this.createCardDisplay(card, slot.x + 35, slot.y + 45, cardWidth, 80, 'battle', index);
    this.battleCardObjects.push(cardContainer);
  }

  private createCardDisplay(card: CardModel, x: number, y: number, w: number, h: number, area: 'prep' | 'battle', index: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, w, h, 0x5a4fcf).setOrigin(0.5);
    bg.setStrokeStyle(2, 0x9f8cff);

    const nameText = this.add.text(0, -h / 3, card.name.substring(0, 3), {
      fontFamily: 'Arial',
      fontSize: 10,
      color: '#ffffff'
    }).setOrigin(0.5);

    const statsText = this.add.text(0, h / 4, `⚔️${card.attack}`, {
      fontFamily: 'Arial',
      fontSize: 12,
      color: '#ff6b6b'
    }).setOrigin(0.5);

    container.add([bg, nameText, statsText]);

    const hitArea = new Phaser.Geom.Rectangle(-w/2, -h/2, w, h);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);
    this.input.setDraggable(container);

    let originalX = x;
    let originalY = y;

    // 记录拖动开始时的位置，用于回弹
    let dragStartArea: 'prep' | 'battle' = area;
    let dragStartIndex: number = index;

    container.on('pointerover', () => {
      this.input.setDefaultCursor('pointer');
      bg.setStrokeStyle(3, 0x4fd1c5);
    });

    container.on('pointerout', () => {
      this.input.setDefaultCursor('default');
      bg.setStrokeStyle(2, 0x9f8cff);
    });

    container.on('dragstart', () => {
      // 拖动开始时记录当前位置
      dragStartArea = container.getData('area') as 'prep' | 'battle';
      dragStartIndex = container.getData('index') as number;
      
      // 将拖动开始位置存储到容器数据中，以便在 dragend 事件中可靠读取
      container.setData('dragStartArea', dragStartArea);
      container.setData('dragStartIndex', dragStartIndex);
      
      // 显示对应区域的虚线分隔线
      if (dragStartArea === 'prep') {
        this.prepDashedLines.setVisible(true);
        this.prepRedBorder.setVisible(false); // 隐藏红框
      } else {
        this.battleDashedLines.setVisible(true);
        this.battleRedBorder.setVisible(false); // 隐藏红框
      }
    });

    container.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      container.x = dragX;
      container.y = dragY;
    });

    container.on('dragend', () => {
      // 隐藏所有虚线
      this.prepDashedLines.setVisible(false);
      this.battleDashedLines.setVisible(false);

      const currentArea = container.getData('area') as 'prep' | 'battle';
      const currentIndex = container.getData('index') as number;

      const shopX = this.topAvatar.x;
      const shopY = this.topAvatar.y;
      const shopThreshold = 80;

      if (Math.abs(container.x - shopX) < shopThreshold && Math.abs(container.y - shopY) < shopThreshold) {
        this.sellCard(currentArea, currentIndex);
        return;
      }

      const cardModel = container.getData('card') as CardModel;
      const cardWidth = cardModel?.width || 1;
      const nearestSlot = this.findNearestSlotForCard(container.x, container.y, cardWidth);

      if (nearestSlot) {
        const targetArea = nearestSlot.area;
        const targetIndex = nearestSlot.index;

        // 成功放置，隐藏红框
        if (targetArea === 'prep') {
          this.prepRedBorder.setVisible(false);
        } else {
          this.battleRedBorder.setVisible(false);
        }

        if (targetArea === currentArea) {
          if (targetIndex !== currentIndex) {
            this.swapCards(currentArea, currentIndex, targetIndex);
          } else {
            // 拖动到同一格子，回弹到当前位置
            const currentSlotX = this.getSlotX(currentArea, currentIndex);
            const currentSlotY = this.getSlotY(currentArea, currentIndex);
            // 停止容器上现有的动画，避免冲突
            this.tweens.killTweensOf(container);
            this.tweens.add({
              targets: container,
              x: currentSlotX,
              y: currentSlotY,
              duration: 200,
              ease: 'Power2'
            });
          }
        } else {
          this.moveCardToSlot(currentArea, currentIndex, targetArea, targetIndex);
        }
      } else {
        // 拖动到无效位置，回弹到拖动开始时的原位置
        // 优先使用容器数据中存储的拖动开始位置，确保可靠性
        const startArea = container.getData('dragStartArea') as 'prep' | 'battle' || dragStartArea;
        const startIndex = container.getData('dragStartIndex') as number || dragStartIndex;
        
        const originalSlotX = this.getSlotX(startArea, startIndex);
        const originalSlotY = this.getSlotY(startArea, startIndex);
        // 停止容器上现有的动画，避免冲突
        this.tweens.killTweensOf(container);
        this.tweens.add({
          targets: container,
          x: originalSlotX,
          y: originalSlotY,
          duration: 200,
          ease: 'Power2'
        });

        // 显示对应区域的红框提醒
        const targetArea = this.getAreaAtPosition(container.x, container.y);
        const areaToShow = targetArea || startArea;
        if (areaToShow === 'prep') {
          this.prepRedBorder.setVisible(true);
        } else if (areaToShow === 'battle') {
          this.battleRedBorder.setVisible(true);
        }
      }
    });

    container.setData('area', area);
    container.setData('index', index);
    container.setData('originalX', originalX);
    container.setData('originalY', originalY);
    container.setData('card', card);

    return container;
  }

  private sellCard(area: 'prep' | 'battle', index: number): void {
    if (area === 'prep') {
      const cardObj = this.prepCardObjects[index];
      if (cardObj) {
        this.tweens.add({
          targets: cardObj,
          alpha: 0,
          scale: 0,
          duration: 200,
          onComplete: () => {
            cardObj.destroy();
          }
        });
        this.prepCards.splice(index, 1);
        this.prepCardObjects.splice(index, 1);
        this.reorderPrepCards();
      }
    } else {
      const cardObj = this.battleCardObjects[index];
      if (cardObj) {
        this.tweens.add({
          targets: cardObj,
          alpha: 0,
          scale: 0,
          duration: 200,
          onComplete: () => {
            cardObj.destroy();
          }
        });
        this.battleCards.splice(index, 1);
        this.battleCardObjects.splice(index, 1);
        this.reorderBattleCards();
      }
    }
    this.updateSlotOccupancy();
  }

  private checkContinuousSlots(area: 'prep' | 'battle', startIndex: number, width: number): { canPlace: boolean; pushLeft: boolean; pushRight: boolean; newIndex: number } {
    const occupied = area === 'prep' ? this.prepSlotOccupied : this.battleSlotOccupied;
    const totalSlots = this.cardCols;
    
    // 检查从startIndex开始的连续空位
    let canPlace = true;
    for (let i = 0; i < width; i++) {
      const slotIndex = startIndex + i;
      if (slotIndex >= totalSlots || occupied[slotIndex]) {
        canPlace = false;
        break;
      }
    }
    
    if (canPlace) {
      return { canPlace: true, pushLeft: false, pushRight: false, newIndex: startIndex };
    }
    
    // 如果当前位置不能放置，尝试向左寻找连续空位
    let leftIndex = startIndex;
    while (leftIndex >= 0) {
      let canPlaceLeft = true;
      for (let i = 0; i < width; i++) {
        const slotIndex = leftIndex + i;
        if (slotIndex >= totalSlots || occupied[slotIndex]) {
          canPlaceLeft = false;
          break;
        }
      }
      if (canPlaceLeft) {
        return { canPlace: true, pushLeft: true, pushRight: false, newIndex: leftIndex };
      }
      leftIndex--;
    }
    
    // 尝试向右寻找连续空位
    let rightIndex = startIndex;
    while (rightIndex + width <= totalSlots) {
      let canPlaceRight = true;
      for (let i = 0; i < width; i++) {
        const slotIndex = rightIndex + i;
        if (slotIndex >= totalSlots || occupied[slotIndex]) {
          canPlaceRight = false;
          break;
        }
      }
      if (canPlaceRight) {
        return { canPlace: true, pushLeft: false, pushRight: true, newIndex: rightIndex };
      }
      rightIndex++;
    }
    
    // 如果左右都找不到连续空位，尝试推挤逻辑
    // 首先检查是否有足够的总空位
    let totalOccupied = 0;
    for (let i = 0; i < totalSlots; i++) {
      if (occupied[i]) totalOccupied++;
    }
    
    if (totalSlots - totalOccupied < width) {
      return { canPlace: false, pushLeft: false, pushRight: false, newIndex: -1 };
    }
    
    // 尝试推挤：从startIndex开始，将卡牌向两边推挤
    // 这是一个简化的推挤逻辑，实际实现需要更复杂的算法
    // 暂时返回失败，后续实现完整推挤逻辑
    return { canPlace: false, pushLeft: false, pushRight: false, newIndex: -1 };
  }

  private updateSlotOccupancy(): void {
    // 重置所有槽位占用状态
    this.prepSlotOccupied = Array(this.cardCols).fill(false);
    this.battleSlotOccupied = Array(this.cardCols).fill(false);
    
    // 更新备战区槽位占用
    for (let i = 0; i < this.prepCards.length; i++) {
      const card = this.prepCards[i];
      const width = card.width || 1;
      for (let j = 0; j < width; j++) {
        const slotIndex = i + j;
        if (slotIndex < this.cardCols) {
          this.prepSlotOccupied[slotIndex] = true;
        }
      }
    }
    
    // 更新对战区槽位占用
    for (let i = 0; i < this.battleCards.length; i++) {
      const card = this.battleCards[i];
      const width = card.width || 1;
      for (let j = 0; j < width; j++) {
        const slotIndex = i + j;
        if (slotIndex < this.cardCols) {
          this.battleSlotOccupied[slotIndex] = true;
        }
      }
    }
  }

  private findNearestSlot(x: number, y: number): { area: 'prep' | 'battle'; index: number } | null {
    let nearestDist = Infinity;
    let nearest: { area: 'prep' | 'battle'; index: number } | null = null;

    for (let i = 0; i < this.cardSlots.length; i++) {
      const slot = this.cardSlots[i];
      const slotX = slot.x + 35;
      const slotY = slot.y + 45;
      const dist = Math.sqrt(Math.pow(x - slotX, 2) + Math.pow(y - slotY, 2));
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = { area: 'prep', index: i };
      }
    }

    for (let i = 0; i < this.playerCardSlots.length; i++) {
      const slot = this.playerCardSlots[i];
      const slotX = slot.x + 35;
      const slotY = slot.y + 45;
      const dist = Math.sqrt(Math.pow(x - slotX, 2) + Math.pow(y - slotY, 2));
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = { area: 'battle', index: i };
      }
    }

    if (nearestDist < 80) {
      return nearest;
    }
    return null;
  }

  private findNearestSlotForCard(x: number, y: number, cardWidth: number): { area: 'prep' | 'battle'; index: number } | null {
    const nearest = this.findNearestSlot(x, y);
    if (!nearest) return null;
    
    const { area, index } = nearest;
    const checkResult = this.checkContinuousSlots(area, index, cardWidth);
    
    if (checkResult.canPlace) {
      return { area, index: checkResult.newIndex };
    }
    
    // 如果不能放置，返回null，让dragend事件显示红框提醒
    return null;
  }

  private getAreaAtPosition(x: number, y: number): 'prep' | 'battle' | null {
    // 获取备战区和对战区的位置信息
    const prepArea = this.prepAreaBackground;
    const battleArea = this.battleAreaBackground;
    
    if (!prepArea || !battleArea) return null;
    
    // 检查坐标是否在备战区内
    if (x >= prepArea.x && x <= prepArea.x + prepArea.width &&
        y >= prepArea.y && y <= prepArea.y + prepArea.height) {
      return 'prep';
    }
    
    // 检查坐标是否在对战区内
    if (x >= battleArea.x && x <= battleArea.x + battleArea.width &&
        y >= battleArea.y && y <= battleArea.y + battleArea.height) {
      return 'battle';
    }
    
    return null;
  }

  private swapCards(area: 'prep' | 'battle', fromIndex: number, toIndex: number): void {
    if (area === 'prep') {
      const fromCard = this.prepCards[fromIndex];
      const fromObj = this.prepCardObjects[fromIndex];
      const toCard = this.prepCards[toIndex];
      const toObj = this.prepCardObjects[toIndex];

      const fromSlot = this.cardSlots[fromIndex];
      const toSlot = this.cardSlots[toIndex];

      if (toCard && toObj) {
        this.prepCards[fromIndex] = toCard;
        this.prepCardObjects[fromIndex] = toObj;
        this.prepCards[toIndex] = fromCard;
        this.prepCardObjects[toIndex] = fromObj;

        this.tweens.add({
          targets: fromObj,
          x: fromSlot.x + 35,
          y: fromSlot.y + 45,
          duration: 200,
          ease: 'Power2'
        });

        this.tweens.add({
          targets: toObj,
          x: toSlot.x + 35,
          y: toSlot.y + 45,
          duration: 200,
          ease: 'Power2'
        });

        fromObj.setData('index', fromIndex);
        fromObj.setData('originalX', fromSlot.x + 35);
        fromObj.setData('originalY', fromSlot.y + 45);
        toObj.setData('index', toIndex);
        toObj.setData('originalX', toSlot.x + 35);
        toObj.setData('originalY', toSlot.y + 45);
      } else {
        this.prepCards.splice(fromIndex, 1);
        this.prepCardObjects.splice(fromIndex, 1);
        this.prepCards.splice(toIndex, 0, fromCard);
        this.prepCardObjects.splice(toIndex, 0, fromObj);

        this.tweens.add({
          targets: fromObj,
          x: toSlot.x + 35,
          y: toSlot.y + 45,
          duration: 200,
          ease: 'Power2'
        });

        fromObj.setData('index', toIndex);
        fromObj.setData('originalX', toSlot.x + 35);
        fromObj.setData('originalY', toSlot.y + 45);

        this.reorderPrepCards();
      }
    } else {
      const fromCard = this.battleCards[fromIndex];
      const fromObj = this.battleCardObjects[fromIndex];
      const toCard = this.battleCards[toIndex];
      const toObj = this.battleCardObjects[toIndex];

      const fromSlot = this.playerCardSlots[fromIndex];
      const toSlot = this.playerCardSlots[toIndex];

      if (toCard && toObj) {
        this.battleCards[fromIndex] = toCard;
        this.battleCardObjects[fromIndex] = toObj;
        this.battleCards[toIndex] = fromCard;
        this.battleCardObjects[toIndex] = fromObj;

        this.tweens.add({
          targets: fromObj,
          x: fromSlot.x + 35,
          y: fromSlot.y + 45,
          duration: 200,
          ease: 'Power2'
        });

        this.tweens.add({
          targets: toObj,
          x: toSlot.x + 35,
          y: toSlot.y + 45,
          duration: 200,
          ease: 'Power2'
        });

        fromObj.setData('index', fromIndex);
        fromObj.setData('originalX', fromSlot.x + 35);
        fromObj.setData('originalY', fromSlot.y + 45);
        toObj.setData('index', toIndex);
        toObj.setData('originalX', toSlot.x + 35);
        toObj.setData('originalY', toSlot.y + 45);
      } else {
        this.battleCards.splice(fromIndex, 1);
        this.battleCardObjects.splice(fromIndex, 1);
        this.battleCards.splice(toIndex, 0, fromCard);
        this.battleCardObjects.splice(toIndex, 0, fromObj);

        this.tweens.add({
          targets: fromObj,
          x: toSlot.x + 35,
          y: toSlot.y + 45,
          duration: 200,
          ease: 'Power2'
        });

        fromObj.setData('index', toIndex);
        fromObj.setData('originalX', toSlot.x + 35);
        fromObj.setData('originalY', toSlot.y + 45);

        this.reorderBattleCards();
      }
    }
    this.updateSlotOccupancy();
  }

  private moveCardToSlot(fromArea: 'prep' | 'battle', fromIndex: number, toArea: 'prep' | 'battle', toIndex: number): void {
    // 同区域内移动已由 swapCards 处理，这里只处理跨区域移动
    if (fromArea === toArea) return;

    let card: CardModel | undefined;
    let cardObj: Phaser.GameObjects.Container | undefined;

    // 从原区域移除卡牌
    if (fromArea === 'prep') {
      card = this.prepCards[fromIndex];
      cardObj = this.prepCardObjects[fromIndex];
      this.prepCards.splice(fromIndex, 1);
      this.prepCardObjects.splice(fromIndex, 1);
    } else {
      card = this.battleCards[fromIndex];
      cardObj = this.battleCardObjects[fromIndex];
      this.battleCards.splice(fromIndex, 1);
      this.battleCardObjects.splice(fromIndex, 1);
    }

    if (!card || !cardObj) return;

    // 插入到目标区域
    if (toArea === 'prep') {
      const existingCard = this.prepCards[toIndex];
      const existingObj = this.prepCardObjects[toIndex];
      const prepSlot = this.cardSlots[toIndex];

      if (existingCard && existingObj) {
        // 目标位置有卡牌，交换位置（将目标卡牌移到原区域）
        this.prepCards.splice(toIndex, 1);
        this.prepCardObjects.splice(toIndex, 1);

        // 将目标卡牌移到原区域
        if (fromArea === 'battle') {
          this.battleCards.splice(fromIndex, 0, existingCard);
          this.battleCardObjects.splice(fromIndex, 0, existingObj);
          existingObj.setData('area', 'battle');
          existingObj.setData('index', fromIndex);
          const battleSlot = this.playerCardSlots[fromIndex];
          this.tweens.add({
            targets: existingObj,
            x: battleSlot.x + 35,
            y: battleSlot.y + 45,
            duration: 200,
            ease: 'Power2'
          });
          existingObj.setData('originalX', battleSlot.x + 35);
          existingObj.setData('originalY', battleSlot.y + 45);
          this.reorderBattleCards();
        }
      }

      // 插入当前卡牌到目标位置
      this.prepCards.splice(toIndex, 0, card);
      this.prepCardObjects.splice(toIndex, 0, cardObj);
      cardObj.setData('area', 'prep');
      cardObj.setData('index', toIndex);
      this.tweens.add({
        targets: cardObj,
        x: prepSlot.x + 35,
        y: prepSlot.y + 45,
        duration: 200,
        ease: 'Power2'
      });
      cardObj.setData('originalX', prepSlot.x + 35);
      cardObj.setData('originalY', prepSlot.y + 45);

      this.reorderPrepCards();
    } else {
      const existingCard = this.battleCards[toIndex];
      const existingObj = this.battleCardObjects[toIndex];
      const battleSlot = this.playerCardSlots[toIndex];

      if (existingCard && existingObj) {
        // 目标位置有卡牌，交换位置（将目标卡牌移到原区域）
        this.battleCards.splice(toIndex, 1);
        this.battleCardObjects.splice(toIndex, 1);

        // 将目标卡牌移到原区域
        if (fromArea === 'prep') {
          this.prepCards.splice(fromIndex, 0, existingCard);
          this.prepCardObjects.splice(fromIndex, 0, existingObj);
          existingObj.setData('area', 'prep');
          existingObj.setData('index', fromIndex);
          const prepSlot = this.cardSlots[fromIndex];
          this.tweens.add({
            targets: existingObj,
            x: prepSlot.x + 35,
            y: prepSlot.y + 45,
            duration: 200,
            ease: 'Power2'
          });
          existingObj.setData('originalX', prepSlot.x + 35);
          existingObj.setData('originalY', prepSlot.y + 45);
          this.reorderPrepCards();
        }
      }

      // 插入当前卡牌到目标位置
      this.battleCards.splice(toIndex, 0, card);
      this.battleCardObjects.splice(toIndex, 0, cardObj);
      cardObj.setData('area', 'battle');
      cardObj.setData('index', toIndex);
      this.tweens.add({
        targets: cardObj,
        x: battleSlot.x + 35,
        y: battleSlot.y + 45,
        duration: 200,
        ease: 'Power2'
      });
      cardObj.setData('originalX', battleSlot.x + 35);
      cardObj.setData('originalY', battleSlot.y + 45);

      this.reorderBattleCards();
    }
    this.updateSlotOccupancy();
  }

  private reorderPrepCards(): void {
    this.prepCards.forEach((_card, index) => {
      const cardObj = this.prepCardObjects[index];
      if (cardObj) {
        cardObj.setData('area', 'prep');
        cardObj.setData('index', index);
        const slot = this.cardSlots[index];
        cardObj.setData('originalX', slot.x + 35);
        cardObj.setData('originalY', slot.y + 45);
      }
    });
  }

  private reorderBattleCards(): void {
    this.battleCards.forEach((_card, index) => {
      const cardObj = this.battleCardObjects[index];
      if (cardObj) {
        cardObj.setData('area', 'battle');
        cardObj.setData('index', index);
        const slot = this.playerCardSlots[index];
        cardObj.setData('originalX', slot.x + 35);
        cardObj.setData('originalY', slot.y + 45);
      }
    });
  }
}
