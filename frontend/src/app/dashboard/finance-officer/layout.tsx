import DashboardLayout from "@/components/admin/DashboardShell";

export default function FinanceDashboard() {
  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 bg-gray-50 min-h-screen">
        {/* Heading */}
        <h1 className="text-2xl sm:text-3xl font-bold text-[#282460] mb-6">
          Finance Dashboard
        </h1>

        {/* Finance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border-l-4 border-[#F69322]">
            <h2 className="text-base sm:text-lg font-semibold text-gray-700">
              Total Revenue
            </h2>
            <p className="text-xl sm:text-2xl font-bold text-[#282460] mt-2">
              $125,000
            </p>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border-l-4 border-[#282460]">
            <h2 className="text-base sm:text-lg font-semibold text-gray-700">
              Expenses
            </h2>
            <p className="text-xl sm:text-2xl font-bold text-[#F69322] mt-2">
              $52,000
            </p>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border-l-4 border-[#F69322]">
            <h2 className="text-base sm:text-lg font-semibold text-gray-700">
              Net Profit
            </h2>
            <p className="text-xl sm:text-2xl font-bold text-[#282460] mt-2">
              $73,000
            </p>
          </div>
        </div>

        {/* Finance Table */}
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-700 mb-4">
            Recent Transactions
          </h2>

          {/* Mobile Scroll Wrapper */}
          <div className="overflow-x-auto">
            <table className="min-w-[600px] w-full text-left border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="py-2 px-3 sm:px-4 text-gray-600 text-sm sm:text-base">
                    Date
                  </th>
                  <th className="py-2 px-3 sm:px-4 text-gray-600 text-sm sm:text-base">
                    Description
                  </th>
                  <th className="py-2 px-3 sm:px-4 text-gray-600 text-sm sm:text-base">
                    Type
                  </th>
                  <th className="py-2 px-3 sm:px-4 text-gray-600 text-sm sm:text-base">
                    Amount
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr className="border-b hover:bg-gray-50">
                  <td className="py-2 px-3 sm:px-4 text-sm">2026-02-01</td>
                  <td className="py-2 px-3 sm:px-4 text-sm">Website Hosting</td>
                  <td className="py-2 px-3 sm:px-4 text-red-500 text-sm">
                    Expense
                  </td>
                  <td className="py-2 px-3 sm:px-4 text-sm">$200</td>
                </tr>

                <tr className="border-b hover:bg-gray-50">
                  <td className="py-2 px-3 sm:px-4 text-sm">2026-02-05</td>
                  <td className="py-2 px-3 sm:px-4 text-sm">Client Payment</td>
                  <td className="py-2 px-3 sm:px-4 text-green-500 text-sm">
                    Income
                  </td>
                  <td className="py-2 px-3 sm:px-4 text-sm">$5,000</td>
                </tr>

                <tr className="border-b hover:bg-gray-50">
                  <td className="py-2 px-3 sm:px-4 text-sm">2026-02-10</td>
                  <td className="py-2 px-3 sm:px-4 text-sm">Office Supplies</td>
                  <td className="py-2 px-3 sm:px-4 text-red-500 text-sm">
                    Expense
                  </td>
                  <td className="py-2 px-3 sm:px-4 text-sm">$450</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}