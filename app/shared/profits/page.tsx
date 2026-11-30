"use client";

import { useEffect, useState } from "react";

export default function SharedProfitsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper for 2 decimal formatting
  const fmt2 = (n: number) =>
    (n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  useEffect(() => {
    fetch("/api/shared/data")
      .then((res) => res.json())
      .then((resData) => {
        if (resData.profits) setData(resData.profits);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center mt-20 text-gray-500">Loading data...</div>;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6">Profit Distribution History</h1>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[850px]">
            <thead className="bg-gray-50 text-gray-600 text-sm border-b">
              <tr>
                <th className="px-4 md:px-6 py-3 md:py-4">Cycle Month</th>
                <th className="px-4 md:px-6 py-3 md:py-4">Distributed On</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-center">Investors</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-right">Interest Collected</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-right">Total Distributed</th>
                {/* 👈 NEW COLUMN HEADER */}
                <th className="px-4 md:px-6 py-3 md:py-4 text-right bg-green-50 text-green-800">Your Profit</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {data.map((cycle) => (
                <tr key={cycle.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 md:px-6 py-3 md:py-4 font-medium text-gray-800 whitespace-nowrap">
                    {cycle.month}
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-gray-500 whitespace-nowrap">
                    {cycle.distributedAt ? new Date(cycle.distributedAt).toLocaleDateString("en-IN") : "N/A"}
                  </td>
                  {/* 👈 NEW COLUMN DATA: Number of Investors */}
                  <td className="px-4 md:px-6 py-3 md:py-4 text-center font-medium text-blue-600 whitespace-nowrap">
                    {cycle.investorCount || 0}
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-right text-gray-600 whitespace-nowrap">
                    ₹{fmt2(cycle.totalCollected)}
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-right font-bold text-gray-800 whitespace-nowrap">
                    ₹{fmt2(cycle.totalDistributed)}
                  </td>
                  {/* 👈 NEW COLUMN DATA: Individual Profit Earned */}
                  <td className="px-4 md:px-6 py-3 md:py-4 text-right font-bold text-green-600 bg-green-50 whitespace-nowrap">
                    +₹{fmt2(cycle.myProfit)}
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No profit cycles found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
