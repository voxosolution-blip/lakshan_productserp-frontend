import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { farmerAPI } from '../../services/farmerAPI';
import { ArrowLeft, Printer } from 'lucide-react';
import logoImage from '../../assets/Logo.png';

export const FarmerPaysheet = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>(null);
  const [currentDate] = useState(new Date());

  useEffect(() => {
    if (id) {
      loadReport();
    }
  }, [id]);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await farmerAPI.getMonthlyReport(id!);
      setReport(data);
    } catch (error) {
      console.error('Failed to load report:', error);
      alert('Failed to load farmer report');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading paysheet...</div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">No data available</div>
      </div>
    );
  }

  const monthName = new Date(report.period.year, report.period.month - 1).toLocaleString('default', { 
    month: 'long', 
    year: 'numeric' 
  });

  return (
    <>
      {/* Action Buttons - Hidden when printing */}
      <div className="flex items-center gap-4 print:hidden mb-6">
        <button
          onClick={() => navigate('/milk')}
          className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <button
          onClick={handlePrint}
          className="btn-primary flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          Print Paysheet
        </button>
      </div>

      {/* Printable Paysheet */}
      <div className="paysheet-print bg-white p-8 print:p-12 shadow-lg print:shadow-none relative" style={{ minHeight: '11in' }}>
        {/* Background Logo - Watermark */}
        <div 
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: `url(${logoImage})`,
            backgroundSize: 'contain',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        />

        {/* Content */}
        <div className="relative z-10">
          {/* Header */}
          <div className="text-center mb-8 border-b-2 border-gray-300 pb-6">
            <div className="flex justify-center mb-4">
              <img src={logoImage} alt="Logo" className="h-20 w-auto" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Lakshan Dairy Products</h1>
            <p className="text-gray-700 text-lg">17 Mile Post, wewmada, Bibile Rd, Bakinigahawela</p>
            <p className="text-gray-600 mt-1">Tel: 0779708725 | Email: milkfoodlakshan@gmail.com</p>
          </div>

          {/* Title */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Monthly Milk Collection Paysheet</h2>
            <p className="text-lg text-gray-600">{monthName}</p>
          </div>

          {/* Farmer Information */}
          <div className="mb-8 bg-gray-50 p-6 rounded-lg border-2 border-gray-200">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Farmer Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Name</p>
                <p className="text-lg font-semibold text-gray-900">{report.farmer.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Phone</p>
                <p className="text-lg font-semibold text-gray-900">{report.farmer.phone || 'N/A'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-600 mb-1">Address</p>
                <p className="text-lg font-semibold text-gray-900">{report.farmer.address || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Milk Collection Details */}
          <div className="mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Milk Collection Details</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border-2 border-gray-300">
                <thead>
                  <tr className="bg-primary-600 text-white">
                    <th className="border-2 border-gray-300 p-3 text-left font-bold">Date</th>
                    <th className="border-2 border-gray-300 p-3 text-left font-bold">Time</th>
                    <th className="border-2 border-gray-300 p-3 text-right font-bold">Quantity (Liters)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.collections.length > 0 ? (
                    report.collections.map((collection: any, index: number) => (
                      <tr key={collection.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="border-2 border-gray-300 p-3">
                          {new Date(collection.date).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}
                        </td>
                        <td className="border-2 border-gray-300 p-3">{collection.time || '-'}</td>
                        <td className="border-2 border-gray-300 p-3 text-right font-semibold">
                          {parseFloat(collection.quantity_liters).toFixed(2)} L
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="border-2 border-gray-300 p-6 text-center text-gray-500">
                        No milk collections for this month
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Section */}
          <div className="mb-8 bg-primary-50 p-6 rounded-lg border-2 border-primary-200">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Payment Summary</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Milk Collected</p>
                <p className="text-2xl font-bold text-primary-600">
                  {report.summary.totalLiters.toFixed(2)} Liters
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Rate per Liter</p>
                <p className="text-2xl font-bold text-gray-900">
                  Rs. {report.summary.milkPrice.toFixed(2)}
                </p>
              </div>
              <div className="col-span-2 border-t-2 border-primary-200 pt-4 mt-4">
                <div className="flex justify-between items-center">
                  <p className="text-lg font-semibold text-gray-900">Total Payment Amount</p>
                  <p className="text-3xl font-bold text-green-600">
                    Rs. {report.summary.totalPayment.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-6 border-t-2 border-gray-300">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-sm text-gray-600 mb-2">Prepared By:</p>
                <div className="border-t-2 border-gray-300 pt-2 mt-8">
                  <p className="text-sm text-gray-700">Signature</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">Received By:</p>
                <div className="border-t-2 border-gray-300 pt-2 mt-8">
                  <p className="text-sm text-gray-700">Farmer Signature</p>
                </div>
              </div>
            </div>
            <div className="mt-6 text-center text-sm text-gray-500">
              <p>Generated on: {currentDate.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

