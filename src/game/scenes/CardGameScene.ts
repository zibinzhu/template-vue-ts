import { EventBus } from '../EventBus';
import { Scene, GameObjects } from 'phaser';

/**
 * 卡牌类
 */
class Card {
    id: string;
    size: number; // 占据格子数，1-3
    occupiedCells: number[]; // 占用的格子索引列表
    areaType: 'prepare' | 'battle'; // 所属区域
    originalPosition: { x: number, y: number }; // 拖拽前原始位置
    cardObject: GameObjects.Container; // Phaser显示对象

    constructor(id: string, size: number, areaType: 'prepare' | 'battle', cardObject: GameObjects.Container) {
        this.id = id;
        this.size = size;
        this.areaType = areaType;
        this.cardObject = cardObject;
        this.occupiedCells = [];
        this.originalPosition = { x: cardObject.x, y: cardObject.y };
    }

    /**
     * 更新占用格子
     */
    setOccupiedCells(cells: number[]): void {
        this.occupiedCells = cells;
    }

    /**
     * 获取卡牌宽度（像素）
     */
    getWidth(cellWidth: number): number {
        return cellWidth * this.size - 10; // 减去间距
    }
}

export class CardGameScene extends Scene
{
    // 状态变量
    private isBattlePhase: boolean = false;

    // UI元素引用
    // @ts-ignore
    private topAvatar!: GameObjects.Container;
    private topAvatarText!: GameObjects.Text;
    private topName!: GameObjects.Text;
    // @ts-ignore
    private bottomAvatar!: GameObjects.Container;
    private bottomAvatarText!: GameObjects.Text;
    // @ts-ignore
    private bottomName!: GameObjects.Text;
    // @ts-ignore
    private prepareCardArea!: GameObjects.Container;
    // @ts-ignore
    private battleCardArea!: GameObjects.Container;
    private prepareAreaLabel!: GameObjects.Text;
    private battleAreaLabel!: GameObjects.Text;
    private button!: GameObjects.Text;

    // 常量
    private readonly SCENE_WIDTH = 1024;
    private readonly SCENE_HEIGHT = 768;
    private readonly TOP_HEIGHT = this.SCENE_HEIGHT * 0.15;      // 顶部区域高度
    private readonly CARD_AREA_HEIGHT = this.SCENE_HEIGHT * 0.35; // 每个卡牌区域高度
    private readonly BOTTOM_HEIGHT = this.SCENE_HEIGHT * 0.15;    // 底部区域高度

    // 卡牌放置系统属性
    private cards: Card[] = []; // 所有卡牌
    private prepareCards: Card[] = []; // 备战区卡牌
    private battleCards: Card[] = []; // 对战区卡牌
    private prepareGridOccupied: boolean[] = new Array(10).fill(false); // 备战区格子占用状态
    private battleGridOccupied: boolean[] = new Array(10).fill(false); // 对战区格子占用状态
    private draggedCard: Card | null = null; // 当前拖拽的卡牌
    private dragOffset: { x: number, y: number } = { x: 0, y: 0 }; // 拖拽偏移量
    private cellWidth: number = 0; // 格子宽度（像素），在createCardAreas中计算
    private cellHeight: number = 0; // 格子高度（像素），在createCardAreas中计算

    constructor ()
    {
        super('CardGameScene');
    }

    create ()
    {
        // 设置背景
        this.cameras.main.setBackgroundColor(0x0f1a2e);

        // 创建UI组件
        this.createTopSection();
        this.createCardAreas();
        this.createBottomSection();
        this.createButton();

        // 初始化测试卡牌
        this.initializeTestCards();

        // 初始UI状态
        this.updateUI();

        // 通知Vue场景已就绪
        EventBus.emit('current-scene-ready', this);
    }

    

    /**
     * 创建顶部区域（商店/对手）
     */
    private createTopSection(): void
    {
        const centerX = this.SCENE_WIDTH / 2;
        const centerY = this.TOP_HEIGHT / 2;

        // 创建头像（矩形+文字）
        const avatarResult = this.createAvatar(centerX - 100, centerY, 80, 80, 'S'); // S代表商店（初始状态）
        this.topAvatar = avatarResult.container;
        this.topAvatarText = avatarResult.text;

        // 昵称
        this.topName = this.add.text(centerX + 20, centerY, '', {
            fontFamily: 'Arial Black',
            fontSize: '36px',
            color: '#ffffff',
            stroke: '#005588',
            strokeThickness: 3
        }).setOrigin(0, 0.5).setShadow(2, 2, 'rgba(0, 0, 0, 0.5)', 3);
    }

