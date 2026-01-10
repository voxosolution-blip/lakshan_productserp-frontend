import { useState, useEffect } from 'react';
import { expensesAPI, type Expense, type CreateExpenseData } from '../../services/expensesAPI';
import { Plus, Edit, Trash2, DollarSign, Calendar, TrendingUp } from 'lucide-react';

export const Expenses = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [formData, setFormData] = useState<CreateExpenseData>({
    category: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    loadExpenses();
  }, []);

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const data = await expensesAPI.getAll();
      setExpenses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load expenses:', error);
      setExpenses([]);
      alert('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category || formData.amount <= 0) {
      alert('Please fill all required fields');
      return;
    }

    try {
      if (selectedExpense) {
        await expensesAPI.update(selectedExpense.id, formData);
      } else {
        await expensesAPI.create(formData);
      }
      setShowModal(false);
      setSelectedExpense(null);
      setFormData({ category: '', amount: 0, date: new Date().toISOString().split('T')[0] });
      loadExpenses();
    } catch (error) {
      console.error('Failed to save expense:', error);
      alert('Failed to save expense');
    }
  };

  const handleEdit = (expense: Expense) => {
    setSelectedExpense(expense);
    const amount = typeof expense.amount === 'number' ? expense.amount : parseFloat(expense.amount?.toString() || '0') || 0;
    setFormData({
      category: expense.category,
      amount: amount,
      description: expense.description,
      date: expense.date ? new Date(expense.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      await expensesAPI.delete(id);
      loadExpenses();
    } catch (error: any) {
      console.error('Failed to delete expense:', error);
      alert(error.response?.data?.message || 'Failed to delete expense');
    }
  };

  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const categories = Array.from(new Set(safeExpenses.map(e => e.category)));
  const filteredExpenses = filterCategory === 'all' 
    ? safeExpenses 
    : safeExpenses.filter(e => e.category === filterCategory);

  const totalExpenses = filteredExpenses.reduce((sum, e) => {
    const amount = typeof e.amount === 'number' ? e.amount : parseFloat(e.amount?.toString() || '0') || 0;
    return sum + amount;
  }, 0);
  const thisMonthExpenses = safeExpenses
    .filter(e => {
      const expenseDate = new Date(e.date);
      const now = new Date();
      return expenseDate.getMonth() === now.getMonth() && expenseDate.getFullYear() === now.getFullYear();
    })
    .reduce((sum, e) => {
      const amount = typeof e.amount === 'number' ? e.amount : parseFloat(e.amount?.toString() || '0') || 0;
      return sum + amount;
    }, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading expenses...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end items-center">
        <button
          onClick={() => {
            setSelectedExpense(null);
            setFormData({ category: '', amount: 0, date: new Date().toISOString().split('T')[0] });
            setShowModal(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New Expense
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Expenses</p>
              <p className="text-3xl font-bold text-gray-900">Rs. {totalExpenses.toFixed(2)}</p>
            </div>
            <DollarSign className="w-12 h-12 text-red-500" />
          </div>
        </div>
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">This Month</p>
              <p className="text-3xl font-bold text-gray-900">Rs. {thisMonthExpenses.toFixed(2)}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Records</p>
              <p className="text-3xl font-bold text-gray-900">{safeExpenses.length}</p>
            </div>
            <Calendar className="w-12 h-12 text-green-500" />
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="card">
        <div className="flex gap-4 items-center">
          <label className="text-sm font-medium text-gray-700">Filter by Category:</label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="input"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Expenses List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200 bg-gray-50">
                <th className="text-left p-4 font-semibold text-gray-700">Date</th>
                <th className="text-left p-4 font-semibold text-gray-700">Category</th>
                <th className="text-left p-4 font-semibold text-gray-700">Description</th>
                <th className="text-right p-4 font-semibold text-gray-700">Amount</th>
                <th className="text-center p-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(filteredExpenses) && filteredExpenses.map((expense) => (
                <tr key={expense.id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      {new Date(expense.date).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {expense.category}
                    </span>
                  </td>
                  <td className="p-4">{expense.description || '-'}</td>
                  <td className="p-4 text-right font-semibold text-red-600">
                    Rs. {(typeof expense.amount === 'number' ? expense.amount : parseFloat(expense.amount?.toString() || '0') || 0).toFixed(2)}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => handleEdit(expense)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(expense.id)}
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
          {(!Array.isArray(filteredExpenses) || filteredExpenses.length === 0) && (
            <div className="text-center py-12">
              <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No expenses found</p>
              <p className="text-gray-400 text-sm mt-2">Record your first expense</p>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <ExpenseModal
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSubmit}
          onClose={() => {
            setShowModal(false);
            setSelectedExpense(null);
            setFormData({ category: '', amount: 0, date: new Date().toISOString().split('T')[0] });
          }}
          editing={!!selectedExpense}
        />
      )}
    </div>
  );
};

// Expense Modal Component
const ExpenseModal = ({
  formData,
  setFormData,
  onSubmit,
  onClose,
  editing
}: {
  formData: CreateExpenseData;
  setFormData: (data: CreateExpenseData) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  editing: boolean;
}) => {
  const expenseCategories = [
    'Utilities',
    'Transport',
    'Raw Materials',
    'Packaging',
    'Labor',
    'Maintenance',
    'Marketing',
    'Office Supplies',
    'Other'
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
        <h2 className="text-2xl font-bold mb-6">{editing ? 'Edit' : 'New'} Expense</h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Category *</label>
            <select
              required
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full input"
            >
              <option value="">Select Category</option>
              {expenseCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Amount (Rs.) *</label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              className="w-full input"
              placeholder="0.00"
            />
          </div>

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
            <label className="block text-sm font-medium mb-2 text-gray-700">Description</label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full input"
              rows={3}
              placeholder="Expense description (optional)"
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
