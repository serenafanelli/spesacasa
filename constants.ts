
import { Category, Payer } from './types';

export const CATEGORIES = Object.values(Category);
export const PAYERS = Object.values(Payer);

export const CATEGORY_COLORS: Record<Category, string> = {
  [Category.TASSE]: '#ef4444',
  [Category.ALIMENTARI]: '#10b981',
  [Category.CASA_ORDINARIA]: '#3b82f6',
  [Category.CASA_STRAORDINARIA]: '#8b5cf6',
  [Category.FIGLIO]: '#f59e0b',
  [Category.SVAGO]: '#ec4899',
};
