import {
  UsersIcon,
  ShieldCheckIcon,
  KeyIcon,
  BuildingOffice2Icon,
  AcademicCapIcon,
  Squares2X2Icon,
  BookOpenIcon,
  ClipboardDocumentCheckIcon,
  BanknotesIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  ClipboardIcon,
  PresentationChartBarIcon,
  BellAlertIcon,
} from "@heroicons/react/24/outline";

export interface MenuItem {
  name: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

export interface MenuGroup {
  title: string;
  children: MenuItem[];
}

// ==================== Admin ====================
export const adminMenu: MenuGroup[] = [
  {
    title: "User & Account Management",
    children: [
      { name: "Create/Edit/Delete Users", href: "/admin/users", icon: UsersIcon },
      { name: "Register Users", href: "/admin/register", icon: UsersIcon },
      { name: "Assign Roles", href: "/admin/assign-roles", icon: ShieldCheckIcon },
      { name: "Change Roles", href: "/admin/change-roles", icon: ShieldCheckIcon },
      { name: "Reset Passwords", href: "/admin/reset-passwords", icon: KeyIcon },
      { name: "Audit Logs & Profiles", href: "/admin/audit-logs", icon: ClipboardDocumentCheckIcon },
    ],
  },
  {
    title: "Role & Permission Management",
    children: [
      { name: "Manage Roles", href: "/admin/roles", icon: ShieldCheckIcon },
      { name: "Manage Permissions", href: "/admin/permissions", icon: KeyIcon },
      { name: "Assign Permissions", href: "/admin/assign-permissions", icon: KeyIcon },
      { name: "Access Control", href: "/admin/access-control", icon: Cog6ToothIcon },
    ],
  },
  {
    title: "Academic Structure & Content",
    children: [
      { name: "Faculties & Departments", href: "/admin/faculties", icon: BuildingOffice2Icon },
      { name: "Programs & Levels", href: "/admin/programs", icon: AcademicCapIcon },
      { name: "Classes & Sections", href: "/admin/classes", icon: ClipboardDocumentCheckIcon },
      { name: "Assign Teachers/HODs", href: "/admin/assign-teachers", icon: UsersIcon },
      { name: "Grading Policies", href: "/admin/grading", icon: ClipboardDocumentCheckIcon },
      { name: "Website Sections", href: "/admin/website", icon: Squares2X2Icon },
    ],
  },
  {
    title: "Course & Curriculum",
    children: [
      { name: "Create/Update Courses", href: "/admin/courses", icon: BookOpenIcon },
      { name: "Assign Courses", href: "/admin/assign-courses", icon: AcademicCapIcon },
      { name: "Prerequisites & Structure", href: "/admin/course-structure", icon: Squares2X2Icon },
      { name: "Activate/Deactivate Courses", href: "/admin/course-status", icon: BookOpenIcon },
      { name: "Fee Structures", href: "/admin/fee-structure", icon: BanknotesIcon },
      { name: "Single Page Course View", href: "/admin/course-view", icon: PresentationChartBarIcon },
      { name: "Approve Course Content", href: "/admin/course-approval", icon: ClipboardIcon },
    ],
  },
  {
    title: "Student Enrollment & Allocation",
    children: [
      { name: "Enroll Students", href: "/admin/enroll-students", icon: UsersIcon },
      { name: "Approve Registrations", href: "/admin/approve-registrations", icon: ClipboardDocumentCheckIcon },
      { name: "Transfer Students", href: "/admin/transfer-students", icon: ClipboardDocumentCheckIcon },
      { name: "Section/Class Allocation", href: "/admin/section-allocation", icon: Squares2X2Icon },
    ],
  },
  {
    title: "Examination Oversight",
    children: [
      { name: "Monitor Exams", href: "/admin/exams", icon: ClipboardDocumentCheckIcon },
      { name: "Monitor Marks", href: "/admin/marks", icon: ChartBarIcon },
      { name: "Result Publishing", href: "/admin/results", icon: ChartBarIcon },
      { name: "Rollback/Lock Results", href: "/admin/result-lock", icon: Cog6ToothIcon },
    ],
  },
  {
    title: "Finance Oversight",
    children: [
      { name: "View Fees & Payments", href: "/admin/finance", icon: BanknotesIcon },
      { name: "Monitor Financial Profiles", href: "/admin/financial-profiles", icon: ChartBarIcon },
      { name: "Payment Gateway Integration", href: "/admin/payment-gateways", icon: Cog6ToothIcon },
      { name: "Scholarships & Discounts", href: "/admin/scholarships", icon: BanknotesIcon },
    ],
  },
  {
    title: "Communication & Content",
    children: [
      { name: "Publish Announcements", href: "/admin/announcements", icon: BellAlertIcon },
      { name: "Send Notifications", href: "/admin/notifications", icon: BellAlertIcon },
      { name: "Moderate Content", href: "/admin/content-moderation", icon: ClipboardIcon },
    ],
  },
  {
    title: "Reports & Analytics",
    children: [
      { name: "Generate Reports", href: "/admin/reports", icon: ChartBarIcon },
      { name: "Export Reports", href: "/admin/export-reports", icon: ChartBarIcon },
    ],
  },
  {
    title: "System Administration",
    children: [
      { name: "Academic Calendar & Settings", href: "/admin/calendar", icon: Cog6ToothIcon },
      { name: "Backup & Restore", href: "/admin/backup", icon: Cog6ToothIcon },
      { name: "Email/SMS Integrations", href: "/admin/integrations", icon: Cog6ToothIcon },
      { name: "Support Tickets", href: "/admin/support", icon: ClipboardIcon },
    ],
  },
];

// ==================== Finance Officer ====================
export const financeMenu: MenuGroup[] = [
  {
    title: "Fee & Billing Management",
    children: [
      { name: "Manage Fee Structures", href: "/finance/fees", icon: BanknotesIcon },
      { name: "Assign Fee Structures", href: "/finance/assign-fees", icon: BanknotesIcon },
      { name: "Define Fee Categories", href: "/finance/categories", icon: BanknotesIcon },
      { name: "Manage Scholarships/Discounts", href: "/finance/scholarships", icon: BanknotesIcon },
    ],
  },
  {
    title: "Invoicing & Payments",
    children: [
      { name: "Generate/Update Invoices", href: "/finance/invoices", icon: ClipboardDocumentCheckIcon },
      { name: "Record Payments", href: "/finance/payments", icon: BanknotesIcon },
      { name: "Verify & Approve Payments", href: "/finance/approve-payments", icon: ShieldCheckIcon },
      { name: "Receipts & Refunds", href: "/finance/receipts", icon: BanknotesIcon },
    ],
  },
  {
    title: "Reports & Communication",
    children: [
      { name: "Financial Reports", href: "/finance/reports", icon: ChartBarIcon },
      { name: "Export Financial Data", href: "/finance/export", icon: ChartBarIcon },
      { name: "Send Notifications", href: "/finance/notifications", icon: BellAlertIcon },
    ],
  },
];

// ==================== Teacher ====================
export const teacherMenu: MenuGroup[] = [
  {
    title: "Course & Content",
    children: [
      { name: "View Assigned Courses", href: "/teacher/courses", icon: BookOpenIcon },
      { name: "Upload/Edit Materials", href: "/teacher/materials", icon: BookOpenIcon },
      { name: "Organize by Topics/Weeks", href: "/teacher/topics", icon: Squares2X2Icon },
    ],
  },
  {
    title: "Attendance",
    children: [
      { name: "Mark Attendance", href: "/teacher/attendance", icon: ClipboardDocumentCheckIcon },
      { name: "Edit Attendance", href: "/teacher/attendance-edit", icon: ClipboardDocumentCheckIcon },
      { name: "View Attendance Summary", href: "/teacher/attendance-summary", icon: ChartBarIcon },
    ],
  },
  {
    title: "Assignments & Assessment",
    children: [
      { name: "Create/Edit/Delete Assignments", href: "/teacher/assignments", icon: ClipboardIcon },
      { name: "Set Deadlines & Rules", href: "/teacher/deadlines", icon: Cog6ToothIcon },
      { name: "Evaluate & Grade", href: "/teacher/grade", icon: ChartBarIcon },
    ],
  },
  {
    title: "Quizzes & Tests",
    children: [
      { name: "Create/Schedule Quizzes", href: "/teacher/quizzes", icon: ClipboardIcon },
      { name: "Manage Questions", href: "/teacher/questions", icon: ClipboardIcon },
      { name: "Publish Results", href: "/teacher/quiz-results", icon: ChartBarIcon },
    ],
  },
  {
    title: "Student Performance",
    children: [
      { name: "View Progress & Analytics", href: "/teacher/progress", icon: ChartBarIcon },
      { name: "Identify At-Risk Students", href: "/teacher/at-risk", icon: ShieldCheckIcon },
    ],
  },
  {
    title: "Marks Submission",
    children: [
      { name: "Submit Marks", href: "/teacher/submit-marks", icon: ClipboardDocumentCheckIcon },
      { name: "Edit Marks Before Approval", href: "/teacher/edit-marks", icon: ClipboardDocumentCheckIcon },
      { name: "View Marks Status", href: "/teacher/marks-status", icon: ChartBarIcon },
    ],
  },
  {
    title: "Communication & Support",
    children: [
      { name: "Post Announcements", href: "/teacher/announcements", icon: BellAlertIcon },
      { name: "Moderate Forums", href: "/teacher/forums", icon: ClipboardIcon },
      { name: "Respond Queries", href: "/teacher/queries", icon: ClipboardIcon },
      { name: "Lesson Plans & Consultation Hours", href: "/teacher/lesson-plans", icon: Squares2X2Icon },
      { name: "Update Profile & Availability", href: "/teacher/profile", icon: UsersIcon },
    ],
  },
];

// ==================== Student ====================
export const studentMenu: MenuGroup[] = [
  {
    title: "Academics",
    children: [
      { name: "View Enrolled Courses", href: "/student/courses", icon: BookOpenIcon },
      { name: "Download Learning Materials", href: "/student/materials", icon: BookOpenIcon },
      { name: "Submit Assignments", href: "/student/assignments", icon: ClipboardIcon },
      { name: "View Deadlines & Grades", href: "/student/grades", icon: ChartBarIcon },
      { name: "View Attendance", href: "/student/attendance", icon: ClipboardDocumentCheckIcon },
      { name: "Exam Schedule & Results", href: "/student/exams", icon: ClipboardDocumentCheckIcon },
      { name: "Download Transcripts & Admit Cards", href: "/student/transcripts", icon: ClipboardDocumentCheckIcon },
    ],
  },
  {
    title: "Finance",
    children: [
      { name: "View Invoices", href: "/student/invoices", icon: BanknotesIcon },
      { name: "Pay Fees Online", href: "/student/payments", icon: BanknotesIcon },
      { name: "View Payment History", href: "/student/payment-history", icon: BanknotesIcon },
    ],
  },
  {
    title: "Requests & Services",
    children: [
      { name: "Rechecking/Re-evaluation Requests", href: "/student/rechecks", icon: ClipboardDocumentCheckIcon },
      { name: "Leave/Absence Requests", href: "/student/leave", icon: ClipboardDocumentCheckIcon },
      { name: "Course Evaluations", href: "/student/evaluations", icon: ClipboardDocumentCheckIcon },
      { name: "Support Tickets", href: "/student/support", icon: ClipboardDocumentCheckIcon },
      { name: "Update Profile & Password", href: "/student/profile", icon: UsersIcon },
    ],
  },
];

// ==================== Course Coordinator ====================
export const courseCoordinatorMenu: MenuGroup[] = [
  {
    title: "Course Administration",
    children: [
      { name: "Create/Update Courses", href: "/coordinator/courses", icon: BookOpenIcon },
      { name: "Assign Courses to Programs/Teachers", href: "/coordinator/assign", icon: AcademicCapIcon },
      { name: "Define Prerequisites & Credit Hours", href: "/coordinator/prerequisites", icon: Squares2X2Icon },
    ],
  },
  {
    title: "Academic Quality & Monitoring",
    children: [
      { name: "Review & Approve Materials", href: "/coordinator/materials", icon: ClipboardDocumentCheckIcon },
      { name: "Monitor Lesson Delivery", href: "/coordinator/lesson-monitoring", icon: ClipboardDocumentCheckIcon },
      { name: "Track Attendance & Grades", href: "/coordinator/attendance-grades", icon: ChartBarIcon },
      { name: "Identify At-Risk Students", href: "/coordinator/at-risk", icon: ShieldCheckIcon },
    ],
  },
  {
    title: "Syllabus, Timetable & Evaluation",
    children: [
      { name: "Manage Syllabus", href: "/coordinator/syllabus", icon: BookOpenIcon },
      { name: "Manage Timetables", href: "/coordinator/timetable", icon: ClipboardDocumentCheckIcon },
      { name: "Manage Evaluations & Feedback", href: "/coordinator/evaluations", icon: ClipboardIcon },
      { name: "Generate Reports & Advising", href: "/coordinator/reports", icon: ChartBarIcon },
      { name: "Post Course Announcements", href: "/coordinator/announcements", icon: BellAlertIcon },
      { name: "Manage Sections/Batches", href: "/coordinator/structure", icon: Squares2X2Icon },
    ],
  },
];

// ==================== Exams Coordinator ====================
export const examsCoordinatorMenu: MenuGroup[] = [
  {
    title: "Exam Planning & Scheduling",
    children: [
      { name: "Create & Manage Exams", href: "/exams/exams", icon: ClipboardDocumentCheckIcon },
      { name: "Define Exam Types & Marks", href: "/exams/types", icon: Squares2X2Icon },
      { name: "Prepare & Publish Date Sheets", href: "/exams/timetable", icon: ClipboardDocumentCheckIcon },
    ],
  },
  {
    title: "Exam Forms & Verification",
    children: [
      { name: "Manage Registration Forms", href: "/exams/forms", icon: ClipboardDocumentCheckIcon },
      { name: "Verify Eligibility", href: "/exams/eligibility", icon: ShieldCheckIcon },
      { name: "Approve/Reject Forms", href: "/exams/approval", icon: ClipboardDocumentCheckIcon },
    ],
  },
  {
    title: "Question Paper & Invigilation",
    children: [
      { name: "Approve & Lock Question Papers", href: "/exams/questions", icon: ClipboardDocumentCheckIcon },
      { name: "Assign Invigilators", href: "/exams/invigilators", icon: UsersIcon },
      { name: "Allocate Rooms", href: "/exams/rooms", icon: BuildingOffice2Icon },
      { name: "Generate Invigilation Schedule", href: "/exams/schedule", icon: ClipboardDocumentCheckIcon },
    ],
  },
  {
    title: "Marks & Results",
    children: [
      { name: "Verify & Approve Marks", href: "/exams/marks", icon: ClipboardDocumentCheckIcon },
      { name: "Prepare, Lock & Publish Results", href: "/exams/results", icon: ChartBarIcon },
      { name: "Prepare Transcripts", href: "/exams/transcripts", icon: ClipboardDocumentCheckIcon },
    ],
  },
  {
    title: "Rechecking & Reports",
    children: [
      { name: "Rechecking & Re-evaluation Requests", href: "/exams/rechecks", icon: ClipboardDocumentCheckIcon },
      { name: "Transcript Verification", href: "/exams/transcript-verification", icon: ClipboardDocumentCheckIcon },
      { name: "Generate Performance Reports", href: "/exams/reports", icon: ChartBarIcon },
      { name: "Send Exam Notifications", href: "/exams/notifications", icon: BellAlertIcon },
    ],
  },
];
