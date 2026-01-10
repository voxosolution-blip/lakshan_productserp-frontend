import { useState, useEffect } from 'react';
import { farmerAPI } from '../../services/farmerAPI';
import { settingsAPI } from '../../services/settingsAPI';
import { Plus, Eye, Phone, MapPin, Milk as MilkIcon, Settings, FileText } from 'lucide-react';
import { setupHourlyRefresh } from '../../utils/hourlyRefresh';
import { useNavigate } from 'react-router-dom';

interface FarmerWithTodayMilk {
  id: string;
  name: string;
  phone: string;
  address: string;
  today_milk: number;
}

export const Milk = () => {
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState<FarmerWithTodayMilk[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddFarmerModal, setShowAddFarmerModal] = useState(false);
  const [showAddMilkModal, setShowAddMilkModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerWithTodayMilk | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<any>(null);
  
  // Add Farmer Form
  const [farmerForm, setFarmerForm] = useState({
    name: '',
    phone: '',
    address: ''
  });
  
  // Add Milk Form
  const [milkForm, setMilkForm] = useState({
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    quantity_liters: ''
  });

  useEffect(() => {
    loadFarmers();
    // Refresh once per hour at the top of the hour
    const cleanup = setupHourlyRefresh(loadFarmers);
    return cleanup;
  }, []);

  const loadFarmers = async () => {
    try {
      setLoading(true);
      const response = await farmerAPI.getFarmersWithTodayMilk();
      setFarmers(response.data || []);
    } catch (error) {
      console.error('Failed to load farmers:', error);
      setFarmers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFarmer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerForm.name.trim()) {
      alert('Please enter farmer name');
      return;
    }

    try {
      await farmerAPI.create({
        name: farmerForm.name,
        phone: farmerForm.phone || undefined,
        address: farmerForm.address || undefined
      });
      setShowAddFarmerModal(false);
      setFarmerForm({ name: '', phone: '', address: '' });
      loadFarmers();
    } catch (error: any) {
      console.error('Failed to add farmer:', error);
      alert(error.response?.data?.message || 'Failed to add farmer');
    }
  };

  const handleAddMilk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer || !milkForm.quantity_liters) {
      alert('Please enter milk quantity');
      return;
    }

    try {
      const response = await farmerAPI.addMilkCollection({
        farmerId: selectedFarmer.id,
        date: milkForm.date,
        time: milkForm.time,
        quantity_liters: parseFloat(milkForm.quantity_liters)
      });
      
      setShowAddMilkModal(false);
      setMilkForm({
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().slice(0, 5),
        quantity_liters: ''
      });
      setSelectedFarmer(null);
      loadFarmers();
      
      // Show success message with inventory update info
      const message = response?.message || `Milk collection saved! ${milkForm.quantity_liters}L added to inventory.`;
      alert(message);
      
      // Refresh inventory page if it's open (trigger a custom event)
      console.log('📢 Dispatching milkInventoryUpdated event');
      window.dispatchEvent(new CustomEvent('milkInventoryUpdated'));
    } catch (error: any) {
      console.error('Failed to add milk:', error);
      const errorMessage = error.response?.data?.message || 'Failed to add milk collection';
      alert(`Error: ${errorMessage}\n\nPlease check:\n1. Backend server is running\n2. Database connection is working\n3. Milk inventory item exists in Raw Materials category`);
    }
  };

  const handleViewDetails = async (farmer: FarmerWithTodayMilk) => {
    setSelectedFarmer(farmer);
    try {
      const report = await farmerAPI.getMonthlyReport(farmer.id);
      setMonthlyReport(report);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Failed to load monthly report:', error);
      alert('Failed to load farmer details');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading farmers...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Add Farmer Button and Settings */}
      <div className="flex justify-between items-center">
        <button
          onClick={() => navigate('/milk/settings')}
          className="btn-secondary flex items-center gap-2"
        >
          <Settings className="w-4 h-4" />
          Milk Price Settings
        </button>
        <button
          onClick={() => {
            setFarmerForm({ name: '', phone: '', address: '' });
            setShowAddFarmerModal(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Farmer
        </button>
      </div>

      {/* Farmers Grid */}
      {farmers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {farmers.map((farmer) => (
            <div key={farmer.id} className="card p-6 hover:shadow-lg transition-shadow">
              <div className="space-y-4">
                {/* Farmer Info */}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{farmer.name}</h3>
                  <div className="space-y-1 text-sm text-gray-600">
                    {farmer.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        <span>{farmer.phone}</span>
                      </div>
                    )}
                    {farmer.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 mt-0.5" />
                        <span>{farmer.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-gray-600">Today's Milk:</span>
                    <span className="text-2xl font-bold text-primary-600">
                      {parseFloat(farmer.today_milk?.toString() || '0').toFixed(2)} L
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedFarmer(farmer);
                        setMilkForm({
                          date: new Date().toISOString().split('T')[0],
                          time: new Date().toTimeString().slice(0, 5),
                          quantity_liters: ''
                        });
                        setShowAddMilkModal(true);
                      }}
                      className="flex-1 btn-secondary flex items-center justify-center gap-2 text-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Add Milk
                    </button>
                    <button
                      onClick={() => navigate(`/milk/paysheet/${farmer.id}`)}
                      className="flex-1 btn-primary flex items-center justify-center gap-2 text-sm"
                    >
                      <FileText className="w-4 h-4" />
                      View Paysheet
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <MilkIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No farmers found</p>
          <p className="text-gray-400 text-sm">Click "Add Farmer" to get started</p>
        </div>
      )}

      {/* Daily Summary Table */}
      {farmers.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Today's Milk Summary</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">Farmer Name</th>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">Phone</th>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">Address</th>
                  <th className="text-right p-3 text-sm font-semibold text-gray-700">Today Milk</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {farmers.map((farmer) => (
                  <tr key={farmer.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{farmer.name}</td>
                    <td className="p-3 text-gray-600">{farmer.phone || '-'}</td>
                    <td className="p-3 text-gray-600">{farmer.address || '-'}</td>
                    <td className="p-3 text-right font-semibold text-primary-600">
                      {parseFloat(farmer.today_milk?.toString() || '0').toFixed(2)} L
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => navigate(`/milk/paysheet/${farmer.id}`)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                      >
                        View Paysheet
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Farmer Modal */}
      {showAddFarmerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Add Farmer</h2>
            <form onSubmit={handleAddFarmer}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Farmer Name *
                  </label>
                  <input
                    type="text"
                    value={farmerForm.name}
                    onChange={(e) => setFarmerForm({ ...farmerForm, name: e.target.value })}
                    className="w-full input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Telephone
                  </label>
                  <input
                    type="text"
                    value={farmerForm.phone}
                    onChange={(e) => setFarmerForm({ ...farmerForm, phone: e.target.value })}
                    className="w-full input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <textarea
                    value={farmerForm.address}
                    onChange={(e) => setFarmerForm({ ...farmerForm, address: e.target.value })}
                    className="w-full input"
                    rows={3}
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddFarmerModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Milk Modal */}
      {showAddMilkModal && selectedFarmer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Add Milk Collection</h2>
            <p className="text-sm text-gray-600 mb-4">Farmer: {selectedFarmer.name}</p>
            <form onSubmit={handleAddMilk}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={milkForm.date}
                    onChange={(e) => setMilkForm({ ...milkForm, date: e.target.value })}
                    className="w-full input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Time *
                  </label>
                  <input
                    type="time"
                    value={milkForm.time}
                    onChange={(e) => setMilkForm({ ...milkForm, time: e.target.value })}
                    className="w-full input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Milk Amount (Liters) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={milkForm.quantity_liters}
                    onChange={(e) => setMilkForm({ ...milkForm, quantity_liters: e.target.value })}
                    className="w-full input"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMilkModal(false);
                    setSelectedFarmer(null);
                  }}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal - Monthly Report */}
      {showDetailsModal && selectedFarmer && monthlyReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl my-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{monthlyReport.farmer.name}</h2>
                <p className="text-gray-600 mt-1">{monthlyReport.farmer.phone}</p>
                <p className="text-gray-600">{monthlyReport.farmer.address}</p>
                <p className="text-sm text-gray-500 mt-2">
                  Milk Rate: Rs. {monthlyReport.summary.milkPrice.toFixed(2)} / Liter
                </p>
              </div>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedFarmer(null);
                  setMonthlyReport(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="card p-4">
                <p className="text-sm text-gray-600 mb-1">Total Liters (Month)</p>
                <p className="text-2xl font-bold text-primary-600">
                  {monthlyReport.summary.totalLiters.toFixed(2)} L
                </p>
              </div>
              <div className="card p-4">
                <p className="text-sm text-gray-600 mb-1">Rate per Liter</p>
                <p className="text-2xl font-bold text-gray-900">
                  Rs. {monthlyReport.summary.milkPrice.toFixed(2)}
                </p>
              </div>
              <div className="card p-4">
                <p className="text-sm text-gray-600 mb-1">Total Payment</p>
                <p className="text-2xl font-bold text-green-600">
                  Rs. {monthlyReport.summary.totalPayment.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Milk Collection Table */}
            <div className="card">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Milk Collection - {new Date(monthlyReport.period.year, monthlyReport.period.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">Date</th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">Time</th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">Liters</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyReport.collections.length > 0 ? (
                      monthlyReport.collections.map((collection: any) => (
                        <tr key={collection.id} className="border-b hover:bg-gray-50">
                          <td className="p-3">
                            {new Date(collection.date).toLocaleDateString()}
                          </td>
                          <td className="p-3">{collection.time || '-'}</td>
                          <td className="p-3 text-right font-semibold">
                            {parseFloat(collection.quantity_liters).toFixed(2)} L
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-gray-500">
                          No milk collections for this month
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
