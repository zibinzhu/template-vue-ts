import { CardModel } from './CardModel';

export class CardSlot {
  x: number;
  y: number;
  w: number;
  h: number;
  occupied: boolean;
  card?: CardModel;

  constructor(x: number, y: number, w: number, h: number) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.occupied = false;
    this.card = undefined;
  }
}
