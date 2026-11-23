"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { creditApi, CreditTransactionItem } from "@/lib/api";
import {
  CreditCard,
  PlusCircle,
  TrendingDown,
  TrendingUp,
  Clock,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CreditsTabProps {
  creditBalance: number;
}

export function CreditsTab({ creditBalance }: CreditsTabProps) {
  const [transactions, setTransactions] = useState<CreditTransactionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      setLoading(true);
      try {
        const data = await creditApi.getTransactions(25);
        setTransactions(data || []);
      } catch {
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  return (
    <div className="space-y-6">
      {/* Balance & Recharge Card */}
      <div className="bg-slate-900 rounded-md p-6 sm:p-8 text-white border border-slate-800 relative">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>Số dư khả dụng</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-black tracking-tight text-white font-mono">
                {creditBalance.toLocaleString()}
              </span>
              <span className="text-lg font-semibold text-slate-300 uppercase tracking-wide">
                Credits
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              1 Credit ≈ 1 yêu cầu phân tích học thuật ngắn. Credits không có thời hạn hết hạn.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <Link
              href="/pricing"
              className="bg-white text-slate-900 hover:bg-slate-100 active:scale-98 font-bold px-6 py-3 rounded-md text-sm transition flex items-center justify-center gap-2"
            >
              <PlusCircle className="w-4 h-4 text-slate-900" />
              <span>Nạp thêm Credits</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Credit Usage Guide */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-2xs">
          <div className="text-xs font-bold text-gray-800 flex items-center gap-2 mb-1">
            <span className="text-base">📑</span> Sinh dàn ý chuẩn
          </div>
          <p className="text-xs text-gray-500">2 Credits / lần sinh dàn ý 5 chương chuẩn NCKH.</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-2xs">
          <div className="text-xs font-bold text-gray-800 flex items-center gap-2 mb-1">
            <span className="text-base">🔍</span> Tra cứu học thuật
          </div>
          <p className="text-xs text-gray-500">1 Credit / 5 bài báo khoa học quốc tế có DOI thực tế.</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-2xs">
          <div className="text-xs font-bold text-gray-800 flex items-center gap-2 mb-1">
            <span className="text-base">✍️</span> Kiểm định trích dẫn
          </div>
          <p className="text-xs text-gray-500">1 Credit / 1000 từ quét và định dạng APA 7 / IEEE.</p>
        </div>
      </div>

      {/* Transaction History Card */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Lịch sử giao dịch Credits</h3>
            <p className="text-xs text-gray-500">Ghi nhận minh bạch mọi biến động nạp và trừ credits.</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Xác thực hệ thống</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center">
              <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-gray-500">Đang tải lịch sử giao dịch...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <CreditCard className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="text-xs">Chưa có giao dịch credits nào được ghi nhận.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70 text-gray-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Loại giao dịch</th>
                  <th className="py-3 px-4">Nội dung</th>
                  <th className="py-3 px-4 text-right">Biến động</th>
                  <th className="py-3 px-4 text-right">Số dư sau GD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((txn) => {
                  const isPositive = txn.amount > 0;
                  const dateStr = txn.created_at
                    ? new Date(txn.created_at).toLocaleString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    : "—";

                  return (
                    <tr key={txn.id} className="hover:bg-gray-50/60 transition">
                      <td className="py-3 px-4 text-gray-500 font-mono text-[11px] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-gray-400" />
                          <span>{dateStr}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
                            isPositive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-gray-100 text-gray-700 border-gray-200"
                          )}
                        >
                          {isPositive ? (
                            <TrendingUp className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <TrendingDown className="w-3 h-3 text-gray-500" />
                          )}
                          <span>{isPositive ? "Nạp Credits" : "Sử dụng AI"}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-700 max-w-sm truncate">
                        {txn.description || "Giao dịch hệ thống"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                        <span className={isPositive ? "text-emerald-600" : "text-gray-900"}>
                          {isPositive ? `+${txn.amount}` : txn.amount} CR
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-gray-500 whitespace-nowrap">
                        {txn.balance_after !== undefined ? `${txn.balance_after} CR` : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
