import { CardModel } from '../models/CardModel';

export interface ShopCard extends CardModel {
  price: number;
}

export const shopCards: ShopCard[] = [
  {
    id: 'shop_1',
    name: '火焰冲击',
    cost: 2,
    attack: 3,
    defense: 1,
    width: 1,
    type: 'attack',
    price: 10
  },
  {
    id: 'shop_2',
    name: '护盾壁垒',
    cost: 3,
    attack: 1,
    defense: 4,
    width: 1,
    type: 'defense',
    price: 15
  },
  {
    id: 'shop_3',
    name: '闪电打击',
    cost: 2,
    attack: 4,
    defense: 0,
    width: 1,
    type: 'attack',
    price: 12
  }
];
