
"use client";

import { useState } from "react";
import { XMarkIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import {
  adminMenu,
  financeMenu,
  teacherMenu,
  studentMenu,
  courseCoordinatorMenu,
  examsCoordinatorMenu,
  MenuGroup,
} from "./menu";

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  userRole: string;
}

export default function Sidebar({ mobileOpen, setMobileOpen, userRole }: SidebarProps) {
  const [openSections, setOpenSections] = useState<string[]>([]);

  const toggleSection = (title: string) => {
    setOpenSections((prev) =>
      prev.includes(title) ? prev.filter((s) => s !== title) : [...prev, title]
    );
  };

  const roleMenus: Record<string, MenuGroup[]> = {
    Admin: adminMenu,
    "Finance Officer": financeMenu,
    Teacher: teacherMenu,
    Student: studentMenu,
    "Course Coordinator": courseCoordinatorMenu,
    "Exams Coordinator": examsCoordinatorMenu,
  };

  const menusToRender =
    userRole === "Admin"
      ? Object.values(roleMenus).flatMap((menu) => menu)
      : roleMenus[userRole] || [];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-80 sm:w-72  overflow-y-auto transition-transform md:translate-x-0 shadow-lg rounded-r-xl ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ backgroundColor: "#282460" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#3b2c7a]">
<h1 className="text-3xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#F69322] via-[#FFB84D] to-[#F69322] tracking-wide drop-shadow-md animate-pulse">
 NPIT Vision
</h1>


          <button className="md:hidden p-2 rounded-md hover:bg-[#F69322] transition">
            <XMarkIcon
              className="h-6 w-6 text-white"
              onClick={() => setMobileOpen(false)}
            />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-3">
          {menusToRender.map((menu) => (
            <div key={menu.title} className="group">
              {/* Section Header */}
              <button
                className="flex items-center justify-between w-full px-3 py-2 font-semibold text-white rounded-lg hover:text-[#282460] hover:bg-[#F69322] transition-all duration-300"
                onClick={() => toggleSection(menu.title)}
              >
                <span>{menu.title}</span>
                <ChevronDownIcon
                  className={`h-5 w-5 text-white transition-transform duration-300 ${
                    openSections.includes(menu.title) ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Dropdown Items */}
              <ul
                className={`mt-2 ml-3 space-y-1 overflow-hidden transition-all duration-300 ${
                  openSections.includes(menu.title) ? "max-h-96" : "max-h-0"
                }`}
              >
                {menu.children.map((child) => (
                  <li key={child.href}>
                    <Link
                      href={child.href}
                      className="flex items-center gap-2 px-3 py-2 text-white hover:bg-[#F69322] hover:text-[#282460] rounded-lg transition-colors"
                    >
                      <child.icon className="h-4 w-4" />
                      {child.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
// 