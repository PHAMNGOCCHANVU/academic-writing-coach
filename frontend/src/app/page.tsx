'use client';
import Link from 'next/link';
import StepperBar from '@/components/StepperBar';
import { TiptapEditor } from '@/components/editor/TiptapEditor';
import { Toaster } from 'react-hot-toast';

export default function LandingPage() {
  return (
    <div className="bg-white text-slate-900 antialiased overflow-x-hidden min-h-screen flex flex-col">
      <Toaster position="bottom-right" reverseOrder={false} />

      {/* Navbar */}
      <nav className="fixed w-full z-50 top-0 bg-white/90 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center h-16">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 bg-slate-900 rounded-md flex items-center justify-center text-white">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
              </svg>
            </div>
            <span className="font-semibold text-lg text-slate-900 tracking-tight">Agentic Writer</span>
          </div>
          <div className="hidden md:flex space-x-8 text-sm font-medium text-slate-600">
            <Link href="#" className="hover:text-slate-900 transition-colors">Tính năng</Link>
            <Link href="/pricing" className="hover:text-slate-900 transition-colors">Bảng giá</Link>
            <Link href="#" className="hover:text-slate-900 transition-colors">Tài liệu hướng dẫn</Link>
          </div>

          <div className="flex items-center space-x-3">
            <Link href="/auth/signin" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors px-3 py-1.5">
              Đăng nhập
            </Link>
            <Link href="/auth/signup" className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-800 transition-colors">
              Bắt đầu miễn phí
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col items-center text-center flex-grow">
        <div className="inline-flex items-center bg-slate-100 text-slate-700 px-3 py-1 rounded-md text-xs font-medium mb-6 border border-slate-200">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-500 mr-2" />
          Hệ thống Đa tác nhân AI hỗ trợ nghiên cứu & luận văn khoa học
        </div>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-900 tracking-tight leading-tight mb-6 max-w-4xl">
          Nghiên cứu khoa học chuẩn mực với <span className="text-slate-900 underline decoration-slate-300 decoration-2 underline-offset-8">AI Academic Coach</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 mb-8 max-w-2xl leading-relaxed">
          Đồng hành và hướng dẫn bạn trong từng giai đoạn: Lập dàn ý chuẩn mực, tra cứu tài liệu học thuật thực chứng và chuẩn hóa trích dẫn theo thể thức quốc tế.
        </p>

        {/* Nút Kêu Gọi Hành Động */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/dashboard"
            className="bg-slate-900 text-white px-6 py-3 rounded-md text-sm font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
          >
            <span>Bắt đầu nghiên cứu ngay</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
          <Link
            href="/pricing"
            className="border border-slate-200 text-slate-700 px-5 py-3 rounded-md text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            Xem bảng giá & Credits
          </Link>
        </div>
      </section>

      {/* KHU VỰC DEMO GIAO DIỆN */}
      <section className="py-12 bg-slate-50/50 border-y border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6 p-6 sm:p-8 border border-slate-200 rounded-xl bg-white">
          <div className="text-center mb-2">
            <h2 className="text-xl font-bold text-slate-900">Không Gian Soạn Thảo Tiêu Chuẩn</h2>
            <p className="text-slate-500 text-xs mt-1">Mô phỏng khổ A4, quy trình phân bước học thuật và hỗ trợ trích dẫn thời gian thực</p>
          </div>

          <div className="tour-step-1">
            <StepperBar />
          </div>

          <div className="tour-step-2 bg-white rounded-lg border border-slate-200 overflow-hidden my-2 min-h-[300px]">
            <TiptapEditor />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">Quy trình 3 bước với hệ thống Đa tác nhân</h2>
            <p className="text-slate-500 text-sm max-w-2xl mx-auto">Mỗi tác nhân đảm nhiệm một vai trò chuyên biệt, phối hợp nhịp nhàng dưới sự kiểm soát của bạn.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
              <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700 text-xs font-bold mb-4">01</div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Outline Agent</h3>
              <p className="text-slate-600 text-xs leading-relaxed">Tự động sinh dàn ý chuẩn hóa theo thể thức và yêu cầu của từng cơ sở đào tạo đại học.</p>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
              <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700 text-xs font-bold mb-4">02</div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Literature Agent</h3>
              <p className="text-slate-600 text-xs leading-relaxed">Tra cứu và lập danh mục bài báo khoa học từ các cơ sở dữ liệu học thuật quốc tế (Semantic Scholar, arXiv, OpenAlex).</p>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
              <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700 text-xs font-bold mb-4">03</div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Citation Agent</h3>
              <p className="text-slate-600 text-xs leading-relaxed">Định dạng trích dẫn trong bài và danh mục tài liệu tham khảo theo đúng chuẩn APA 7 hoặc IEEE.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8 px-4 text-center text-xs text-slate-500">
        <p>© 2026 AI Academic Writing Coach. Phát triển theo triết lý Tối giản & Tập trung Học thuật.</p>
      </footer>
    </div>
  );
}
