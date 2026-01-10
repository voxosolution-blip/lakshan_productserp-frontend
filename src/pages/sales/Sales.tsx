import { useState, useEffect } from 'react';
import { salesAPI, type Sale, type CreateSaleData } from '../../services/salesAPI';
import { inventoryAPI, type InventoryItem } from '../../services/inventoryAPI';
import { buyerAPI } from '../../services/buyerAPI';
import type { Buyer } from '../../types';
import { Plus, Edit, Trash2, ShoppingCart, Calendar, MapPin } from 'lucide-react';

export const Sales = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [formData, setFormData] = useState<CreateSaleData>({
    date: new Date().toISOString().split('T')[0],
    paymentStatus: 'pending',
    items: []
  });

  useEffect(() => {
    loadSales();
    loadInventoryItems();
    loadBuyers();
  }, []);

  const loadBuyers = async () => {
    try {
      const data = await buyerAPI.getAll();
      setBuyers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load buyers:', error);
      setBuyers([]);
    }
  };

  const loadSales = async () => {
    try {
      setLoading(true);
      const data = await salesAPI.getAll();
      setSales(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load sales:', error);
      setSales([]);
      alert('Failed to load sales');
    } finally {
      setLoading(false);
    }
  };

  const loadInventoryItems = async () => {
    try {
      const response = await inventoryAPI.getAll();
      const rawData = response.data.data || [];
      // Transform backend response to match frontend interface
      const transformedData = rawData.map((item: any) => ({
        id: item.id,
        name: item.name,
        category: item.category || item.category_name || 'unknown',
        unit: item.unit || 'piece',
        currentStock: parseFloat(item.current_stock || item.quantity || 0),
        minStockLevel: item.min_stock_level || item.min_quantity ? parseFloat(item.min_stock_level || item.min_quantity) : undefined,
        expiryDate: item.expiry_date || item.expiryDate,
        price: parseFloat(item.price || 0),
        createdAt: item.created_at || item.createdAt,
        updatedAt: item.updated_at || item.updatedAt,
      }));
      setInventoryItems(transformedData);
    } catch (error: any) {
      console.error('Failed to load inventory items:', error);
      setInventoryItems([]);
      // Don't show alert as it might be too intrusive, just log
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      alert('Please add at least one item');
      return;
    }

    try {
      if (selectedSale) {
        await salesAPI.update(selectedSale.id, formData);
      } else {
        await salesAPI.create(formData);
      }
      setShowModal(false);
      setSelectedSale(null);
      setFormData({ date: new Date().toISOString().split('T')[0], paymentStatus: 'pending', items: [] });
      loadSales();
    } catch (error) {
      console.error('Failed to save sale:', error);
      alert('Failed to save sale');
    }
  };

  const handleEdit = (sale: Sale) => {
    setSelectedSale(sale);
    // Find buyer by customer name to get buyerId
    const buyer = buyers.find(b => b.shopName === sale.customerName);
    setFormData({
      date: sale.date ? new Date(sale.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      buyerId: buyer?.id,
      customerName: sale.customerName,
      paymentMethod: sale.paymentMethod,
      paymentStatus: sale.paymentStatus,
      items: sale.items?.map(item => ({
        inventoryItemId: item.inventoryItemId,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      })) || []
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sale?')) return;
    try {
      await salesAPI.delete(id);
      loadSales();
    } catch (error: any) {
      console.error('Failed to delete sale:', error);
      alert(error.response?.data?.message || 'Failed to delete sale');
    }
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { inventoryItemId: '', quantity: 0 }]
    });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const removeItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const calculateTotal = () => {
    return formData.items.reduce((sum, item) => {
      const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
      const price = item.unitPrice || invItem?.price || 0;
      return sum + (price * item.quantity);
    }, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading sales...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
     

      {/* Sales List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200 bg-gray-50">
                <th className="text-left p-4 font-semibold text-gray-700">Date</th>
                <th className="text-left p-4 font-semibold text-gray-700">Customer</th>
                <th className="text-left p-4 font-semibold text-gray-700">Address</th>
                <th className="text-right p-4 font-semibold text-gray-700">Amount</th>
                <th className="text-center p-4 font-semibold text-gray-700">Status</th>
                <th className="text-center p-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(sales) && sales.map((sale) => (
                <tr key={sale.id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      {new Date(sale.date).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4">{sale.customerName || '-'}</td>
                  <td className="p-4">
                    {(sale as any).address || sale.route || '-'}
                  </td>
                  <td className="p-4 text-right font-semibold">
                    Rs. {sale.totalAmount.toFixed(2)}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      sale.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                      sale.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {sale.paymentStatus}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => handleEdit(sale)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(sale.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sales.length === 0 && (
            <div className="text-center py-12">
              <ShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No sales found</p>
              <p className="text-gray-400 text-sm mt-2">Create your first sale</p>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <SaleModal
          formData={formData}
          setFormData={setFormData}
          inventoryItems={inventoryItems}
          buyers={buyers}
          onSubmit={handleSubmit}
          onClose={() => {
            setShowModal(false);
            setSelectedSale(null);
            setFormData({ date: new Date().toISOString().split('T')[0], paymentStatus: 'pending', items: [] });
          }}
          addItem={addItem}
          updateItem={updateItem}
          removeItem={removeItem}
          calculateTotal={calculateTotal}
          editing={!!selectedSale}
        />
      )}
    </div>
  );
};

// Sale Modal Component
const SaleModal = ({
  formData,
  setFormData,
  inventoryItems,
  buyers,
  onSubmit,
  onClose,
  addItem,
  updateItem,
  removeItem,
  calculateTotal,
  editing
}: {
  formData: CreateSaleData;
  setFormData: (data: CreateSaleData) => void;
  inventoryItems: InventoryItem[];
  buyers: Buyer[];
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  addItem: () => void;
  updateItem: (index: number, field: string, value: any) => void;
  removeItem: (index: number) => void;
  calculateTotal: () => number;
  editing: boolean;
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl">
        <h2 className="text-2xl font-bold mb-6">{editing ? 'Edit' : 'New'} Sale</h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700">Date *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700">Payment Status *</label>
              <select
                required
                value={formData.paymentStatus}
                onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                className="w-full input"
              >
                <option value="pending">Pending</option>
                <option value="partial">Partial</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700">Shop *</label>
              <select
                value={formData.buyerId || ''}
                onChange={(e) => {
                  const selectedBuyer = buyers.find(b => b.id === e.target.value);
                  setFormData({ 
                    ...formData, 
                    buyerId: e.target.value || undefined,
                    customerName: selectedBuyer?.shopName || formData.customerName || undefined
                  });
                }}
                className="w-full input"
                required
              >
                <option value="">Select a shop...</option>
                {buyers.map((buyer) => (
                  <option key={buyer.id} value={buyer.id}>
                    {buyer.shopName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700">Address</label>
              <div className="w-full input flex items-center gap-2 bg-gray-50 text-gray-600">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">
                  {formData.buyerId 
                    ? (buyers.find(b => b.id === formData.buyerId)?.address || 'No address available')
                    : 'Select a shop to see address'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Items *</label>
              <button
                type="button"
                onClick={addItem}
                className="btn-secondary text-sm flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                Add Item
              </button>
            </div>
            <div className="space-y-2">
              {formData.items.map((item, index) => {
                const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
                const itemPrice = item.unitPrice || invItem?.price || 0;
                const itemQuantity = item.quantity || 0;
                return (
                  <div key={index} className="flex gap-2 items-center p-3 bg-gray-50 rounded">
                    <select
                      required
                      value={item.inventoryItemId || ''}
                      onChange={(e) => {
                        try {
                          e.stopPropagation();
                          const selectedValue = e.target.value;
                          const selectedItem = inventoryItems.find(i => i.id === selectedValue);
                          updateItem(index, 'inventoryItemId', selectedValue);
                          if (selectedItem && (!item.unitPrice || item.unitPrice === 0)) {
                            updateItem(index, 'unitPrice', selectedItem.price || 0);
                          }
                        } catch (error) {
                          console.error('Error selecting item:', error);
                          alert('Error selecting item. Please try again.');
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                      className="flex-1 input"
                    >
                      <option value="">Select Item</option>
                      {inventoryItems.length > 0 ? (
                        inventoryItems.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.name} - Rs. {(inv.price || 0).toFixed(2)}/{inv.unit || 'piece'}
                          </option>
                        ))
                      ) : (
                        <option value="" disabled>Loading items...</option>
                      )}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min="0"
                      value={itemQuantity}
                      onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                      className="w-24 input"
                      placeholder="Qty"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={itemPrice}
                      onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-32 input"
                      placeholder="Price"
                    />
                    <div className="w-24 text-right font-semibold">
                      Rs. {(itemPrice * itemQuantity).toFixed(2)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
            {formData.items.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-900">Total Amount:</span>
                  <span className="text-2xl font-bold text-blue-600">Rs. {calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Notes</label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full input"
              rows={2}
              placeholder="Additional notes (optional)"
            />
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
