import { IAccount } from '../interfaces/IAccount';
import { ITransaction } from '../interfaces/ITransaction';
import { ISummary } from '../interfaces/ISummary';
import { escapeCsvValue } from '../utils/escapeCsvValue';
import * as fs from 'fs';
import * as path from 'path';

export class Account implements IAccount {
  public id: string;
  public name: string;
  public transactions: ITransaction[];

  constructor(name: string) {
    this.id = this.generateId();
    this.name = name;
    this.transactions = [];
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  getBalance(): number {
    return this.transactions.reduce((balance, transaction) => {
      return balance + (transaction.type === 'income' ? transaction.amount : -transaction.amount);
    }, 0);
  }

  getSummary(): ISummary {
    const totalIncome = this.transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpense = this.transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense
    };
  }

  addTransaction(transaction: ITransaction): void {
    this.transactions.push(transaction);
  }

  removeTransaction(transactionId: string): boolean {
    const index = this.transactions.findIndex(t => t.id === transactionId);
    if (index !== -1) {
      this.transactions.splice(index, 1);
      return true;
    }
    return false;
  }

  exportToCSV(filename: string): void {
    const csvLines: string[] = [];
    csvLines.push('Date,Type,Amount,Description');
    
    this.transactions.forEach(transaction => {
      const date = transaction.date.toISOString().split('T')[0];
      const type = escapeCsvValue(transaction.type);
      const amount = transaction.amount.toString();
      const description = escapeCsvValue(transaction.description);
      csvLines.push(`${date},${type},${amount},${description}`);
    });

    const csvContent = csvLines.join('\n');
    const filePath = path.join(process.cwd(), `${filename}.csv`);
    
    try {
      fs.writeFileSync(filePath, csvContent, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to export CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  toString(): string {
    return `${this.name} (ID: ${this.id.substring(0, 8)}...)`;
  }

  getSummaryString(): string {
    const summary = this.getSummary();
    return `${this.name}\nБаланс: ${summary.balance}\nДоходы: ${summary.totalIncome}\nРасходы: ${summary.totalExpense}`;
  }
}

