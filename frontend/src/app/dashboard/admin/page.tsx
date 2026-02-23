// "use client";

// import {
//   LineChart,
//   Line,
//   BarChart,
//   Bar,
//   XAxis,
//   YAxis,
//   Tooltip,
//   CartesianGrid,
//   ResponsiveContainer,
// } from "recharts";

// export default function Page() {
//   const revenue = [
//     { m: "Jan", v: 4000 },
//     { m: "Feb", v: 6200 },
//     { m: "Mar", v: 5100 },
//     { m: "Apr", v: 8000 },
//     { m: "May", v: 7200 },
//   ];

//   const enrollment = [
//     { name: "Metric", students: 320 },
//     { name: "Inter", students: 210 },
//     { name: "BS", students: 450 },
//     { name: "Short", students: 150 },
//   ];

//   return (
//     <div className="min-h-screen bg-gray-50 p-4 sm:p-6 space-y-6">
//       {/* 🔷 HEADER */}
//       <div className="flex flex-col md:flex-row md:items-center md:justify-between">
//         <div>
//           <h1 className="text-3xl font-bold text-[#282460]">
//             Next Planners Admin
//           </h1>
//           <p className="text-gray-500 text-sm mt-1">
//             Central control for academics, finance, exams, and operations.
//           </p>
//         </div>

//         <button className="mt-4 md:mt-0 bg-[#F69322] text-white px-6 py-2 rounded-lg shadow hover:opacity-90">
//           + New Announcement
//         </button>
//       </div>

//       {/* 🔷 KPI CARDS */}
//       <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
//         {[
//           ["Total Students", "1,240"],
//           ["Active Courses", "86"],
//           ["Departments", "12"],
//           ["Monthly Revenue", "$72,000"],
//         ].map(([title, value], i) => (
//           <div
//             key={i}
//             className="bg-white rounded-xl p-5 shadow-md border-l-4 border-[#F69322]"
//           >
//             <p className="text-gray-500 text-sm">{title}</p>
//             <h2 className="text-2xl font-bold text-[#282460] mt-2">{value}</h2>
//           </div>
//         ))}
//       </div>

//       {/* 🔷 ANALYTICS */}
//       <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
//         <div className="bg-white p-6 rounded-xl shadow-md">
//           <h2 className="font-semibold text-[#282460] mb-4">
//             Fee Collection Trend
//           </h2>

//           <ResponsiveContainer width="100%" height={280}>
//             <LineChart data={revenue}>
//               <CartesianGrid strokeDasharray="3 3" />
//               <XAxis dataKey="m" />
//               <YAxis />
//               <Tooltip />
//               <Line
//                 dataKey="v"
//                 stroke="#F69322"
//                 strokeWidth={3}
//                 dot={{ r: 4 }}
//               />
//             </LineChart>
//           </ResponsiveContainer>
//         </div>

//         <div className="bg-white p-6 rounded-xl shadow-md">
//           <h2 className="font-semibold text-[#282460] mb-4">
//             Enrollment Distribution
//           </h2>

//           <ResponsiveContainer width="100%" height={280}>
//             <BarChart data={enrollment}>
//               <CartesianGrid strokeDasharray="3 3" />
//               <XAxis dataKey="name" />
//               <YAxis />
//               <Tooltip />
//               <Bar dataKey="students" fill="#282460" radius={[6, 6, 0, 0]} />
//             </BarChart>
//           </ResponsiveContainer>
//         </div>
//       </div>

//       {/* 🔷 OPERATIONS SECTION */}
//       <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
//         {/* Recent Activity */}
//         <div className="xl:col-span-2 bg-white p-6 rounded-xl shadow-md">
//           <h2 className="font-semibold text-[#282460] mb-4">
//             Recent System Activity
//           </h2>

