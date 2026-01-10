import { useState, useEffect } from 'react';
import { farmerAPI } from '../../services/farmerAPI';
import { salesAPI } from '../../services/salesAPI';
import { expensesAPI } from '../../services/expensesAPI';
import { paymentsAPI } from '../../services/paymentsAPI';
import { ChartBar, TrendingUp, DollarSign, Users, Calendar, Download } from 'lucide-react';

export const Reports = () => {
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<string>('sales');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState<any>(null);

  useEffect(() => {
    loadReport();
  }, [reportType, startDate, endDate]);

  const loadReport = async () => {
    try {
      setLoading(true);
      switch (reportType) {
        case 'sales':
          const sales = await salesAPI.getAll({ startDate, endDate });
          const safeSales = Array.isArray(sales) ? sales : [];
          const totalSales = safeSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
          setReportData({
            type: 'sales',
            total: totalSales,
            count: safeSales.length,
            items: safeSales
          });
          break;
        case 'expenses':
          const expenses = await expensesAPI.getAll({ startDate, endDate });
          const safeExpenses = Array.isArray(expenses) ? expenses : [];
          const totalExpenses = safeExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
          setReportData({
            type: 'expenses',
            total: totalExpenses,
            count: safeExpenses.length,
            items: safeExpenses
          });
          break;
        case 'payments':
          const payments = await paymentsAPI.getAll();
          const safePayments = Array.isArray(payments) ? payments : [];
          const filteredPayments = safePayments.filter(p => {
            const paymentDate = new Date(p.createdAt);
            return paymentDate >= new Date(startDate) && paymentDate <= new Date(endDate);
          });
          const totalPayments = filteredPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
          setReportData({
            type: 'payments',
            total: totalPayments,
            count: filteredPayments.length,
            items: filteredPayments
          });
          break;
        case 'farmers':
          const milkData = await farmerAPI.getTotalMilkInventory();
          setReportData({
            type: 'farmers',
            total: milkData?.currentStock || 0,
            count: milkData?.farmerCount || 0,
            items: []
          });
          break;
        default:
          setReportData(null);
      }
    } catch (error) {
      console.error('Failed to load report:', error);
      setReportData(null);
      alert('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    if (!reportData) return;
    
    let csv = '';
    switch (reportData.type) {
      case 'sales':
        csv = 'Date,Customer,Route,Amount,Status\n';
        reportData.items.forEach((item: any) => {
          csv += `${new Date(item.date).toLocaleDateString()},${item.customerName || ''},${item.route || ''},${item.totalAmount},${item.paymentStatus}\n`;
        });
        break;
      case 'expenses':
        csv = 'Date,Category,Description,Amount\n';
        reportData.items.forEach((item: any) => {
          csv += `${new Date(item.date).toLocaleDateString()},${item.category},${item.description || ''},${item.amount}\n`;
        });
        break;
      case 'payments':
        csv = 'Date,Sale,Amount,Method\n';
        reportData.items.forEach((item: any) => {
          csv += `${new Date(item.createdAt).toLocaleDateString()},${item.saleId},${item.amount},${item.paymentMethod}\n`;
        });
        break;
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportData.type}_report_${startDate}_to_${endDate}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading report...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end items-center">
        {reportData && (
          <button
            onClick={exportReport}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        )}
      </div>

      {/* Report Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full input"
            >
              <option value="sales">Sales Report</option>
              <option value="expenses">Expenses Report</option>
              <option value="payments">Payments Report</option>
              <option value="farmers">Farmers & Milk Report</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full input"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={loadReport}
              className="btn-primary w-full"
            >
              Generate Report
            </button>
          </div>
        </div>
      </div>

      {/* Report Summary */}
      {reportData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total {reportData.type === 'sales' ? 'Sales' : reportData.type === 'expenses' ? 'Expenses' : reportData.type === 'payments' ? 'Payments' : 'Milk Stock'}</p>
                <p className="text-3xl font-bold text-gray-900">
                  {reportData.type === 'farmers' 
                    ? `${reportData.total.toFixed(2)} L`
                    : `Rs. ${reportData.total.toFixed(2)}`
                  }
                </p>
              </div>
              <DollarSign className="w-12 h-12 text-blue-500" />
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Records</p>
                <p className="text-3xl font-bold text-gray-900">{reportData.count}</p>
              </div>
              <ChartBar className="w-12 h-12 text-green-500" />
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Period</p>
                <p className="text-lg font-semibold text-gray-900">
                  {new Date(startDate).toLocaleDateString()} - {new Date(endDate).toLocaleDateString()}
                </p>
              </div>
              <Calendar className="w-12 h-12 text-purple-500" />
            </div>
          </div>
        </div>
      )}

      {/* Report Details Table */}
      {reportData && reportData.items && reportData.items.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-bold mb-4 text-gray-900">
            {reportData.type === 'sales' ? 'Sales Details' :
             reportData.type === 'expenses' ? 'Expenses Details' :
             reportData.type === 'payments' ? 'Payments Details' : 'Report Details'}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200 bg-gray-50">
                  {reportData.type === 'sales' && (
                    <>
                      <th className="text-left p-4 font-semibold text-gray-700">Date</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Customer</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Route</th>
                      <th className="text-right p-4 font-semibold text-gray-700">Amount</th>
                      <th className="text-center p-4 font-semibold text-gray-700">Status</th>
                    </>
                  )}
                  {reportData.type === 'expenses' && (
                    <>
                      <th className="text-left p-4 font-semibold text-gray-700">Date</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Category</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Description</th>
                      <th className="text-right p-4 font-semibold text-gray-700">Amount</th>
                    </>
                  )}
                  {reportData.type === 'payments' && (
                    <>
                      <th className="text-left p-4 font-semibold text-gray-700">Date</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Sale</th>
                      <th className="text-right p-4 font-semibold text-gray-700">Amount</th>
                      <th className="text-left p-4 font-semibold text-gray-700">Method</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {reportData.items.map((item: any, index: number) => (
                  <tr key={item.id || index} className="border-b hover:bg-gray-50">
                    {reportData.type === 'sales' && (
                      <>
                        <td className="p-4">{new Date(item.date).toLocaleDateString()}</td>
                        <td className="p-4">{item.customerName || '-'}</td>
                        <td className="p-4">{item.route || '-'}</td>
                        <td className="p-4 text-right font-semibold">Rs. {item.totalAmount.toFixed(2)}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            item.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                            item.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {item.paymentStatus}
                          </span>
                        </td>
                      </>
                    )}
                    {reportData.type === 'expenses' && (
                      <>
                        <td className="p-4">{new Date(item.date).toLocaleDateString()}</td>
                        <td className="p-4">
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4">{item.description || '-'}</td>
                        <td className="p-4 text-right font-semibold text-red-600">Rs. {item.amount.toFixed(2)}</td>
                      </>
                    )}
                    {reportData.type === 'payments' && (
                      <>
                        <td className="p-4">{new Date(item.createdAt).toLocaleDateString()}</td>
                        <td className="p-4">{item.saleId}</td>
                        <td className="p-4 text-right font-semibold">Rs. {item.amount.toFixed(2)}</td>
                        <td className="p-4">
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {item.paymentMethod}
                          </span>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportData && reportData.items && reportData.items.length === 0 && (
        <div className="card text-center py-12">
          <ChartBar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No data found for the selected period</p>
        </div>
      )}
    </div>
  );
};
