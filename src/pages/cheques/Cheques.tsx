import { useState, useEffect } from 'react';
import { paymentsAPI, type ChequeRecord } from '../../services/paymentsAPI';
import { Calendar, Building2, CheckCircle, XCircle, Clock, User, Smartphone, FileText } from 'lucide-react';

export const Cheques = () => {
  const [cheques, setCheques] = useState<ChequeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    loadCheques();
  }, [filterStatus]);

  const loadCheques = async () => {
    try {
      setLoading(true);
      // Use new endpoint that gets ALL cheques including from salesperson mobile
      const allCheques = await paymentsAPI.getAllCheques(filterStatus);
      setCheques(Array.isArray(allCheques) ? allCheques : []);
    } catch (error) {
      console.error('Failed to load cheques:', error);
      setCheques([]);
      alert('Failed to load cheques');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (chequeId: string, status: string) => {
    try {
      await paymentsAPI.updateChequeStatus(chequeId, status);
      loadCheques();
    } catch (error) {
      console.error('Failed to update cheque status:', error);
      alert('Failed to update cheque status');
    }
  };

  const safeCheques = Array.isArray(cheques) ? cheques : [];
  const filteredCheques = filterStatus === 'all' 
    ? safeCheques 
    : safeCheques.filter(c => c.chequeStatus === filterStatus);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading cheques...</div>
      </div>
    );
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'cleared':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'bounced':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-gray-600" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'cleared':
        return 'bg-green-100 text-green-800';
      case 'bounced':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cheques Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage all cheques including those from salesperson mobile</p>
        </div>
        <div className="flex gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="cleared">Collected/Cleared</option>
            <option value="bounced">Bounced</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Cheques</p>
              <p className="text-2xl font-bold text-gray-900">{safeCheques.length}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">
                {safeCheques.filter(c => !c.chequeStatus || c.chequeStatus === 'pending').length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-500" />
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Collected</p>
              <p className="text-2xl font-bold text-green-600">
                {safeCheques.filter(c => c.chequeStatus === 'cleared').length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Bounced</p>
              <p className="text-2xl font-bold text-red-600">
                {safeCheques.filter(c => c.chequeStatus === 'bounced').length}
              </p>
            </div>
            <XCircle className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      {/* Cheques List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200 bg-gray-50">
                <th className="text-left p-4 font-semibold text-gray-700">Date</th>
                <th className="text-left p-4 font-semibold text-gray-700">Cheque Number</th>
                <th className="text-left p-4 font-semibold text-gray-700">Bank</th>
                <th className="text-left p-4 font-semibold text-gray-700">Shop Name</th>
                <th className="text-left p-4 font-semibold text-gray-700">Salesperson</th>
                <th className="text-left p-4 font-semibold text-gray-700">Expiry/Return Date</th>
                <th className="text-right p-4 font-semibold text-gray-700">Amount</th>
                <th className="text-center p-4 font-semibold text-gray-700">Status</th>
                <th className="text-center p-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCheques.map((cheque) => (
                <tr key={cheque.id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      {new Date(cheque.chequeDate || cheque.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4 font-medium">{cheque.chequeNumber || '-'}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-gray-500" />
                      {cheque.chequeBank || '-'}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="font-medium">{cheque.shopName || '-'}</span>
                  </td>
                  <td className="p-4">
                    {cheque.salespersonName ? (
                      <div className="flex items-center gap-2" title={`From: ${cheque.salespersonUsername || 'Salesperson'}`}>
                        <Smartphone className="w-4 h-4 text-green-600" title="Added via Mobile" />
                        <span className="text-sm">{cheque.salespersonName}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-gray-500">
                        <User className="w-4 h-4" />
                        <span className="text-sm">Admin</span>
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    {cheque.returnDate || cheque.expiryDate 
                      ? new Date(cheque.returnDate || cheque.expiryDate || '').toLocaleDateString() 
                      : '-'}
                  </td>
                  <td className="p-4 text-right font-semibold">
                    Rs. {cheque.amount?.toFixed(2) || '0.00'}
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {getStatusIcon(cheque.chequeStatus)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(cheque.chequeStatus)}`}>
                        {cheque.chequeStatus || 'pending'}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      {cheque.chequeStatus !== 'cleared' && (
                        <button
                          onClick={() => handleStatusUpdate(cheque.id, 'cleared')}
                          className="p-2 text-green-600 hover:bg-green-50 rounded transition"
                          title="Mark as Collected/Cleared"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {cheque.chequeStatus === 'cleared' && (
                        <button
                          onClick={() => handleStatusUpdate(cheque.id, 'pending')}
                          className="p-2 text-yellow-600 hover:bg-yellow-50 rounded transition text-xs"
                          title="Mark as Pending"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                      )}
                      {cheque.chequeStatus !== 'bounced' && (
                        <button
                          onClick={() => handleStatusUpdate(cheque.id, 'bounced')}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                          title="Mark as Bounced"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredCheques.length === 0 && (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No cheques found</p>
              <p className="text-gray-400 text-sm mt-2">
                {filterStatus !== 'all' 
                  ? `No cheques with status: ${filterStatus}` 
                  : 'No cheque payments recorded. Cheques added by salespersons will appear here.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
