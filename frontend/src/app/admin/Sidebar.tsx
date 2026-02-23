'use client';
import Link from "next/link";
import { useState } from "react";

interface MenuItem {
  name: string;
  route?: string;
  children?: MenuItem[];
}

const menuItems: MenuItem[] = [
  {
    name: "Admin Home",
    route: "/dashboard/admin",
  },
  {
    name: "Users",
    children: [
      { name: "Manage Users", route: "/dashboard/admin/users" },
      { name: "Create User", route: "/dashboard/admin/users/create" },
      { name: "Roles", route: "/dashboard/admin/users/roles" },
      { name: "Reset Password", route: "/dashboard/admin/users/reset-password" },
    ],
  },
  {
    name: "Roles",
    route: "/dashboard/admin/roles",
  },
  {
    name: "Permissions",
    route: "/dashboard/admin/permissions",
  },
  {
    name: "Faculties",
    route: "/dashboard/admin/faculties",
  },
  {
    name: "Departments",
    route: "/dashboard/admin/departments",
  },
  {
    name: "Programs",
    route: "/dashboard/admin/programs",
  },
  {
    name: "Classes & Sections",
    route: "/dashboard/admin/classes-sections",
  },
  {
    name: "Courses",
    route: "/dashboard/admin/courses",
  },
  {
    name: "Enrollments",
    route: "/dashboard/admin/enrollments",
  },
  {
    name: "Exams",
    route: "/dashboard/admin/exams",
  },
  {
    name: "Finance",
    route: "/dashboard/admin/finance",
  },
  {
    name: "Reports",
    route: "/dashboard/admin/reports",
  },
  {
    name: "Website Content",
    route: "/dashboard/admin/website-content",
  },
  {
    name: "System Settings",
    route: "/dashboard/admin/system-settings",
  },
];

export default function Sidebar() {
  const [expanded, setExpanded] = useState<{ [key: string]: boolean }>({});

  const toggleExpand = (name: string) => {
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <aside className="w-64 bg-gray-800 text-white min-h-screen flex flex-col">
      <div className="p-4 text-xl font-bold border-b border-gray-700">Admin Dashboard</div>
      <nav className="flex-1 overflow-y-auto">
        <ul className="p-2">
          {menuItems.map((item) => (
            <li key={item.name} className="mb-1">
              {item.children ? (
                <>
                  <button
                    onClick={() => toggleExpand(item.name)}
                    className="w-full flex justify-between items-center px-4 py-2 rounded hover:bg-gray-700 focus:outline-none"
                  >
                    <span>{item.name}</span>
                    <span>{expanded[item.name] ? "-" : "+"}</span>
                  </button>
                  {expanded[item.name] && (
                    <ul className="ml-4 mt-1 space-y-1">
                      {item.children.map((child) => (
                        <li key={child.name}>
                          <Link
                            href={child.route!}
                            className="block px-4 py-1 rounded hover:bg-gray-600"
                          >
                            {child.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <Link
                  href={item.route!}
                  className="block px-4 py-2 rounded hover:bg-gray-700"
                >
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