//           <div className="space-y-4">
//             {[
//               "BS Software Engineering course updated",
//               "Exam schedule published for Inter Tech",
//               "New teacher assigned to Metric Section B",
//               "Finance officer approved 120 payments",
//             ].map((item, i) => (
//               <div key={i} className="border-b pb-3 flex justify-between">
//                 <p className="text-gray-600 text-sm">{item}</p>
//                 <span className="text-xs text-gray-400">Today</span>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* Quick Actions */}
//         <div className="bg-white p-6 rounded-xl shadow-md">
//           <h2 className="font-semibold text-[#282460] mb-4">
//             Administrative Actions
//           </h2>

//           <div className="space-y-3">
//             <button className="w-full bg-[#282460] text-white py-2 rounded-lg">
//               Manage Users
//             </button>

//             <button className="w-full bg-[#F69322] text-white py-2 rounded-lg">
//               Create Course
//             </button>

//             <button className="w-full border border-[#282460] text-[#282460] py-2 rounded-lg">
//               Academic Structure
//             </button>

//             <button className="w-full border border-gray-300 py-2 rounded-lg text-gray-600">
//               Generate Reports
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

"use client";

import { useState } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

export default function Page() {
  const [activeModule, setActiveModule] = useState("dashboard");

  // Sample Chart Data
  const revenue = [
    { m: "Jan", v: 4000 },
    { m: "Feb", v: 6200 },
    { m: "Mar", v: 5100 },
    { m: "Apr", v: 8000 },
    { m: "May", v: 7200 },
  ];

  const enrollment = [
    { name: "Metric", students: 320 },
    { name: "Inter", students: 210 },
    { name: "BS", students: 450 },
    { name: "Short", students: 150 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#282460]">
            Next Planners Admin
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Central control for academics, finance, exams, and operations.
          </p>
        </div>

        <button className="mt-4 md:mt-0 bg-[#F69322] text-white px-6 py-2 rounded-lg shadow hover:opacity-90">
          + New Announcement
        </button>
      </div>

      {/* Module Tabs */}
      <div className="flex gap-3 mb-6 flex-wrap">
        {["dashboard", "teachers", "departments", "courses"].map((mod) => (
          <button
            key={mod}
            onClick={() => setActiveModule(mod)}
            className={`px-4 py-2 rounded-lg capitalize ${
              activeModule === mod
                ? "bg-[#282460] text-white"
                : "bg-white text-gray-600 border"
            }`}
          >
            {mod.replace("-", " ")}
          </button>
        ))}
      </div>

      {/* Module Content */}
      {activeModule === "dashboard" && (
        <>
          {/* KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {[
              ["Total Students", "1,240"],
              ["Active Courses", "86"],
              ["Departments", "12"],
              ["Monthly Revenue", "$72,000"],
            ].map(([title, value], i) => (
              <div
                key={i}
                className="bg-white rounded-xl p-5 shadow-md border-l-4 border-[#F69322]"
              >
                <p className="text-gray-500 text-sm">{title}</p>
                <h2 className="text-2xl font-bold text-[#282460] mt-2">{value}</h2>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-md">
              <h2 className="font-semibold text-[#282460] mb-4">
                Fee Collection Trend
              </h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={revenue}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="m" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    dataKey="v"
                    stroke="#F69322"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md">
              <h2 className="font-semibold text-[#282460] mb-4">
                Enrollment Distribution
              </h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={enrollment}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="students" fill="#282460" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activity & Quick Actions */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mt-6">
            {/* Recent Activity */}
            <div className="xl:col-span-2 bg-white p-6 rounded-xl shadow-md">
              <h2 className="font-semibold text-[#282460] mb-4">
                Recent System Activity
              </h2>

              <div className="space-y-4">
                {[
                  "BS Software Engineering course updated",
                  "Exam schedule published for Inter Tech",
                  "New teacher assigned to Metric Section B",
                  "Finance officer approved 120 payments",
                ].map((item, i) => (
                  <div key={i} className="border-b pb-3 flex justify-between">
                    <p className="text-gray-600 text-sm">{item}</p>
                    <span className="text-xs text-gray-400">Today</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white p-6 rounded-xl shadow-md">
              <h2 className="font-semibold text-[#282460] mb-4">
                Administrative Actions
              </h2>

              <div className="space-y-3">
                <button className="w-full bg-[#282460] text-white py-2 rounded-lg">
                  Manage Users
                </button>

                <button className="w-full bg-[#F69322] text-white py-2 rounded-lg">
                  Create Course
                </button>

                <button className="w-full border border-[#282460] text-[#282460] py-2 rounded-lg">
                  Academic Structure
                </button>

                <button className="w-full border border-gray-300 py-2 rounded-lg text-gray-600">
                  Generate Reports
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Teachers Module */}
      {activeModule === "teachers" && <TeachersTable />}
      {/* Departments Module */}
      {activeModule === "departments" && <DepartmentsTable />}
      {/* Courses Module */}
      {activeModule === "courses" && <CoursesTable />}
    </div>
  );
}

// ----- TEACHERS MODULE -----
function TeachersTable() {
  const teachers = [
    { name: "Dr. Ahmed Ali", dept: "Computer Science", courses: "Web Dev, DBMS", status: "Active" },
    { name: "Ms. Sara Khan", dept: "Business Studies", courses: "Marketing", status: "Active" },
  ];

  return (
    <>
      <h2 className="text-xl font-semibold text-[#282460] mb-4">Teachers</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead>
            <tr className="border-b text-gray-600 text-sm">
              <th className="py-3 text-left">Name</th>
              <th>Department</th>
              <th>Courses</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teachers.map((t, i) => (
              <tr key={i} className="border-b hover:bg-gray-50 text-sm">
                <td className="py-3">{t.name}</td>
                <td>{t.dept}</td>
                <td>{t.courses}</td>
                <td className="text-green-600">{t.status}</td>
                <td className="space-x-2">
                  <button className="text-[#282460]">Edit</button>
                  <button className="text-red-500">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ----- DEPARTMENTS MODULE -----
function DepartmentsTable() {
  const departments = [
    { name: "Computer Science", hod: "Dr. Ahmed Ali", programs: "BSCS" },
    { name: "Commerce", hod: "Mr. Tariq", programs: "Inter Tech" },
  ];

  return (
    <>
      <h2 className="text-xl font-semibold text-[#282460] mb-4">Departments</h2>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {departments.map((d, i) => (
          <div key={i} className="border rounded-lg p-4 bg-gray-50 hover:shadow">
            <h3 className="font-bold text-[#282460]">{d.name}</h3>
            <p className="text-sm text-gray-500 mt-1">HOD: {d.hod}</p>
            <p className="text-sm text-gray-500">Programs: {d.programs}</p>
            <div className="mt-3 flex gap-3">
              <button className="text-[#F69322] text-sm">Edit</button>
              <button className="text-red-500 text-sm">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ----- COURSES MODULE -----
function CoursesTable() {
  const courses = [
    { code: "CS101", name: "Programming Fundamentals", dept: "CS", credit: 3 },
    { code: "CS305", name: "Web Development", dept: "CS", credit: 4 },
  ];

  return (
    <>
      <h2 className="text-xl font-semibold text-[#282460] mb-4">Courses</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b text-gray-600 text-sm">
              <th className="py-3 text-left">Code</th>
              <th>Name</th>
              <th>Department</th>
              <th>Credit Hours</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c, i) => (
              <tr key={i} className="border-b hover:bg-gray-50 text-sm">
                <td className="py-3">{c.code}</td>
                <td>{c.name}</td>
                <td>{c.dept}</td>
                <td>{c.credit}</td>
                <td className="space-x-2">
                  <button className="text-[#282460]">Edit</button>
                  <button className="text-red-500">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}