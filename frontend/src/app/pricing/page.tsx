'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, UserProfile } from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';

interface Plan {
  id: string;
  name: string;
  price: string;
  credits: number;
  description: string;
  features: string[];
  isPopular?: boolean;
}

const PLANS: Plan[] = [
  {
    id: 'tieu_luan',
    name: 'Gói Tiểu Luận',
    price: '39.000đ',
    credits: 150,
    description: 'Phù hợp môn học & bài tập lớn',
    features: [
      '150 Credits cộng ngay',
      'Khoảng 75+ lần gọi AI',
      'Tự động mở rộng từ khóa quốc tế',
    ],
  },
  {
    id: 'khoa_luan',
    name: 'Gói Khóa Luận',
    price: '79.000đ',
    credits: 350,
    description: 'Tốt nhất cho đồ án & khóa luận tốt nghiệp',
    features: [
      '350 Credits cộng ngay',
      'Khoảng 200+ lần gọi AI',
      'Đầy đủ 3 nguồn arXiv, Scholar, OpenAlex',
      'Báo cáo minh bạch AI Use Log',
    ],
    isPopular: true,
  },
  {
    id: 'luan_van',
    name: 'Gói Luận Văn',
    price: '149.000đ',
    credits: 800,
    description: 'Dành cho học viên cao học & nghiên cứu sinh',
    features: [
      '800 Credits cộng ngay',
      'Không giới hạn số lượng dự án',
      'Ưu tiên hàng chờ xử lý Agent',
    ],
  },
];

export default function PricingPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  useEffect(() => {
    async function checkAuth() {
      try {
        const me = await authApi.getMe();
        setUser(me);
      } catch {
        setUser(null);
      } finally {
        setLoadingUser(false);
      }
    }
    checkAuth();
  }, []);

  const handleCloseToHome = () => {
    router.push('/');
  };

  const handleSelectPlan = (plan: Plan) => {
    if (!user) {
      toast('Vui lòng đăng nhập để tiếp tục chọn gói cước', { icon: '🔐' });
      router.push(`/auth/signin?callbackUrl=/pricing`);
      return;
    }

    setSelectedPlan(plan);
  };

  return (
    <div className="bg-slate-900/40 min-h-screen flex items-center justify-center p-4 backdrop-blur-xs">
      <Toaster position="top-center" />

      {/* Pricing Modal Box */}
      <div className="bg-white w-full max-w-4xl rounded-xl border border-slate-200 overflow-hidden relative shadow-none">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleCloseToHome}
              className="p-1.5 rounded-md hover:bg-slate-200 text-slate-500 transition mr-1"
              title="Trở về trang chủ"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>Bảng Giá & Định Mức Credit</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseToHome}
            className="text-slate-400 hover:text-slate-600 transition p-1.5 rounded-md hover:bg-slate-100"
            title="Đóng và trở về trang chủ"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 md:p-8">
          {/* User Status Banner */}
          {user ? (
            <div className="mb-6 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-800">
              <div className="flex items-center gap-2">
                <span>Tài khoản: <strong>{user.full_name || user.email}</strong></span>
              </div>
              <div className="font-semibold bg-white border border-slate-200 px-2.5 py-1 rounded-md text-slate-900">
                Số dư hiện tại: {user.credits ?? 0} Credits
              </div>
            </div>
          ) : !loadingUser && (
            <div className="mb-6 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-800">
              <div className="flex items-center gap-2">
                <span>Bạn chưa đăng nhập. Nhấn chọn gói để tiếp tục đăng nhập.</span>
              </div>
              <button
                onClick={() => router.push('/auth/signin?callbackUrl=/pricing')}
                className="font-medium bg-slate-900 hover:bg-slate-800 text-white px-3 py-1 rounded-md transition text-xs"
              >
                Đăng nhập ngay
              </button>
            </div>
          )}

          {/* Action-based pricing transparency banner */}
          <div className="mb-6 rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700">
            <div className="font-semibold text-xs mb-2 text-slate-900 flex items-center gap-1.5">
              <span>Định mức tiêu hao theo từng tác vụ AI:</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 font-medium">
              <div className="bg-white rounded-md p-2 border border-slate-200">
                Sinh dàn ý: <span className="font-bold text-slate-900">2 Credits</span>
              </div>
              <div className="bg-white rounded-md p-2 border border-slate-200">
                Tìm tài liệu: <span className="font-bold text-slate-900">1 Credit</span>
              </div>
              <div className="bg-white rounded-md p-2 border border-slate-200">
                Cache 48h: <span className="font-bold text-emerald-600">0 Credit</span>
              </div>
              <div className="bg-white rounded-md p-2 border border-slate-200">
                Hỏi AI / Viết lại: <span className="font-bold text-slate-900">1 Credit</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-lg p-5 transition flex flex-col justify-between relative ${
                  plan.isPopular
                    ? 'border-2 border-slate-900 bg-white'
                    : 'border border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3 right-4 bg-slate-900 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                    Đề Xuất
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-slate-900 text-sm mb-1">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mb-3">{plan.description}</p>
                  <div className="text-slate-900 font-bold text-2xl mb-4">{plan.price}</div>
                  <ul className="text-xs text-slate-600 space-y-2 mb-6">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center">
                        <span className="text-slate-900 font-bold mr-2 text-xs">✓</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full py-2 rounded-md text-xs font-medium transition ${
                    plan.isPopular
                      ? 'bg-slate-900 text-white hover:bg-slate-800'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {user ? `Chọn Gói (${plan.price})` : 'Đăng nhập & Chọn Gói'}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-center items-center space-x-3 text-xs text-slate-400">
            <span>Phương thức thanh toán:</span>
            <span className="font-medium text-slate-700 border border-slate-200 px-2 py-0.5 rounded bg-slate-50">MoMo</span>
            <span className="font-medium text-slate-700 border border-slate-200 px-2 py-0.5 rounded bg-slate-50">VNPay</span>
            <span className="font-medium text-slate-700 border border-slate-200 px-2 py-0.5 rounded bg-slate-50">Chuyển khoản 24/7</span>
          </div>
        </div>
      </div>

      {/* Modal Xử Lý Thanh Toán (Sandbox Mockup) */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-slate-200 space-y-4 shadow-none">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                Xác Nhận Nạp Credit
              </h3>
              <button
                onClick={() => setSelectedPlan(null)}
                className="text-slate-400 hover:text-slate-600 text-base"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg space-y-2 text-xs text-slate-700 border border-slate-200">
              <div className="flex justify-between">
                <span>Gói cước đã chọn:</span>
                <strong className="font-bold text-slate-900">{selectedPlan.name}</strong>
              </div>
              <div className="flex justify-between">
                <span>Số Credit nhận được:</span>
                <strong className="text-slate-900 font-bold">+{selectedPlan.credits} Credits</strong>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-slate-200 text-slate-900">
                <span className="font-medium">Tổng thanh toán:</span>
                <span className="font-bold text-sm text-slate-900">{selectedPlan.price}</span>
              </div>
            </div>

            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-3">
              Cổng thanh toán MoMo / VNPay đang được cấu hình Sandbox. Khi hoàn tất, hệ thống sẽ tự động cập nhật số dư cho tài khoản <strong>{user?.email}</strong>.
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="flex-1 py-2 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  toast.success(`Đã ghi nhận yêu cầu nạp ${selectedPlan.name}!`);
                  setSelectedPlan(null);
                }}
                className="flex-1 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-xs font-medium text-white transition"
              >
                Tiến Hành Thanh Toán
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
