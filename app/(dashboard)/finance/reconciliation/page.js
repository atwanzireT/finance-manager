/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AlertCircle, Calendar, ClipboardList, Printer, RefreshCw } from 'lucide-react';

const money = (value) => `UGX ${Number(value || 0).toLocaleString()}`;
const number = (value) => Number(value || 0).toLocaleString();
const todayISO = () => new Date().toISOString().slice(0, 10);
const amount = (row, keys) => keys.reduce((value, key) => value || Number(row?.[key] || 0), 0);

export default function FinanceReconciliationPage() {
  const supabase = createClient();
  const [range, setRange] = useState({ start: todayISO(), end: todayISO() });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payments, setPayments] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [recoveries, setRecoveries] = useState([]);
  const [cashTransactions, setCashTransactions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [lots, setLots] = useState([]);
  const [cashBalance, setCashBalance] = useState(0);
  const [actualClosing, setActualClosing] = useState('');

  const startDateTime = `${range.start}T00:00:00`;
  const endDateTime = `${range.end}T23:59:59`;

  const loadData = async () => {
    setLoading(true);
    setError('');

    const results = await Promise.all([
      supabase.from('supplier_payments').select('*, suppliers (id, name, code), finance_coffee_lots (id, quantity_kg, batch_number, grn_number)').gte('created_at', startDateTime).lte('created_at', endDateTime).order('created_at', { ascending: false }),
      supabase.from('supplier_advances').select('*, suppliers (id, name, code)').gte('created_at', startDateTime).lte('created_at', endDateTime).order('created_at', { ascending: false }),
      supabase.from('advance_recoveries').select('*, supplier_advances (id, supplier_id, suppliers (id, name, code))').gte('created_at', startDateTime).lte('created_at', endDateTime).order('created_at', { ascending: false }),
      supabase.from('finance_cash_transactions').select('*').gte('created_at', startDateTime).lte('created_at', endDateTime).order('created_at', { ascending: false }),
      supabase.from('finance_expenses').select('*').gte('created_at', startDateTime).lte('created_at', endDateTime).order('created_at', { ascending: false }),
      supabase.from('finance_coffee_lots').select('id, supplier_id, quantity_kg, unit_price_ugx, total_amount_ugx, balance_ugx, payment_status, finance_status, suppliers (id, name, code)'),
      supabase.from('finance_cash_balance').select('current_balance').limit(1).maybeSingle(),
    ]);

    const firstError = results.find((result) => result.error)?.error;
    if (firstError) setError(firstError.message);

    setPayments(results[0].data || []);
    setAdvances(results[1].data || []);
    setRecoveries(results[2].data || []);
    setCashTransactions(results[3].data || []);
    setExpenses(results[4].data || []);
    setLots(results[5].data || []);
    setCashBalance(Number(results[6].data?.current_balance || 0));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [range.start, range.end]);

  const summary = useMemo(() => {
    const supplierPayments = payments.reduce((sum, row) => sum + amount(row, ['amount_paid_ugx', 'amount_ugx', 'amount']), 0);
    const advancesIssued = advances.reduce((sum, row) => sum + amount(row, ['amount_ugx', 'amount_issued']), 0);
    const advancesRecovered = recoveries.reduce((sum, row) => sum + amount(row, ['recovered_ugx']), 0);
    const expenseTotal = expenses.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const cashTopups = cashTransactions.filter((row) => ['topup', 'cash_in', 'deposit', 'received'].includes(String(row.transaction_type || '').toLowerCase())).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const supplierBalances = lots.reduce((sum, row) => sum + Number(row.balance_ugx || 0), 0);
    const totalPayable = lots.reduce((sum, row) => sum + Number(row.total_amount_ugx || (Number(row.quantity_kg || 0) * Number(row.unit_price_ugx || 0))), 0);
    const coffeeKgs = lots.reduce((sum, row) => sum + Number(row.quantity_kg || 0), 0);
    const expectedClosing = cashBalance;
    const difference = actualClosing === '' ? 0 : Number(actualClosing || 0) - expectedClosing;
    return { supplierPayments, advancesIssued, advancesRecovered, expenseTotal, cashTopups, supplierBalances, totalPayable, coffeeKgs, expectedClosing, difference };
  }, [payments, advances, recoveries, expenses, cashTransactions, lots, cashBalance, actualClosing]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400"><ClipboardList size={16} /> Finance Balancing</p>
            <h1 className="mt-2 text-3xl font-bold text-gray-950 dark:text-white">Reconciliation</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Daily, weekly, or monthly balancing for supplier payments, advances, expenses, and cash.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <DateInput label="From" value={range.start} onChange={(value) => setRange((old) => ({ ...old, start: value }))} />
            <DateInput label="To" value={range.end} onChange={(value) => setRange((old) => ({ ...old, end: value }))} />
            <button onClick={loadData} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><RefreshCw size={16} /> Refresh</button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Printer size={16} /> Print</button>
          </div>
        </div>
      </section>

      {error && <ErrorBox message={error} />}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric label="Supplier Payments" value={money(summary.supplierPayments)} />
        <Metric label="Advances Issued" value={money(summary.advancesIssued)} />
        <Metric label="Advance Recoveries" value={money(summary.advancesRecovered)} />
        <Metric label="Supplier Balances" value={money(summary.supplierBalances)} />
        <Metric label="Expenses" value={money(summary.expenseTotal)} />
        <Metric label="Cash Top Ups" value={money(summary.cashTopups)} />
        <Metric label="Coffee KGs" value={number(summary.coffeeKgs)} />
        <Metric label="Current Cash Balance" value={money(cashBalance)} />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950 lg:col-span-1">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white">Cash Count</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Enter actual cash counted at day end to see the variance.</p>
          <label className="mt-5 block text-sm font-medium text-gray-700 dark:text-gray-300">Actual closing cash</label>
          <input value={actualClosing} onChange={(e) => setActualClosing(e.target.value)} type="number" placeholder="0" className="mt-2 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white" />
          <div className="mt-5 rounded-2xl bg-gray-50 p-4 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">Expected closing</p>
            <h3 className="text-xl font-bold text-gray-950 dark:text-white">{money(summary.expectedClosing)}</h3>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Difference</p>
            <h3 className={`text-xl font-bold ${summary.difference === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{money(summary.difference)}</h3>
          </div>
        </div>

        <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950 lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white">Balancing Notes</h2>
          <div className="mt-4 grid gap-3 text-sm text-gray-600 dark:text-gray-300 md:grid-cols-2">
            <Note title="Advance recovery" body="This is an internal offset against coffee payable. It is not cash-in." />
            <Note title="Supplier balances" body="Shows what the company still owes suppliers after payments and recoveries." />
            <Note title="Overpayment control" body="Supplier payment should not exceed the unpaid lot balance unless posted as an advance." />
            <Note title="Print report" body="Use the print button for daily, weekly, or monthly reconciliation support documents." />
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 p-4 dark:border-gray-800"><h2 className="font-bold text-gray-950 dark:text-white">Payments Made In Period</h2></div>
        <div className="overflow-x-auto responsive-table">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400"><tr><th className="p-4 text-left">Supplier</th><th className="p-4 text-left">Reference</th><th className="p-4 text-right">KGs</th><th className="p-4 text-right">Amount</th><th className="p-4 text-left">Date</th></tr></thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? <tr><td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">Loading reconciliation...</td></tr> : payments.length === 0 ? <tr><td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">No payments found in this period.</td></tr> : payments.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/70"><td className="p-4 font-semibold text-gray-950 dark:text-white">{row.suppliers?.name || '-'}</td><td className="p-4 text-gray-600 dark:text-gray-400">{row.reference || row.payment_reference || '-'}</td><td className="p-4 text-right text-gray-700 dark:text-gray-300">{number(row.finance_coffee_lots?.quantity_kg)}</td><td className="p-4 text-right font-bold text-gray-950 dark:text-white">{money(amount(row, ['amount_paid_ugx', 'amount_ugx', 'amount']))}</td><td className="p-4 text-gray-600 dark:text-gray-400">{new Date(row.created_at).toLocaleString()}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"><Calendar size={15} /><span>{label}</span><input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent text-gray-900 outline-none dark:text-white" /></label>;
}

function Metric({ label, value }) {
  return <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950"><p className="text-sm text-gray-500 dark:text-gray-400">{label}</p><h2 className="mt-2 text-2xl font-bold text-gray-950 dark:text-white">{value}</h2></div>;
}

function Note({ title, body }) {
  return <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900"><p className="font-semibold text-gray-950 dark:text-white">{title}</p><p className="mt-1 text-gray-600 dark:text-gray-400">{body}</p></div>;
}

function ErrorBox({ message }) {
  return <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 print:hidden"><AlertCircle size={18} className="mt-0.5" /><div><p className="font-semibold">Could not load data</p><p className="text-sm">{message}</p></div></div>;
}
