

import Link from "next/link";

const Section = ({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
    <h2 className="mb-4 text-lg font-semibold text-gray-900">{title}</h2>
    <ul className="space-y-2">
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            className="text-gray-600 hover:text-blue-600 hover:underline transition"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900">
            Next Planners Academy
          </h1>
          <p className="mt-2 text-gray-600">
            Academic management and information portal
          </p>
        </header>

        {/* Sections */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Section
            title="Website"
            links={[
              { href: "/courses", label: "Courses" },
              { href: "/apply", label: "Apply" },
              { href: "/alumni", label: "Alumni" },
              { href: "/life-at-npa", label: "Life at NPA" },
              { href: "/resources", label: "Resources" },
              { href: "/faculty-staff", label: "Faculty & Staff" },
              { href: "/contact", label: "Contact" },
            ]}
          />

          <Section
            title="Authentication"
            links={[
              { href: "/auth/login", label: "Login" },
              { href: "/auth/register", label: "Register" },
            ]}
          />

          <Section
            title="Dashboards"
            links={[
              { href: "/dashboard/admin", label: "Admin" },
              {
                href: "/dashboard/finance-officer",
                label: "Finance Officer",
              },
              { href: "/dashboard/hod", label: "Head of Department" },
              { href: "/dashboard/teacher", label: "Teacher" },
              { href: "/dashboard/student", label: "Student" },
              {
                href: "/dashboard/course-coordinator",
                label: "Course Coordinator",
              },
              {
                href: "/dashboard/exams-coordinator",
                label: "Exams Coordinator",
              },
            ]}
          />
        </div>

        {/* Footer */}
        <footer className="mt-14 text-center text-sm text-gray-500">
          © {new Date().getFullYear()} Next Planners Academy. All rights
          reserved.
        </footer>
      </div>
    </main>
  );
}
