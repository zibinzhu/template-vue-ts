import { GameObjects, Scene } from 'phaser';

import { EventBus } from '../EventBus';

export class MainMenu extends Scene
{
    background: GameObjects.Image;
    logo: GameObjects.Image;
    title: GameObjects.Text;

    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        this.background = this.add.image(512, 384, 'background');

        this.logo = this.add.image(512, 200, 'logo').setDepth(100);

        this.title = this.add.text(512, 300, '重生之人', {
            fontFamily: 'Arial Black', fontSize: 48, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center'
        }).setOrigin(0.5).setDepth(100);

        // 开始游戏按钮
        const startButton = this.add.text(512, 450, '开始游戏', {
            fontFamily: 'Arial Black',
            fontSize: 48,
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 8
        }).setOrigin(0.5).setDepth(100);

        startButton.setInteractive();
        startButton.on('pointerdown', () => {
            this.scene.start('CardGameScene');
        });

        // 悬停效果
        startButton.on('pointerover', () => {
            startButton.setColor('#ffff00');
            startButton.setScale(1.1);
        });

        startButton.on('pointerout', () => {
            startButton.setColor('#ffffff');
            startButton.setScale(1);
        });

        EventBus.emit('current-scene-ready', this);
    }
    
    changeScene ()
    {
        this.scene.start('CardGameScene');
    }
}