    /**
     * 创建两个卡牌区域
     */
    private createCardAreas(): void
    {
        // 备战卡牌区域（上方）
        const prepareResult = this.createCardArea(
            this.TOP_HEIGHT,
            '玩家备战卡牌区'
        );
        this.prepareCardArea = prepareResult.container;
        this.prepareAreaLabel = prepareResult.label;

        // 对战卡牌区域（下方）
        const battleResult = this.createCardArea(
            this.TOP_HEIGHT + this.CARD_AREA_HEIGHT,
            '玩家对战卡牌区'
        );
        this.battleCardArea = battleResult.container;
        this.battleAreaLabel = battleResult.label;
    }

    /**
     * 创建单个卡牌区域
     * @param y 区域顶部Y坐标
     * @param label 区域标签文本
     */
    private createCardArea(y: number, label: string): { container: GameObjects.Container, label: GameObjects.Text }
    {
        const container = this.add.container(0, y);
        const width = this.SCENE_WIDTH - 100;
        const height = this.CARD_AREA_HEIGHT;

        // 区域背景
        const background = this.add.graphics();
        background.fillStyle(0x1e2a4a, 0.9);
        background.fillRoundedRect(50, 0, width, height, 10);
        background.lineStyle(2, 0x00d4ff, 0.8);
        background.strokeRoundedRect(50, 0, width, height, 10);
        container.add(background);

        // 区域标签
        const labelText = this.add.text(this.SCENE_WIDTH / 2, 20, label, {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#88ffff',
            fontStyle: 'bold'
        }).setOrigin(0.5, 0);
        container.add(labelText);

        // 10个格子
        const gridWidth = width - 40;
        const gridHeight = height - 60;
        const cellWidth = gridWidth / 10;
        if (this.cellWidth === 0) {
            this.cellWidth = cellWidth;
        }
        const cellHeight = gridHeight * 0.8;
        if (this.cellHeight === 0) {
            this.cellHeight = cellHeight;
        }
        const startX = 50 + 20;
        const startY = 50;

        for (let i = 0; i < 10; i++)
        {
            const cellX = startX + i * cellWidth;
            const cellY = startY;

            // 格子背景
            const cellBg = this.add.graphics();
            // 交替颜色以便区分格子
            const fillColor = i % 2 === 0 ? 0x2d3b5d : 0x3a4a6d;
            cellBg.fillStyle(fillColor, 0.9);
            cellBg.fillRoundedRect(cellX, cellY, cellWidth - 5, cellHeight, 5);
            cellBg.lineStyle(2, 0x00d4ff, 0.7);
            cellBg.strokeRoundedRect(cellX, cellY, cellWidth - 5, cellHeight, 5);
            container.add(cellBg);

            // 格子编号
            const cellText = this.add.text(cellX + cellWidth / 2, cellY + cellHeight / 2, (i + 1).toString(), {
                fontFamily: 'Arial',
                fontSize: '18px',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0.5);
            container.add(cellText);

            // 点击事件（后续扩展）
            cellBg.setInteractive(new Phaser.Geom.Rectangle(cellX, cellY, cellWidth - 5, cellHeight), Phaser.Geom.Rectangle.Contains);
            cellBg.on('pointerdown', () => {
                console.log(`点击格子 ${i + 1}`);
            });
        }

        return { container, label: labelText };
    }

    /**
     * 创建底部区域（玩家）
     */
    private createBottomSection(): void
    {
        const centerX = this.SCENE_WIDTH / 2;
        const bottomY = this.SCENE_HEIGHT - this.BOTTOM_HEIGHT / 2;

        // 创建头像（矩形+文字）
        const avatarResult = this.createAvatar(centerX - 100, bottomY, 80, 80, 'P');
        this.bottomAvatar = avatarResult.container;
        this.bottomAvatarText = avatarResult.text;

        // 昵称
        this.bottomName = this.add.text(centerX + 20, bottomY, '玩家昵称', {
            fontFamily: 'Arial Black',
            fontSize: '36px',
            color: '#ffffff',
            stroke: '#005588',
            strokeThickness: 3
        }).setOrigin(0, 0.5).setShadow(2, 2, 'rgba(0, 0, 0, 0.5)', 3);
    }

    /**
     * 创建头像（矩形+文字）
     * @param x 头像中心X坐标
     * @param y 头像中心Y坐标
     * @param width 头像宽度
     * @param height 头像高度
     * @param text 头像文字（例如：P-玩家，S-商店，O-对手）
     * @returns 包含容器和文字对象的对象
     */
    private createAvatar(x: number, y: number, width: number, height: number, text: string): { container: GameObjects.Container, text: GameObjects.Text }
    {
        const container = this.add.container(x, y);
        
        // 根据角色文字决定颜色
        let fillColor, borderColor;
        switch (text) {
            case 'P': // 玩家
                fillColor = 0x4a6fa5; // 蓝色
                borderColor = 0x88bbff; // 浅蓝色
                break;
            case 'S': // 商店
                fillColor = 0xff9900; // 橙色
                borderColor = 0xffcc66; // 浅橙色
                break;
            case 'O': // 对手
                fillColor = 0xff5555; // 红色
                borderColor = 0xff8888; // 浅红色
                break;
            default:
                fillColor = 0x9b59b6; // 紫色
                borderColor = 0xcc99ff; // 浅紫色
        }
        
        // 矩形背景
        const background = this.add.graphics();
        background.fillStyle(fillColor, 1);
        background.fillRoundedRect(-width/2, -height/2, width, height, 10);
        background.lineStyle(3, borderColor, 1);
        background.strokeRoundedRect(-width/2, -height/2, width, height, 10);
        container.add(background);
        
        // 文字
        const textObj = this.add.text(0, 0, text, {
            fontFamily: 'Arial Black',
            fontSize: '32px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        container.add(textObj);
        
        return { container, text: textObj };
    }

    /**
     * 创建切换按钮
     */
    private createButton(): void
    {
        const buttonX = this.SCENE_WIDTH - 150;
        const buttonY = this.TOP_HEIGHT + this.CARD_AREA_HEIGHT;

        this.button = this.add.text(buttonX, buttonY, '', {
            fontFamily: 'Arial Black',
            fontSize: '28px',
            color: '#ffffff',
            backgroundColor: '#00aaff',
            padding: { x: 25, y: 15 },
            stroke: '#005588',
            strokeThickness: 3
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setShadow(3, 3, 'rgba(0, 0, 0, 0.5)', 5);

        // 按钮悬停效果
        this.button.on('pointerover', () => {
            this.button.setBackgroundColor('#00d4ff');
            this.button.setScale(1.05);
        });
        this.button.on('pointerout', () => {
            this.button.setBackgroundColor('#00aaff');
            this.button.setScale(1);
        });

        // 点击事件
        this.button.on('pointerdown', () => {
            this.isBattlePhase = !this.isBattlePhase;
            this.updateUI();
        });
    }

    /**
     * 更新UI状态
     */
    private updateUI(): void
    {
        if (this.isBattlePhase)
        {
            // 对战时场景
            this.topAvatarText.setText('O'); // O代表对手
            this.topName.setText('对手昵称');
            this.button.setText('备战');
            // 上方卡牌区域变为对手对战卡牌区
            this.prepareAreaLabel.setText('对手对战卡牌区');
            // 下方卡牌区域标签不变
            this.battleAreaLabel.setText('玩家对战卡牌区');
            // 可以调整格子样式以示区别（例如颜色）
        }
        else
        {
            // 备战时场景
            this.topAvatarText.setText('S'); // S代表商店
            this.topName.setText('商店昵称');
            this.button.setText('战斗');
            // 上方卡牌区域恢复为玩家备战卡牌区
            this.prepareAreaLabel.setText('玩家备战卡牌区');
            // 下方卡牌区域标签不变
            this.battleAreaLabel.setText('玩家对战卡牌区');
        }
        
        // 底部玩家头像文字保持不变（P代表玩家）
        this.bottomAvatarText.setText('P');
    }

    /**
     * 创建卡牌实例
     * @param size 卡牌大小（占据格子数）
     * @param areaType 区域类型：'prepare'备战区 / 'battle'对战区
     * @param cellIndex 起始格子索引（0-9）
     * @returns 创建的卡牌对象
     */
    private createCard(size: number, areaType: 'prepare' | 'battle', cellIndex: number): Card {
        const id = `card_${Date.now()}_${Math.random()}`;
        // 计算卡牌位置
        const startX = 50 + 20; // 与createCardArea中的startX一致
        const startY = 50; // 与createCardArea中的startY一致
        const cardWidth = this.cellWidth * size - 10; // 宽度按占据格子数比例，减去间距
        const cardHeight = this.cellHeight - 10; // 高度与格子高度一致，减去间距
        const cardX = startX + cellIndex * this.cellWidth + cardWidth / 2 + 5; // 居中在占用的格子上
        const cardY = startY + cardHeight / 2 + 5;

        // 创建卡牌容器
        const cardContainer = this.add.container(cardX, cardY);
        // 卡牌背景
        const cardBg = this.add.graphics();
        cardBg.fillStyle(0x4a6fa5, 1);
        cardBg.fillRoundedRect(-cardWidth/2, -cardHeight/2, cardWidth, cardHeight, 10);
        cardBg.lineStyle(3, 0x88bbff, 1);
        cardBg.strokeRoundedRect(-cardWidth/2, -cardHeight/2, cardWidth, cardHeight, 10);
        cardContainer.add(cardBg);
        // 卡牌文字（显示大小）
        const cardText = this.add.text(0, 0, size.toString(), {
            fontFamily: 'Arial Black',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);
        cardContainer.add(cardText);

        // 设置交互
        cardContainer.setInteractive(new Phaser.Geom.Rectangle(-cardWidth/2, -cardHeight/2, cardWidth, cardHeight), Phaser.Geom.Rectangle.Contains);
        cardContainer.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            this.onCardPointerDown(card, pointer);
        });

        // 创建Card实例
        const card = new Card(id, size, areaType, cardContainer);
        card.setOccupiedCells(Array.from({length: size}, (_, i) => cellIndex + i));
        // 添加到管理列表
        this.cards.push(card);
        if (areaType === 'prepare') {
            this.prepareCards.push(card);
            // 占用格子
            for (let i = 0; i < size; i++) {
                this.prepareGridOccupied[cellIndex + i] = true;
            }
        } else {
            this.battleCards.push(card);
            for (let i = 0; i < size; i++) {
                this.battleGridOccupied[cellIndex + i] = true;
            }
        }
        return card;
    }

    /**
     * 卡牌指针按下事件（开始拖拽）
     */
    private onCardPointerDown(card: Card, pointer: Phaser.Input.Pointer): void {
        this.draggedCard = card;
        this.dragOffset.x = card.cardObject.x - pointer.worldX;
        this.dragOffset.y = card.cardObject.y - pointer.worldY;
        // 记录原始位置
        card.originalPosition = { x: card.cardObject.x, y: card.cardObject.y };
        // 设置卡牌为半透明
        card.cardObject.setAlpha(0.7);
        // 将卡牌移到顶层
        this.children.bringToTop(card.cardObject);
        // 启用全局指针移动和抬起监听
        this.input.on('pointermove', this.onPointerMove, this);
        this.input.on('pointerup', this.onPointerUp, this);
    }

    /**
     * 指针移动事件（拖拽中）
     */
    private onPointerMove(pointer: Phaser.Input.Pointer): void {
        if (!this.draggedCard) return;
        this.draggedCard.cardObject.x = pointer.worldX + this.dragOffset.x;
        this.draggedCard.cardObject.y = pointer.worldY + this.dragOffset.y;
    }

    /**
     * 指针抬起事件（结束拖拽）
     */
    private onPointerUp(pointer: Phaser.Input.Pointer): void {
        if (!this.draggedCard) return;
        // 恢复透明度
        this.draggedCard.cardObject.setAlpha(1);
        // 尝试放置卡牌
        this.tryPlaceCard(this.draggedCard, pointer.worldX, pointer.worldY);
        // 清除拖拽状态
        this.draggedCard = null;
        // 移除全局监听
        this.input.off('pointermove', this.onPointerMove, this);
        this.input.off('pointerup', this.onPointerUp, this);
    }

    /**
     * 尝试放置卡牌
     */
    private tryPlaceCard(card: Card, worldX: number, worldY: number): void {
        // 1. 判断卡牌位于哪个区域附近
        const areaType = this.getOverlappingAreaType(card, worldX, worldY);
        if (!areaType) {
            // 不在任何区域附近，返回原位置
            card.cardObject.x = card.originalPosition.x;
            card.cardObject.y = card.originalPosition.y;
            return;
        }
        // 2. 计算最近的格子索引
        const cellIndex = this.getNearestCellIndex(worldX, worldY, areaType);
        // 3. 检查是否有足够连续空闲格子
        if (!this.hasEnoughContinuousCells(areaType, cellIndex, card.size)) {
            // 格子不足，红框闪烁并返回原位置
            this.flashRedBorder(areaType, cellIndex, card.size);
            card.cardObject.x = card.originalPosition.x;
            card.cardObject.y = card.originalPosition.y;
            return;
        }
        // 4. 放置卡牌（简化：直接占用格子，不挤动）
        this.placeCard(card, areaType, cellIndex);
    }

    /**
     * 获取卡牌区域的矩形边界（世界坐标）
     */
    private getAreaBounds(areaType: 'prepare' | 'battle'): Phaser.Geom.Rectangle {
        const areaContainer = areaType === 'prepare' ? this.prepareCardArea : this.battleCardArea;
        const bounds = areaContainer.getBounds();
        // 转换为世界坐标
        return new Phaser.Geom.Rectangle(
            bounds.x + areaContainer.x,
            bounds.y + areaContainer.y,
            bounds.width,
            bounds.height
        );
    }

    /**
     * 计算卡牌与两个区域的矩形重合度，返回重合度较高的区域类型，如果没有重合则返回null
     */
    // @ts-ignore
    private getOverlappingAreaType(card: Card, worldX: number, worldY: number): 'prepare' | 'battle' | null {
        // 简单起见，使用卡牌当前位置（worldX, worldY）作为中心点
        const cardRect = new Phaser.Geom.Rectangle(worldX - 50, worldY - 50, 100, 100); // 假设卡牌大致100x100像素
        const prepareBounds = this.getAreaBounds('prepare');
        const battleBounds = this.getAreaBounds('battle');
        const prepOverlap = Phaser.Geom.Rectangle.Intersection(cardRect, prepareBounds);
        const battleOverlap = Phaser.Geom.Rectangle.Intersection(cardRect, battleBounds);
        const prepArea = prepOverlap ? prepOverlap.width * prepOverlap.height : 0;
        const battleArea = battleOverlap ? battleOverlap.width * battleOverlap.height : 0;
        if (prepArea === 0 && battleArea === 0) return null;
        return prepArea >= battleArea ? 'prepare' : 'battle';
    }

    /**
     * 根据世界坐标计算最近的格子索引
     */
    // @ts-ignore
    private getNearestCellIndex(worldX: number, worldY: number, areaType: 'prepare' | 'battle'): number {
        const areaBounds = this.getAreaBounds(areaType);
        const startX = 50 + 20; // 与createCardArea中的startX一致
        const localX = worldX - areaBounds.x - startX;
        // 计算格子索引，限制在0-9之间
        let cellIndex = Math.round(localX / this.cellWidth);
        if (cellIndex < 0) cellIndex = 0;
        if (cellIndex > 9) cellIndex = 9;
        return cellIndex;
    }

    /**
     * 检查指定区域是否有足够连续空闲格子
     */
    private hasEnoughContinuousCells(areaType: 'prepare' | 'battle', startCell: number, size: number): boolean {
        const occupied = areaType === 'prepare' ? this.prepareGridOccupied : this.battleGridOccupied;
        if (startCell + size > 10) return false; // 超出边界
        for (let i = startCell; i < startCell + size; i++) {
            if (occupied[i]) return false;
        }
        return true;
    }

    /**
     * 重新排列指定区域的卡牌，使其紧凑排列（不留空隙）
     */
    private rearrangeCards(areaType: 'prepare' | 'battle'): void {
        const cards = areaType === 'prepare' ? this.prepareCards : this.battleCards;
        const occupied = areaType === 'prepare' ? this.prepareGridOccupied : this.battleGridOccupied;
        // 释放所有格子
        for (const card of cards) {
            for (const cell of card.occupiedCells) {
                occupied[cell] = false;
            }
        }
        // 按起始格子排序
        cards.sort((a, b) => a.occupiedCells[0] - b.occupiedCells[0]);
        // 从左到右分配格子
        let nextCell = 0;
        for (const card of cards) {
            // 寻找连续空闲格子
            while (nextCell + card.size <= 10) {
                let free = true;
                for (let i = 0; i < card.size; i++) {
                    if (occupied[nextCell + i]) {
                        free = false;
                        break;
                    }
                }
                if (free) break;
                nextCell++;
            }
            // 分配格子
            const newCells = Array.from({length: card.size}, (_, i) => nextCell + i);
            card.setOccupiedCells(newCells);
            for (const cell of newCells) {
                occupied[cell] = true;
            }
            // 更新位置
            this.updateCardPosition(card, areaType);
            nextCell += card.size;
        }
    }

    /**
     * 放置卡牌到指定区域和格子（简化版，不挤动）
     */
    private placeCard(card: Card, areaType: 'prepare' | 'battle', cellIndex: number): void {
        // 如果卡牌原来在另一个区域，需要先移除
        if (card.areaType !== areaType) {
            this.removeCardFromArea(card, card.areaType);
            card.areaType = areaType;
        }
        // 释放原占用格子
        this.freeCardCells(card);
        // 占用新格子
        const occupied = areaType === 'prepare' ? this.prepareGridOccupied : this.battleGridOccupied;
        for (let i = 0; i < card.size; i++) {
            occupied[cellIndex + i] = true;
        }
        card.setOccupiedCells(Array.from({length: card.size}, (_, i) => cellIndex + i));
        // 更新卡牌位置
        this.updateCardPosition(card, areaType);
        // 添加到对应区域列表
        if (areaType === 'prepare' && !this.prepareCards.includes(card)) {
            this.prepareCards.push(card);
        } else if (areaType === 'battle' && !this.battleCards.includes(card)) {
            this.battleCards.push(card);
        }
        // 重新排列该区域卡牌，实现挤向两边效果
        this.rearrangeCards(areaType);
    }

    /**
     * 从区域中移除卡牌（仅从列表移除，不销毁）
     */
    private removeCardFromArea(card: Card, areaType: 'prepare' | 'battle'): void {
        if (areaType === 'prepare') {
            const index = this.prepareCards.indexOf(card);
            if (index >= 0) this.prepareCards.splice(index, 1);
        } else {
            const index = this.battleCards.indexOf(card);
            if (index >= 0) this.battleCards.splice(index, 1);
        }
    }

    /**
     * 释放卡牌占用的格子
     */
    private freeCardCells(card: Card): void {
        const occupied = card.areaType === 'prepare' ? this.prepareGridOccupied : this.battleGridOccupied;
        for (const cell of card.occupiedCells) {
            occupied[cell] = false;
        }
    }

    /**
     * 更新卡牌显示位置
     */
    // @ts-ignore
    // @ts-ignore
    private updateCardPosition(card: Card, areaType: 'prepare' | 'battle'): void {
        const startX = 50 + 20;
        const startY = 50;
        const cardWidth = this.cellWidth * card.size - 10;
        const cardHeight = this.cellHeight - 10;
        const cardX = startX + card.occupiedCells[0] * this.cellWidth + cardWidth / 2 + 5;
        const cardY = startY + cardHeight / 2 + 5;
        card.cardObject.x = cardX;
        card.cardObject.y = cardY;
        // 更新原始位置
        card.originalPosition = { x: cardX, y: cardY };
    }

    /**
     * 红框闪烁反馈
     */
    private flashRedBorder(areaType: 'prepare' | 'battle', startCell: number, size: number): void {
        const areaContainer = areaType === 'prepare' ? this.prepareCardArea : this.battleCardArea;
        const startX = 50 + 20 + startCell * this.cellWidth;
        const startY = 50;
        const width = this.cellWidth * size - 5;
        const height = this.cellHeight - 5;
        const flashRect = this.add.graphics();
        flashRect.lineStyle(4, 0xff0000, 1);
        flashRect.strokeRoundedRect(startX, startY, width, height, 5);
        areaContainer.add(flashRect);
        // 闪烁动画
        this.tweens.add({
            targets: flashRect,
            alpha: 0,
            duration: 500,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                flashRect.destroy();
            }
        });
    }

    /**
     * 初始化测试卡牌
     */
    private initializeTestCards(): void {
        // 创建3个测试卡牌，大小分别为1、2、3，放置在备战区前几个格子
        this.createCard(1, 'prepare', 0);
        this.createCard(2, 'prepare', 2);
        this.createCard(3, 'prepare', 5);
    }

    /**
     * 切换场景状态（供外部调用）
     */
    public toggleBattlePhase(): void
    {
        this.isBattlePhase = !this.isBattlePhase;
        this.updateUI();
    }

    /**
     * 改变场景（供Vue调用）
     */
    public changeScene(): void
    {
        this.scene.start('MainMenu');
    }
}