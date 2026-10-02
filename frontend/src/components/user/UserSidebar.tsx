"use client";

import React from "react";
import { User, Activity, CreditCard, Settings, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type UserTabType = "profile" | "ai-log" | "credits" | "settings";

interface UserSidebarProps {
  activeTab: UserTabType;
  onTabChange: (tab: UserTabType) => void;
  userCredits?: number;
}

export function UserSidebar({ activeTab, onTabChange, userCredits = 0 }: UserSidebarProps) {
  const tabs = [
    {
      id: "profile" as UserTabType,
      label: "Hồ sơ cá nhân",
      description: "Thông tin cơ bản & trường viện",
      icon: User,
    },
    {
      id: "ai-log" as UserTabType,
      label: "Nhật ký Sử dụng AI",
      description: "Minh bạch chi tiêu token & agent",
      icon: Activity,
    },
    {
      id: "credits" as UserTabType,
      label: "Quản lý Credits",
      description: "Số dư & lịch sử giao dịch",
      icon: CreditCard,
      badge: `${userCredits} CR`,
    },
    {
      id: "settings" as UserTabType,
      label: "Cài đặt tài khoản",
      description: "Tùy chọn & bảo mật",
      icon: Settings,
    },
  ];

  return (
    <aside className="w-full md:w-72 shrink-0 space-y-2">
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-3 space-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-xl text-left transition-all duration-150 group",
                isActive
                  ? "bg-purple-50 text-purple-900 font-semibold shadow-2xs border border-purple-100"
                  : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 border border-transparent"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
                    isActive
                      ? "bg-purple-600 text-white shadow-2xs"
                      : "bg-gray-100 text-gray-500 group-hover:bg-purple-100 group-hover:text-purple-600"
                  )}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight truncate flex items-center gap-2">
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-gray-400 truncate mt-0.5">
                    {tab.description}
                  </div>
                </div>
              </div>
              <ChevronRight
                className={cn(
                  "w-4 h-4 text-gray-400 transition-transform group-hover:translate-x-0.5",
                  isActive ? "text-purple-600" : "opacity-0 group-hover:opacity-100"
                )}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
