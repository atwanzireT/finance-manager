/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AlertCircle, HandCoins, Printer, RefreshCw, Search, Wallet } from 'lucide-react';

const money = (value) => `UGX ${Number(value || 0).toLocaleString()}`;
const date = (value) => (value ? new Date(value).toLocaleDateString() : '-');
const getIssued = (row) => Number(row.amount_ugx ?? row.amount_issued ?? 0);
const getRecovered = (row) => Number(row.recovered_ugx ?? row.amount_recovered ?? 0);
const getOutstanding = (row) => Number(row.outstanding_ugx ?? row.outstanding_amount ?? 0);

export default function SupplierAdvancesPage() {
  const supabase = createClient();
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadAdvances = async () => {
    setLoading(true);
    setError('');
    const { data, error } = await supabase
      .from('supplier_advances')
      .select('*, suppliers (id, name, code, phone)')
      .order('created_at', { ascending: false });

    if (error) setError(error.message);
    setAdvances(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAdvances();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return advances;
    return advances.filter((row) => [row.suppliers?.name, row.suppliers?.code, row.suppliers?.phone, row.reference, row.status, row.reason].some((value) => String(value || '').toLowerCase().includes(q)));
  }, [advances, search]);

  const totals = useMemo(() => ({
    issued: advances.reduce((sum, row) => sum + getIssued(row), 0),
    recovered: advances.reduce((sum, row) => sum + getRecovered(row), 0),
    outstanding: advances.reduce((sum, row) => sum + getOutstanding(row), 0),
  }), [advances]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 lg:p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400"><Wallet size={16} /> Supplier Advance Control</p>
            <h1 className="mt-2 text-3xl font-bold text-gray-950 dark:text-white">Supplier Advances</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Track advances issued, recovered from coffee, and balances still owed to the company.</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button onClick={loadAdvances} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><RefreshCw size={16} /> Refresh</button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Printer size={16} /> Print</button>
          </div>
        </div>
      </section>

      {error && <ErrorBox message={error} />}

      <section className="grid gap-4 md:grid-cols-3">
        <Metric label="Advances Issued" value={money(totals.issued)} icon={<HandCoins size={20} />} />
        <Metric label="Recovered From Coffee" value={money(totals.recovered)} icon={<RefreshCw size={20} />} />
        <Metric label="Outstanding Advances" value={money(totals.outstanding)} icon={<Wallet size={20} />} />
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 dark:border-gray-800 md:flex-row md:items-center md:justify-between print:hidden">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search supplier, reference, status..." className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white" />
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{filtered.length} advances</p>
        </div>

        <div className="overflow-x-auto responsive-table">
          <table className="w-full min-w-[950px] text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="p-4 text-left">Supplier</th>
                <th className="p-4 text-right">Issued</th>
                <th className="p-4 text-right">Recovered</th>
                <th className="p-4 text-right">Outstanding</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left">Reference</th>
                <th className="p-4 text-left">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr><td colSpan="7" className="p-10 text-center text-gray-500 dark:text-gray-400">Loading advances...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="7" className="p-10 text-center text-gray-500 dark:text-gray-400">No supplier advances found.</td></tr>
              ) : filtered.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/70">
                  <td className="p-4"><p className="font-semibold text-gray-950 dark:text-white">{row.suppliers?.name || 'Unknown supplier'}</p><p className="text-xs text-gray-500 dark:text-gray-400">{row.suppliers?.code || row.suppliers?.phone || '-'}</p></td>
                  <td className="p-4 text-right font-medium text-gray-900 dark:text-gray-100">{money(getIssued(row))}</td>
                  <td className="p-4 text-right font-medium text-emerald-600 dark:text-emerald-400">{money(getRecovered(row))}</td>
                  <td className="p-4 text-right font-bold text-red-600 dark:text-red-400">{money(getOutstanding(row))}</td>
                  <td className="p-4"><span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">{row.status || (getOutstanding(row) > 0 ? 'OPEN' : 'CLOSED')}</span></td>
                  <td className="p-4 text-gray-600 dark:text-gray-400">{row.reference || '-'}</td>
                  <td className="p-4 text-gray-700 dark:text-gray-300">{date(row.created_at || row.issued_at || row.advance_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value, icon }) {
  return <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950"><div className="flex items-start sm:items-center justify-between gap-3"><p className="text-sm text-gray-500 dark:text-gray-400">{label}</p><span className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300">{icon}</span></div><h2 className="mt-3 text-2xl font-bold text-gray-950 dark:text-white">{value}</h2></div>;
}

function ErrorBox({ message }) {
  return <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 print:hidden"><AlertCircle size={18} className="mt-0.5" /><div><p className="font-semibold">Could not load data</p><p className="text-sm">{message}</p></div></div>;
}
