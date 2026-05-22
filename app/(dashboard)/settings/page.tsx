"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Settings, Building2, Save } from "lucide-react";

export default function SettingsPage() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-white md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Settings className="h-6 w-6 text-blue-600" />
            Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage system appearance and finance preferences.
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            {theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
            Appearance
          </h2>

          <button
            onClick={toggleTheme}
            className="rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Switch to {theme === "dark" ? "Light" : "Dark"} Mode
          </button>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <Building2 size={20} />
            Company Settings
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Company Name" defaultValue="Great Pearl Coffee" />
            <Input label="Currency" defaultValue="UGX" />
            <Input label="Contact Phone" defaultValue="" />
            <Input label="Company Email" defaultValue="" />
          </div>

          <button className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
            <Save size={18} />
            Save Settings
          </button>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-semibold">Finance Preferences</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Default Payment Method" defaultValue="Cash" />
            <Input label="Advance Recovery Mode" defaultValue="Auto Recover" />
            <Input label="Daily Closing Time" defaultValue="17:30" />
            <Input label="Default Report Period" defaultValue="Daily" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Input({ label, defaultValue }) {
  return (
    <label className="space-y-1">
      <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
        {label}
      </span>
      <input
        defaultValue={defaultValue}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
      />
    </label>
  );
}