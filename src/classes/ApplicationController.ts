import inquirer from 'inquirer';
import { AccountManager } from './AccountManager';
import { Account } from './Account';
import { Transaction } from './Transaction';
import { TransactionType } from '../interfaces/TransactionType';

export class ApplicationController {
  public accountManager: AccountManager;

  constructor() {
    this.accountManager = new AccountManager();
  }

  async start(): Promise<void> {
    while (true) {
      console.clear();
      await this.showMainMenu();
    }
  }

  private async showMainMenu(): Promise<void> {
    const accounts = this.accountManager.getAllAccounts();
    
    const choices = [
      ...accounts.map(account => ({
        name: `${account.name} (Баланс: ${account.getBalance()})`,
        value: account.id
      })),
      { name: '➕ Создать новый счёт', value: 'create' },
      { name: '❌ Выход', value: 'exit' }
    ];

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'Выберите действие:',
        choices
      }
    ]);

    if (action === 'exit') {
      console.log('До свидания!');
      process.exit(0);
    } else if (action === 'create') {
      await this.createAccount();
    } else {
      await this.watchAccount(action);
    }
  }

  async createAccount(): Promise<void> {
    const { name } = await inquirer.prompt([
      {
        type: 'input',
        name: 'name',
        message: 'Введите название счёта:',
        validate: (input: string) => {
          if (!input.trim()) {
            return 'Название счёта не может быть пустым';
          }
          return true;
        }
      }
    ]);

    const account = new Account(name);
    this.accountManager.addAccount(account);
    console.log(`\n✅ Счёт "${name}" успешно создан!`);
    await this.waitForEnter();
  }

  async watchAccount(accountId: string): Promise<void> {
    const account = this.accountManager.getAccount(accountId);
    if (!account) {
      console.log('Счёт не найден');
      await this.waitForEnter();
      return;
    }

    while (true) {
      console.clear();
      console.log('═══════════════════════════════════════');
      console.log(account.getSummaryString());
      console.log('═══════════════════════════════════════\n');

      if (account.transactions.length > 0) {
        console.log('Транзакции:');
        account.transactions.forEach((transaction, index) => {
          console.log(`${index + 1}. ${transaction.toString()}`);
        });
        console.log('');
      } else {
        console.log('Транзакций пока нет.\n');
      }

      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'Выберите действие:',
          choices: [
            { name: '➕ Добавить транзакцию', value: 'add' },
            { name: '🗑️  Удалить транзакцию', value: 'remove' },
            { name: '📥 Экспортировать в CSV', value: 'export' },
            { name: '❌ Удалить счёт', value: 'delete' },
            { name: '⬅️  Вернуться к списку счетов', value: 'back' }
          ]
        }
      ]);

      if (action === 'back') {
        break;
      } else if (action === 'add') {
        await this.addTransaction(accountId);
      } else if (action === 'remove') {
        await this.removeTransaction(accountId);
      } else if (action === 'export') {
        await this.exportTransactionsToCSV(accountId);
      } else if (action === 'delete') {
        const shouldDelete = await this.removeAccount(accountId);
        if (shouldDelete) {
          break;
        }
      }
    }
  }

  async addTransaction(accountId: string): Promise<void> {
    const account = this.accountManager.getAccount(accountId);
    if (!account) {
      console.log('Счёт не найден');
      await this.waitForEnter();
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'amount',
        message: 'Введите сумму транзакции:',
        validate: (input: string) => {
          const amount = parseFloat(input);
          if (isNaN(amount) || amount <= 0) {
            return 'Сумма должна быть положительным числом';
          }
          return true;
        },
        filter: (input: string) => parseFloat(input)
      },
      {
        type: 'list',
        name: 'type',
        message: 'Выберите тип транзакции:',
        choices: [
          { name: '💰 Доход', value: 'income' },
          { name: '💸 Расход', value: 'expense' }
        ]
      },
      {
        type: 'input',
        name: 'date',
        message: 'Введите дату транзакции (YYYY-MM-DD):',
        default: today,
        validate: (input: string) => {
          const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
          if (!dateRegex.test(input)) {
            return 'Дата должна быть в формате YYYY-MM-DD';
          }
          const date = new Date(input);
          if (isNaN(date.getTime())) {
            return 'Некорректная дата';
          }
          return true;
        }
      },
      {
        type: 'input',
        name: 'description',
        message: 'Введите описание транзакции:',
        validate: (input: string) => {
          if (!input.trim()) {
            return 'Описание не может быть пустым';
          }
          return true;
        }
      }
    ]);

    const transaction = new Transaction(
      answers.amount,
      answers.type as TransactionType,
      answers.date,
      answers.description
    );

    account.addTransaction(transaction);
    console.log('\n✅ Транзакция успешно добавлена!');
    await this.waitForEnter();
  }

  async removeTransaction(accountId: string): Promise<void> {
    const account = this.accountManager.getAccount(accountId);
    if (!account) {
      console.log('Счёт не найден');
      await this.waitForEnter();
      return;
    }

    if (account.transactions.length === 0) {
      console.log('\n⚠️  Транзакций для удаления нет.');
      await this.waitForEnter();
      return;
    }

    const choices = account.transactions.map((transaction, index) => ({
      name: `${index + 1}. ${transaction.toString()}`,
      value: transaction.id
    }));

    const { transactionId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'transactionId',
        message: 'Выберите транзакцию для удаления:',
        choices
      }
    ]);

    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Вы уверены, что хотите удалить эту транзакцию?',
        default: false
      }
    ]);

    if (confirm) {
      const success = account.removeTransaction(transactionId);
      if (success) {
        console.log('\n✅ Транзакция успешно удалена!');
      } else {
        console.log('\n❌ Ошибка при удалении транзакции');
      }
    } else {
      console.log('\n❌ Удаление отменено');
    }

    await this.waitForEnter();
  }

  async removeAccount(accountId: string): Promise<boolean> {
    const account = this.accountManager.getAccount(accountId);
    if (!account) {
      console.log('Счёт не найден');
      await this.waitForEnter();
      return false;
    }

    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Вы уверены, что хотите удалить счёт "${account.name}"? Все транзакции будут удалены.`,
        default: false
      }
    ]);

    if (confirm) {
      const success = this.accountManager.removeAccount(accountId);
      if (success) {
        console.log('\n✅ Счёт успешно удалён!');
        await this.waitForEnter();
        return true;
      } else {
        console.log('\n❌ Ошибка при удалении счёта');
        await this.waitForEnter();
        return false;
      }
    } else {
      console.log('\n❌ Удаление отменено');
      await this.waitForEnter();
      return false;
    }
  }

  async exportTransactionsToCSV(accountId: string): Promise<void> {
    const account = this.accountManager.getAccount(accountId);
    if (!account) {
      console.log('Счёт не найден');
      await this.waitForEnter();
      return;
    }

    if (account.transactions.length === 0) {
      console.log('\n⚠️  Нет транзакций для экспорта.');
      await this.waitForEnter();
      return;
    }

    const { filename } = await inquirer.prompt([
      {
        type: 'input',
        name: 'filename',
        message: 'Введите имя файла (без расширения):',
        validate: (input: string) => {
          if (!input.trim()) {
            return 'Имя файла не может быть пустым';
          }
          if (!/^[a-zA-Z0-9_-]+$/.test(input)) {
            return 'Имя файла может содержать только буквы, цифры, дефисы и подчёркивания';
          }
          return true;
        }
      }
    ]);

    try {
      account.exportToCSV(filename);
      console.log(`\n✅ Транзакции успешно экспортированы в файл "${filename}.csv"`);
    } catch (error) {
      console.log(`\n❌ Ошибка при экспорте: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    await this.waitForEnter();
  }

  private async waitForEnter(): Promise<void> {
    await inquirer.prompt([
      {
        type: 'input',
        name: 'continue',
        message: 'Нажмите Enter для продолжения...'
      }
    ]);
  }
}

