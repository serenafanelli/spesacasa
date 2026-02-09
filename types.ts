
export enum Category {
  TASSE = 'tasse',
  ALIMENTARI = 'alimentari',
  CASA_ORDINARIA = 'casa ordinaria',
  CASA_STRAORDINARIA = 'casa straordinaria',
  FIGLIO = 'figlio',
  SVAGO = 'svago'
}

export enum Payer {
  KIMON = 'Kimon',
  SERENA = 'Serena'
}

export interface Expense {
  id: string;
  category: Category;
  description: string;
  payer: Payer;
  amount: number;
  date: string;
}

export interface ExtractedExpense {
  category: Category;
  description: string;
  payer: Payer;
  amount: number;
}
