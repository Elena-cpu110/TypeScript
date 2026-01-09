import { ITransaction } from '../interfaces/ITransaction';
import { TransactionType } from '../interfaces/TransactionType';

export class Transaction implements ITransaction {
  public id: string;
  public amount: number;
  public type: TransactionType;
  public date: Date;
  public description: string;

  constructor(amount: number, type: TransactionType, date: string | Date, description: string) {
    this.id = this.generateId();
    this.amount = amount;
    this.type = type;
    this.date = typeof date === 'string' ? new Date(date) : date;
    this.description = description;
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  toString(): string {
    const dateStr = this.date.toISOString().split('T')[0];
    const sign = this.type === 'income' ? '+' : '-';
    return `${dateStr} ${sign}${this.amount} ${this.description}`;
  }
}

