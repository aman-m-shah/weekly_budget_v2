export type AccountType = "cash" | "credit";
export type TransactionType = "expense" | "payment" | "income";
export type TransactionSource = "manual" | "csv" | "plaid";
export type IncomeFrequency = "weekly" | "biweekly" | "semimonthly" | "monthly";
export type BillInstanceStatus = "upcoming" | "paid" | "overdue";

export interface Household {
  id: string;
  name: string;
  invite_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string | null;
  household_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  household_id: string;
  name: string;
  type: AccountType;
  current_balance: number;
  credit_limit: number | null;
  min_payment: number | null;
  min_payment_due_day: number | null;
  target_extra_paydown: number | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  household_id: string;
  name: string;
  monthly_budget_amount: number;
  is_discretionary: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface IncomeSource {
  id: string;
  household_id: string;
  name: string;
  amount: number;
  frequency: IncomeFrequency;
  next_date: string;
  account_id: string;
  created_at: string;
  updated_at: string;
}

export interface RecurringBill {
  id: string;
  household_id: string;
  name: string;
  amount: number;
  due_day: number | null;
  paid_from_account_id: string;
  category_id: string | null;
  is_auto_pay: boolean;
  created_at: string;
  updated_at: string;
}

export interface BillInstance {
  id: string;
  bill_id: string;
  due_date: string;
  amount: number;
  status: BillInstanceStatus;
  paid_date: string | null;
  transaction_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeeklyAllocation {
  id: string;
  household_id: string;
  category_id: string;
  week_start: string;
  planned_cash: number;
  planned_credit: number;
  created_at: string;
  updated_at: string;
}

export interface WeeklyPaydown {
  id: string;
  household_id: string;
  account_id: string;
  week_start: string;
  extra_amount: number;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  household_id: string;
  account_id: string;
  category_id: string | null;
  amount: number;
  date: string;
  memo: string | null;
  type: TransactionType;
  source: TransactionSource;
  bill_instance_id: string | null;
  import_batch_id: string | null;
  payment_to_account_id: string | null;
  plaid_transaction_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImportBatch {
  id: string;
  household_id: string;
  account_id: string;
  filename: string | null;
  status: string;
  uploaded_at: string;
}
