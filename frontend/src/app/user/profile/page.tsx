"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { userApi, UserProfileFull } from "@/lib/api";
import { UserSidebar, UserTabType } from "@/components/user/UserSidebar";
import { ProfileTab } from "@/components/user/ProfileTab";
import { AIUseLogTab } from "@/components/user/AIUseLogTab";
import { CreditsTab } from "@/components/user/CreditsTab";
import { SettingsTab } from "@/components/user/SettingsTab";
import {
  ArrowLeft,
  GraduationCap,
  Sparkles,
  LayoutDashboard,
  Coins,
} from "lucide-react";
import { Toaster } from "react-hot-toast";

function UserProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as UserTabType) || "profile";

  const [activeTab, setActiveTab] = useState<UserTabType>(initialTab);
  const [user, setUser] = useState<UserProfileFull | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        const data = await userApi.getProfile();
        setUser(data);
      } catch {
        // If not authenticated or error, redirect to signin
        router.push("/auth/signin");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [router]);

  const handleTabChange = (tab: UserTabType) => {
    setActiveTab(tab);
    // Update URL query param without full page reload
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-gray-800 flex flex-col antialiased">
      <Toaster position="bottom-right" reverseOrder={false} />

      {/* Top Header Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition shadow-2xs"
              title="Quay lại Bảng điều khiển"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-gray-900 text-sm sm:text-base leading-tight block">
                  Agentic Writer
                </span>
                <span className="text-[10px] text-purple-700 font-semibold uppercase tracking-wider block">
                  Cài đặt tài khoản
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-50 border border-purple-200/80 text-xs font-semibold text-purple-800 shadow-2xs">
                <Coins className="w-3.5 h-3.5 text-purple-600" />
                <span>{user.credit_balance || user.credits || 0} Credits</span>
              </div>
            )}

            <Link
              href="/dashboard"
              className="px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition flex items-center gap-1.5 shadow-2xs"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-gray-500" />
              <span className="hidden sm:inline">Bảng điều khiển</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {/* Banner Title */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Quản Lý Tài Khoản & Trung Tâm AI
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Theo dõi minh bạch nhật ký sử dụng AI, số dư Credits, thông tin học thuật và tùy chọn hệ thống.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center">
            <div className="w-10 h-10 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm font-medium text-gray-500">Đang tải thông tin tài khoản...</p>
          </div>
        ) : !user ? (
          <div className="py-24 text-center">
            <p className="text-sm text-gray-500">Không tìm thấy thông tin tài khoản.</p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row items-start gap-6">
            {/* Left Column: Sidebar */}
            <UserSidebar
              activeTab={activeTab}
              onTabChange={handleTabChange}
              userCredits={user.credit_balance || user.credits || 0}
            />

            {/* Right Column: Tab Content */}
            <div className="flex-1 w-full min-w-0">
              {activeTab === "profile" && (
                <ProfileTab
                  user={user}
                  onUserUpdated={(updated) => setUser(updated)}
                />
              )}

              {activeTab === "ai-log" && <AIUseLogTab />}

              {activeTab === "credits" && (
                <CreditsTab
                  creditBalance={user.credit_balance || user.credits || 0}
                />
              )}

              {activeTab === "settings" && (
                <SettingsTab userEmail={user.email} />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <UserProfileContent />
    </Suspense>
  );
}
