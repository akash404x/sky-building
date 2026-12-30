"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface MonthlyTrendPoint {
  period: string;
  billed: number;
  collected: number;
}

interface CategoryPoint {
  name: string;
  value: number;
}

const COLORS = ["#00BFFF", "#22C55E", "#F59E0B", "#0EA5E9", "#EF4444", "#8B5CF6"];

export function DashboardCharts({
  monthlyTrend,
  expenseCategories,
}: {
  monthlyTrend: MonthlyTrendPoint[];
  expenseCategories: CategoryPoint[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Monthly Billed vs Collected (₹)
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrend}>
              <XAxis dataKey="period" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#06122D",
                  borderColor: "#1E3355",
                  borderRadius: "8px",
                  color: "#F8FAFC",
                }}
              />
              <Bar dataKey="billed" name="Billed (₹)" fill="#00BFFF" radius={[4, 4, 0, 0]} />
              <Bar dataKey="collected" name="Collected (₹)" fill="#22C55E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Expenses by Category (₹)
        </h3>
        <div className="mt-4 h-64 w-full">
          {expenseCategories.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No expenses recorded yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseCategories}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {expenseCategories.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#06122D",
                    borderColor: "#1E3355",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
