/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AlertCircle, Calendar, FileText, Printer, RefreshCw } from 'lucide-react';

const money = (value) => `UGX ${Number(value || 0).toLocaleString()}`;
const number = (value) => Number(value || 0).toLocaleString();
const todayISO = () => new Date().toISOString().slice(0, 10);
const firstOfMonth = () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);

export default function SupplierStatementsPage() {
  const supabase = createClient();
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [range, setRange] = useState({ start: firstOfMonth(), end: todayISO() });
  const [entries, setEntries] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [error, setError] = useState('');

  const loadSuppliers = async () => {
    setLoadingSuppliers(true);
    const { data, error } = await supabase.from('suppliers').select('id, name, code, phone').order('name');
    if (error) setError(error.message);
    setSuppliers(data || []);
    if (!supplierId && data?.length) setSupplierId(data[0].id);
    setLoadingSuppliers(false);
  };

  const loadStatement = async () => {
    if (!supplierId) return;
    setLoadingEntries(true);
    setError('');
    const { data, error } = await supabase
      .from('supplier_ledger_entries')
      .select('*, suppliers (id, name, code, phone)')
      .eq('supplier_id', supplierId)
      .gte('entry_date', range.start)
      .lte('entry_date', range.end)
      .order('entry_date', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) setError(error.message);
    setEntries(data || []);
    setLoadingEntries(false);
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
    loadStatement();
  }, [supplierId, range.start, range.end]);

  const selectedSupplier = suppliers.find((supplier) => supplier.id === supplierId);

  const totals = useMemo(() => ({
    deliveries: entries.reduce((sum, row) => sum + Number(row.debit_ugx || 0), 0),
    credits: entries.reduce((sum, row) => sum + Number(row.credit_ugx || 0), 0),
    kilograms: entries.reduce((sum, row) => sum + Number(row.kilograms || 0), 0),
    closing: entries.length ? Number(entries[entries.length - 1].balance_after_ugx || 0) : 0,
  }), [entries]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400"><FileText size={16} /> Supplier Statement</p>
            <h1 className="mt-2 text-3xl font-bold text-gray-950 dark:text-white">Supplier Statements</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Printable statement with deliveries, payments, recoveries, KGs, and balances.</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button onClick={loadStatement} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><RefreshCw size={16} /> Refresh</button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Printer size={16} /> Print Statement</button>
          </div>
        </div>
      </section>

      {error && <ErrorBox message={error} />}

      <section className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950 print:hidden">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Supplier</span>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="mt-2 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              {loadingSuppliers ? <option>Loading suppliers...</option> : suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name} {supplier.code ? `(${supplier.code})` : ''}</option>)}
            </select>
          </label>
          <DateInput label="From" value={range.start} onChange={(value) => setRange((old) => ({ ...old, start: value }))} />
          <DateInput label="To" value={range.end} onChange={(value) => setRange((old) => ({ ...old, end: value }))} />
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 p-4 sm:p-5 lg:p-6 dark:border-gray-800">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-950 dark:text-white">Great Pearl Coffee</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Supplier Statement</p>
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Period: {range.start} to {range.end}</p>
            </div>
            <div className="text-left md:text-right">
              <p className="text-sm text-gray-500 dark:text-gray-400">Supplier</p>
              <h3 className="text-xl font-bold text-gray-950 dark:text-white">{selectedSupplier?.name || '-'}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{selectedSupplier?.code || selectedSupplier?.phone || '-'}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-4">
          <Metric label="Delivery Value" value={money(totals.deliveries)} />
          <Metric label="Payments / Recoveries" value={money(totals.credits)} />
          <Metric label="Coffee KGs" value={number(totals.kilograms)} />
          <Metric label="Closing Balance" value={money(totals.closing)} />
        </div>

        <div className="overflow-x-auto responsive-table">
          <table className="w-full min-w-[950px] text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="p-4 text-left">Date</th>
                <th className="p-4 text-left">Type</th>
                <th className="p-4 text-left">Description</th>
                <th className="p-4 text-right">KGs</th>
                <th className="p-4 text-right">Debit</th>
                <th className="p-4 text-right">Credit</th>
                <th className="p-4 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loadingEntries ? (
                <tr><td colSpan="7" className="p-10 text-center text-gray-500 dark:text-gray-400">Loading statement...</td></tr>
              ) : entries.length === 0 ? (
                <tr><td colSpan="7" className="p-10 text-center text-gray-500 dark:text-gray-400">No statement entries found.</td></tr>
              ) : entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/70">
                  <td className="p-4 text-gray-700 dark:text-gray-300">{entry.entry_date}</td>
                  <td className="p-4"><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{String(entry.entry_type || '-').replaceAll('_', ' ')}</span></td>
                  <td className="p-4 text-gray-600 dark:text-gray-400">{entry.description || entry.reference || '-'}</td>
                  <td className="p-4 text-right text-gray-700 dark:text-gray-300">{number(entry.kilograms)}</td>
                  <td className="p-4 text-right font-medium text-gray-900 dark:text-gray-100">{money(entry.debit_ugx)}</td>
                  <td className="p-4 text-right font-medium text-red-600 dark:text-red-400">{money(entry.credit_ugx)}</td>
                  <td className="p-4 text-right font-bold text-gray-950 dark:text-white">{money(entry.balance_after_ugx)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return <label className="block"><span className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300"><Calendar size={15} /> {label}</span><input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white" /></label>;
}

function Metric({ label, value }) {
  return <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900"><p className="text-sm text-gray-500 dark:text-gray-400">{label}</p><h3 className="mt-2 font-bold text-gray-950 dark:text-white">{value}</h3></div>;
}

function ErrorBox({ message }) {
  return <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 print:hidden"><AlertCircle size={18} className="mt-0.5" /><div><p className="font-semibold">Could not load data</p><p className="text-sm">{message}</p></div></div>;
}
