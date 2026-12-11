import type { Metadata } from "next";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Harbor Console · 轻量级部署管理平台",
  description:
    "面向中小团队的服务器与应用部署控制台：服务器信息、Docker 容器、应用发布、监控指标、日志与回滚。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="font-sans antialiased">
        <ToastProvider>
          <div className="min-h-screen">
            <Sidebar />
            <div className="md:pl-[236px]">
              <Topbar />
              <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-7 md:py-7">
                {children}
              </main>
            </div>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
