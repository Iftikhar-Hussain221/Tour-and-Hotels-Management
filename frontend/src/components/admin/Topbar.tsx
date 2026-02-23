'use client';

export default function Topbar() {
  return (
    <div className="h-16 bg-white border-b flex items-center justify-between px-6">
      <h1 className="text-lg font-semibold text-gray-800">
        Admin Panel
      </h1>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium">Admin</p>
          <p className="text-xs text-gray-500">NPIT System</p>
        </div>

        <div className="w-9 h-9 rounded-full bg-[#F69322] flex items-center justify-center text-[#282460] font-bold">
          A
        </div>
      </div>
    </div>
  );
}
