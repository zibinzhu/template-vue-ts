export interface CardModel {
  id: string;
  name: string;
  cost: number;
  attack: number;
  defense: number;
  width: number; // 卡牌占用的格子数（1-3）
  image?: string;
  type?: string;
  price?: number;
}
