// // // import DashboardShell from "@/components/admin/DashboardShell";

// // export default function DashboardLayout({
// //   children,
// // }: {
// //   children: React.ReactNode;
// // }) {
// //   return <DashboardShell>{children}</DashboardShell>;
// // }
// import React from 'react'

// function layout() {
//   return (
//     <div>layout</div>
//   )
// }

// export default layout

// app/dashboard/layout.tsx
"use client";

import React, { useEffect, useState } from "react";
import DashboardShell from "@/components/admin/DashboardShell";
import { useRouter } from "next/navigation";

// Example: simulate getting user role from localStorage or API
function getUserRole() {
  // This could also come from your auth context or JWT
  if (typeof window !== "undefined") {
    return localStorage.getItem("role"); // e.g., 'admin', 'teacher', 'student'
  }
  return null;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userRole = getUserRole();
    if (!userRole) {
      // redirect if not logged in
      router.push("/login");
    } else if (userRole !== "admin") {
      // redirect if role is not admin
      router.push("/unauthorized"); // create this page
    } else {
      setRole(userRole);
      setLoading(false);
    }
  }, [router]);

  if (loading) return <div>Loading...</div>;

  return <DashboardShell>{children}</DashboardShell>;
}
