

"use client";

import { useState } from "react";
import { Bars3Icon } from "@heroicons/react/24/outline";
import Image from "next/image";
import Sidebar from "./Sidebar";

interface DashboardShellProps {
  children: React.ReactNode;
}

export default function DashboardShell({ children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = {
    name: "Admin User",
    role: "Admin", // Change role: Admin, Finance Officer, Teacher, Student, Course Coordinator, Exams Coordinator
    image: "/images/avatar.png",
  };

  return (
    <div className="fixed inset-0 bg-gray-50 overflow-hidden">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} userRole={user.role} />

      <div className="md:pl-72 flex flex-col h-full min-h-0">
        {/* Header */}
        <header className="h-16 shrink-0 flex items-center justify-between gap-4 px-4 md:px-6 border-b bg-white">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden text-[#282460]"
              aria-label="Open menu"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            <h2 className="text-base md:text-lg font-semibold text-[#282460]">Dashboard</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col leading-tight text-right">
              <span className="text-sm font-semibold text-[#282460]">{user.name}</span>
              <span className="text-xs text-gray-500">{user.role}</span>
            </div>
            <div className="relative h-9 w-9 rounded-full overflow-hidden ring-2 ring-[#F69322]">
              <Image src={user.image} alt="User" fill className="object-cover" />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
