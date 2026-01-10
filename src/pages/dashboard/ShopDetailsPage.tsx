import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, CreditCard, Printer, X, RotateCcw, Search } from 'lucide-react';
import { buyerAPI } from '../../services/buyerAPI';
import type { Buyer } from '../../types';
import { productionAPI } from '../../services/productionAPI';
import { salesAPI, type CreateSaleData, type Sale } from '../../services/salesAPI';
import { paymentsAPI, type CreatePaymentData } from '../../services/paymentsAPI';
import { returnsAPI, type CreateReturnData } from '../../services/returnsAPI';
import type { InventoryItem } from '../../services/inventoryAPI';

interface ShopDetailsPageProps {
  shopId: string;
  onBack: () => void;
}

interface SaleItem {
  inventoryItemId: string;
  quantity: number;
  unitPrice: number;
}

interface AllocatedProduct {
  id: string;
  name: string;
  unit: string;
  stock: number;
  price: number;
}

export const ShopDetailsPage = ({ shopId, onBack }: ShopDetailsPageProps) => {
  const [shop, setShop] = useState<Buyer | null>(null);
  const [allocatedProducts, setAllocatedProducts] = useState<AllocatedProduct[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [shopSales, setShopSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'cheque' | 'split'>('cash');
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [chequeAmount, setChequeAmount] = useState<number>(0);
  const [chequeNumber, setChequeNumber] = useState<string>('');
  const [chequeBank, setChequeBank] = useState<string>('');
  const [chequeExpiryDate, setChequeExpiryDate] = useState<string>('');
  
  // Payment Window state
  const [showPaymentWindow, setShowPaymentWindow] = useState(false);
  const [selectedSaleForPayment, setSelectedSaleForPayment] = useState<Sale | null>(null);
  const [paymentWindowMethod, setPaymentWindowMethod] = useState<'cash' | 'cheque' | 'split'>('cash');
  const [paymentWindowCash, setPaymentWindowCash] = useState<number>(0);
  const [paymentWindowCheque, setPaymentWindowCheque] = useState<number>(0);
  const [paymentWindowChequeNumber, setPaymentWindowChequeNumber] = useState<string>('');
  const [paymentWindowChequeBank, setPaymentWindowChequeBank] = useState<string>('');
  const [paymentWindowChequeExpiry, setPaymentWindowChequeExpiry] = useState<string>('');
  
  // Returns state
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedSaleForReturn, setSelectedSaleForReturn] = useState<Sale | null>(null);
  const [returnItems, setReturnItems] = useState<Array<{ inventoryItemId: string; quantity: number; replacementItemId?: string; replacementQuantity?: number }>>([]);
  const [returnReason, setReturnReason] = useState<string>('');
  
  // Search state
  const [salesSearchQuery, setSalesSearchQuery] = useState<string>('');

  useEffect(() => {
    loadShopDetails();
    loadAllocatedProducts();
    loadInventoryItems();
    loadShopSales();
  }, [shopId]);

  const loadShopDetails = async () => {
    try {
      const shopData = await buyerAPI.getById(shopId);
      setShop(shopData);
    } catch (error) {
      console.error('Failed to load shop details:', error);
      alert('Failed to load shop details');
    } finally {
      setLoading(false);
    }
  };

  const loadAllocatedProducts = async () => {
    try {
      const data = await productionAPI.getSalespersonInventory();
      setAllocatedProducts(data.map((item: any) => ({
        id: item.id || item.product_id,
        name: item.name || item.product_name,
        unit: item.unit || 'piece',
        stock: item.currentStock || item.stock || 0,
        price: item.price || 0
      })));
    } catch (error) {
      console.error('Failed to load allocated products:', error);
      setAllocatedProducts([]);
    }
  };

  const loadInventoryItems = async () => {
    try {
      const data = await productionAPI.getSalespersonInventory();
      setInventoryItems(data.map((item: any) => ({
        id: item.id || item.product_id,
        name: item.name || item.product_name,
        category: 'Allocated Product',
        unit: item.unit || 'piece',
        currentStock: item.currentStock || item.stock || 0,
        price: item.price || 0
      })));
    } catch (error) {
      console.error('Failed to load inventory:', error);
      setInventoryItems([]);
    }
  };

  const loadShopSales = async () => {
    try {
      const sales = await salesAPI.getAll({ buyerId: shopId });
      setShopSales(sales);
    } catch (error) {
      console.error('Failed to load shop sales:', error);
      setShopSales([]);
    }
  };

  const getPaymentStatus = (sale: Sale): 'pending' | 'ongoing' | 'completed' => {
    if (!sale) return 'pending';
    const totalPaid = (sale as any).totalPaid || 0;
    const totalAmount = sale.totalAmount || 0;
    const pendingCash = (sale as any).pendingCash || 0;
    const pendingCheque = (sale as any).pendingCheque || 0;
    
    if (totalPaid >= totalAmount && pendingCash === 0 && pendingCheque === 0) {
      return 'completed';
    }
    if (totalPaid > 0 || pendingCash > 0 || pendingCheque > 0) {
      return 'ongoing';
    }
    return 'pending';
  };

  const formatCurrency = (amount: number) => {
    return `Rs. ${amount.toFixed(2)}`;
  };

  const handleProcessPayment = (sale: Sale) => {
    setSelectedSaleForPayment(sale);
    const pendingAmount = (sale.totalAmount || 0) - ((sale as any).totalPaid || 0);
    const pendingCheque = (sale as any).pendingCheque || 0;
    const pendingCash = (sale as any).pendingCash || 0;
    
    // Check if there's a pending cheque - if so, automatically select cheque payment method
    if (pendingCheque > 0) {
      setPaymentWindowMethod('cheque');
      setPaymentWindowCheque(pendingCheque);
      setPaymentWindowCash(0);
    } else if (pendingCash > 0) {
      setPaymentWindowMethod('cash');
      setPaymentWindowCash(pendingCash);
      setPaymentWindowCheque(0);
    } else {
      // Default to cash if no pending payments
      setPaymentWindowMethod('cash');
      setPaymentWindowCash(0);
      setPaymentWindowCheque(0);
    }
    
    setPaymentWindowChequeNumber('');
    setPaymentWindowChequeBank('');
    setPaymentWindowChequeExpiry('');
    setShowPaymentWindow(true);
  };

  const handleCompletePayment = async () => {
    if (!selectedSaleForPayment) return;
    
    const saleTotal = selectedSaleForPayment.totalAmount || 0;
    const totalPaid = (selectedSaleForPayment as any).totalPaid || 0;
    const remainingBalance = saleTotal - totalPaid;
    
    // Parse payment amounts as numbers (handle string inputs from form)
    const cashInput = typeof paymentWindowCash === 'string' 
      ? parseFloat(paymentWindowCash) || 0 
      : Number(paymentWindowCash) || 0;
    const chequeInput = typeof paymentWindowCheque === 'string'
      ? parseFloat(paymentWindowCheque) || 0
      : Number(paymentWindowCheque) || 0;
    
    // Determine payment amounts based on payment method
    let cashAmt = 0;
    let chequeAmt = 0;
    
    if (paymentWindowMethod === 'cash') {
      cashAmt = cashInput;
      if (cashAmt <= 0 || isNaN(cashAmt)) {
        alert('Payment amount must be greater than 0');
        return;
      }
    } else if (paymentWindowMethod === 'cheque') {
      chequeAmt = chequeInput;
      if (chequeAmt <= 0 || isNaN(chequeAmt)) {
        alert('Payment amount must be greater than 0');
        return;
      }
    } else if (paymentWindowMethod === 'split') {
      cashAmt = cashInput;
      chequeAmt = chequeInput;
      if ((cashAmt <= 0 || isNaN(cashAmt)) && (chequeAmt <= 0 || isNaN(chequeAmt))) {
        alert('Please enter at least one payment amount (cash or cheque)');
        return;
      }
    }
    
    const paymentAmount = cashAmt + chequeAmt;
    
    if (paymentAmount <= 0 || isNaN(paymentAmount)) {
      alert('Payment amount must be greater than 0');
      return;
    }
    if (paymentAmount > remainingBalance) {
      alert(`Payment amount (${formatCurrency(paymentAmount)}) exceeds remaining balance (${formatCurrency(remainingBalance)})`);
      return;
    }
    
    // Validate cheque details if cheque amount > 0
    if (chequeAmt > 0) {
      if (!paymentWindowChequeNumber || paymentWindowChequeNumber.trim() === '') {
        alert('Please enter cheque number');
        return;
      }
      if (!paymentWindowChequeExpiry || paymentWindowChequeExpiry.trim() === '') {
        alert('Please enter cheque expiry date');
        return;
      }
    }

    try {
      // Ensure all amounts are numbers (already done above, but double-check)
      const finalCashAmt = Number(cashAmt);
      const finalChequeAmt = Number(chequeAmt);
      const finalPaymentAmount = finalCashAmt + finalChequeAmt;

      const paymentData: CreatePaymentData = {
        saleId: selectedSaleForPayment.id,
        paymentMethod: paymentWindowMethod,
        amount: finalPaymentAmount,
        cashAmount: finalCashAmt,
        chequeAmount: finalChequeAmt,
        chequeNumber: finalChequeAmt > 0 ? paymentWindowChequeNumber : undefined,
        chequeBank: finalChequeAmt > 0 ? (paymentWindowChequeBank || undefined) : undefined,
        expiryDate: finalChequeAmt > 0 ? paymentWindowChequeExpiry : undefined
      };

      console.log('Creating payment with data:', paymentData); // Debug log

      const createdPayment = await paymentsAPI.create(paymentData);
      
      // Generate and print receipt
      generateReceipt(createdPayment, selectedSaleForPayment);
      
      alert('Payment processed successfully! Receipt generated.');
      setShowPaymentWindow(false);
      setSelectedSaleForPayment(null);
      loadShopSales(); // Refresh sales to show updated payment status
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to process payment');
    }
  };

  const generateReceipt = (payment: any, sale: Sale) => {
    const receiptWindow = window.open('', '_blank');
    if (!receiptWindow) {
      alert('Please allow popups to generate receipt');
      return;
    }
    
    const receiptContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; max-width: 400px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
          .header h1 { margin: 0; font-size: 24px; }
          .header p { margin: 5px 0; }
          .section { margin: 15px 0; }
          .section h3 { margin: 10px 0 5px 0; font-size: 16px; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
          .row { display: flex; justify-content: space-between; margin: 5px 0; }
          .label { font-weight: bold; }
          .total { font-size: 18px; font-weight: bold; margin-top: 10px; padding-top: 10px; border-top: 2px solid #000; }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>PAYMENT RECEIPT</h1>
          <p>Yogurt ERP System</p>
          <p>${new Date().toLocaleString()}</p>
        </div>
        
        <div class="section">
          <div class="row">
            <span class="label">Shop Name:</span>
            <span>${shop?.shopName || 'N/A'}</span>
          </div>
          <div class="row">
            <span class="label">Sale ID:</span>
            <span>${sale.id.substring(0, 8)}...</span>
          </div>
          <div class="row">
            <span class="label">Date:</span>
            <span>${new Date(sale.date).toLocaleDateString()}</span>
          </div>
        </div>
        
        <div class="section">
          <h3>Payment Details</h3>
          <div class="row">
            <span class="label">Sale Amount:</span>
            <span>${formatCurrency(sale.totalAmount)}</span>
          </div>
          <div class="row">
            <span class="label">Payment Method:</span>
            <span>${paymentWindowMethod.toUpperCase()}</span>
          </div>
          ${paymentWindowCash > 0 ? `<div class="row"><span class="label">Cash:</span><span>${formatCurrency(paymentWindowCash)}</span></div>` : ''}
          ${paymentWindowCheque > 0 ? `
            <div class="row"><span class="label">Cheque:</span><span>${formatCurrency(paymentWindowCheque)}</span></div>
            <div class="row"><span class="label">Cheque Number:</span><span>${paymentWindowChequeNumber}</span></div>
            ${paymentWindowChequeBank ? `<div class="row"><span class="label">Bank:</span><span>${paymentWindowChequeBank}</span></div>` : ''}
            <div class="row"><span class="label">Expiry Date:</span><span>${new Date(paymentWindowChequeExpiry).toLocaleDateString()}</span></div>
          ` : ''}
          <div class="row total">
            <span>Total Paid:</span>
            <span>${formatCurrency(paymentWindowCash + paymentWindowCheque)}</span>
          </div>
        </div>
        
        <div class="footer">
          <p>Thank you for your payment!</p>
          <button onclick="window.print()">Print Receipt</button>
        </div>
      </body>
      </html>
    `;
    
    receiptWindow.document.write(receiptContent);
    receiptWindow.document.close();
  };

  const handleShowReturn = (sale: Sale) => {
    setSelectedSaleForReturn(sale);
    setReturnItems([]);
    setReturnReason('');
    setShowReturnModal(true);
  };

  const handleCreateReturn = async () => {
    if (!selectedSaleForReturn || returnItems.length === 0) {
      alert('Please add items to return');
      return;
    }
    
    if (returnItems.some(item => !item.inventoryItemId || item.quantity <= 0)) {
      alert('Please fill all return item details correctly');
      return;
    }

    try {
      const returnData: CreateReturnData = {
        originalSaleId: selectedSaleForReturn.id,
        date: new Date().toISOString().split('T')[0],
        reason: returnReason || undefined,
        items: returnItems.map(item => ({
          inventoryItemId: item.inventoryItemId,
          quantity: item.quantity,
          replacementItemId: item.replacementItemId,
          replacementQuantity: item.replacementQuantity
        }))
      };

      await returnsAPI.create(returnData);
      alert('Return processed successfully!');
      setShowReturnModal(false);
      setSelectedSaleForReturn(null);
      setReturnItems([]);
      setReturnReason('');
      loadShopSales(); // Refresh sales
      loadAllocatedProducts(); // Refresh inventory
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to process return');
    }
  };

  const addSaleItem = () => {
    setSaleItems([...saleItems, { inventoryItemId: '', quantity: 0, unitPrice: 0 }]);
  };

  const updateSaleItem = (index: number, field: keyof SaleItem, value: any) => {
    const newItems = [...saleItems];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // Auto-fill price when item is selected
    if (field === 'inventoryItemId' && value) {
      const item = inventoryItems.find(i => i.id === value);
      if (item && !newItems[index].unitPrice) {
        newItems[index].unitPrice = item.price || 0;
      }
    }
    
    setSaleItems(newItems);
  };

  const removeSaleItem = (index: number) => {
    setSaleItems(saleItems.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return saleItems.reduce((sum, item) => {
      return sum + (item.quantity * item.unitPrice);
    }, 0);
  };

  const handleCreateSale = async () => {
    if (!shopId) {
      alert('Shop not selected');
      return;
    }
    if (saleItems.length === 0) {
      alert('Please add at least one product');
      return;
    }
    if (saleItems.some(item => !item.inventoryItemId || item.quantity <= 0)) {
      alert('Please fill all product details correctly');
      return;
    }

    try {
      const saleData: CreateSaleData = {
        buyerId: shopId,
        date: new Date().toISOString().split('T')[0],
        paymentStatus: 'pending',
        items: saleItems.map(item => ({
          inventoryItemId: item.inventoryItemId,
          quantity: item.quantity,
          unitPrice: item.unitPrice
        }))
      };

      const createdSale = await salesAPI.create(saleData);
      
      // If payment amounts are provided, create payment immediately (optional)
      const totalPaymentAmount = cashAmount + chequeAmount;
      if (totalPaymentAmount > 0) {
        if (paymentMethod === 'cash' && cashAmount > 0) {
          await paymentsAPI.create({
            saleId: createdSale.id,
            paymentMethod: 'cash',
            amount: cashAmount,
            cashAmount: cashAmount,
            chequeAmount: 0
          });
        } else if (paymentMethod === 'cheque' && chequeAmount > 0) {
          if (!chequeNumber) {
            alert('Please enter cheque number');
            return;
          }
          if (!chequeExpiryDate) {
            alert('Please enter cheque expiry date');
            return;
          }
          await paymentsAPI.create({
            saleId: createdSale.id,
            paymentMethod: 'cheque',
            amount: chequeAmount,
            cashAmount: 0,
            chequeAmount: chequeAmount,
            chequeNumber: chequeNumber,
            chequeBank: chequeBank || undefined,
            expiryDate: chequeExpiryDate
          });
        } else if (paymentMethod === 'split' && (cashAmount > 0 || chequeAmount > 0)) {
          if (chequeAmount > 0 && !chequeNumber) {
            alert('Please enter cheque number');
            return;
          }
          if (chequeAmount > 0 && !chequeExpiryDate) {
            alert('Please enter cheque expiry date');
            return;
          }
          await paymentsAPI.create({
            saleId: createdSale.id,
            paymentMethod: 'split',
            amount: cashAmount + chequeAmount,
            cashAmount: cashAmount,
            chequeAmount: chequeAmount,
            chequeNumber: chequeAmount > 0 ? chequeNumber : undefined,
            chequeBank: chequeAmount > 0 ? (chequeBank || undefined) : undefined,
            expiryDate: chequeAmount > 0 ? chequeExpiryDate : undefined
          });
        }
      }
      
      alert('Sale created successfully!');
      setSaleItems([]);
      setPaymentMethod('cash');
      setCashAmount(0);
      setChequeAmount(0);
      setChequeNumber('');
      setChequeBank('');
      setChequeExpiryDate('');
      loadAllocatedProducts(); // Refresh allocated products
      loadShopSales(); // Refresh sales history to show the new sale
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to create sale');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="p-4">
        <button onClick={onBack} className="mb-4 text-primary-600 flex items-center gap-2">
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <div className="text-center text-gray-500">Shop not found</div>
      </div>
    );
  }

  return (
    <div className="w-full bg-gray-50 pb-6">
      {/* Header - Scrolls with content (not sticky) */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="p-4">
          <button 
            onClick={onBack} 
            className="mb-3 text-primary-600 hover:text-primary-700 flex items-center gap-2 font-medium transition-colors active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Shops
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{shop.shopName}</h1>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Shop Information Section */}
        <div className="bg-white rounded-lg shadow-sm p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Shop Information</h2>
          <div className="space-y-2 text-sm">
            {shop.contact && (
              <div>
                <span className="font-medium text-gray-700">Phone: </span>
                <span className="text-gray-600">{shop.contact}</span>
              </div>
            )}
            {shop.address && (
              <div>
                <span className="font-medium text-gray-700">Address: </span>
                <span className="text-gray-600">{shop.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Allocated Products Section (Read-Only) - Cards in one row */}
        <div className="bg-white rounded-lg shadow-sm p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Daily Allocated Products</h2>
          {allocatedProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {allocatedProducts.map((product) => (
                <div 
                  key={product.id}
                  className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-lg border border-primary-200 p-4 hover:shadow-md transition-shadow"
                >
                  <div className="text-center">
                    <h3 className="text-base font-semibold text-gray-900 mb-2">{product.name}</h3>
                    <p className="text-2xl font-bold text-primary-700">
                      {parseFloat(product.stock || 0).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">{product.unit || 'piece'}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 text-sm">
              No products allocated for today
            </div>
          )}
        </div>

        {/* Pending Payments Section - Professional UI */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-primary-600" />
                Pending Payments & Cheques
              </h2>
              <p className="text-sm text-gray-500 mt-1.5">Manage and settle pending payments from shops</p>
            </div>
            <div className="relative w-full sm:w-auto sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={salesSearchQuery}
                onChange={(e) => setSalesSearchQuery(e.target.value)}
                placeholder="Search by shop, mobile, items..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm bg-white"
              />
            </div>
          </div>
          
          {(() => {
            // Filter only pending/ongoing sales (exclude completed)
            const pendingSales = shopSales.filter((sale) => {
              const status = getPaymentStatus(sale);
              return status === 'pending' || status === 'ongoing';
            });
            
            // Filter based on search query if provided
            const filteredSales = pendingSales.filter((sale) => {
              if (!salesSearchQuery.trim()) return true;
              
              const query = salesSearchQuery.toLowerCase().trim();
              const shopName = (sale.customerName || shop?.shopName || '').toLowerCase();
              const address = (sale.address || shop?.address || '').toLowerCase();
              const contact = (sale.contact || shop?.contact || '').toLowerCase();
              const items = (sale.items || []).map(item => item.productName || '').join(' ').toLowerCase();
              
              return (
                shopName.includes(query) ||
                address.includes(query) ||
                contact.includes(query) ||
                items.includes(query)
              );
            });
            
            return filteredSales.length > 0 ? (
              <div className="space-y-4">
                {filteredSales.map((sale) => {
                  const status = getPaymentStatus(sale);
                  const totalPaid = sale.totalPaid || 0;
                  const pendingAmount = sale.pendingAmount || ((sale.totalAmount || 0) - totalPaid);
                  const pendingCash = sale.pendingCash || 0;
                  const pendingCheque = sale.pendingCheque || 0;
                  const saleItems = sale.items || [];
                  const purchaseItems = saleItems.filter(item => !item.isReturn);
                  
                  return (
                    <div 
                      key={sale.id} 
                      className="bg-gradient-to-r from-gray-50 to-white rounded-xl border-2 border-gray-200 hover:border-primary-300 hover:shadow-lg transition-all duration-200 overflow-hidden"
                    >
                      <div className="p-5">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                          {/* Left: Shop Info, Items, Payment Details */}
                          <div className="flex-1 min-w-0 space-y-4">
                            {/* Shop Header with Status */}
                            <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-200">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-bold text-gray-900 text-lg mb-2">
                                  {shop?.shopName || sale.customerName || 'N/A'}
                                </h3>
                                <div className="space-y-1.5">
                                  {(sale.address || shop?.address) && (
                                    <p className="text-sm text-gray-600 flex items-center gap-2">
                                      <span className="text-gray-400">📍</span>
                                      <span className="truncate">{sale.address || shop?.address}</span>
                                    </p>
                                  )}
                                  {(sale.contact || shop?.contact) && (
                                    <p className="text-sm text-gray-600 flex items-center gap-2">
                                      <span className="text-gray-400">📞</span>
                                      <span>{sale.contact || shop?.contact}</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span
                                className={`inline-flex items-center px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shadow-sm ${
                                  status === 'ongoing'
                                    ? 'bg-yellow-100 text-yellow-800 border border-yellow-300'
                                    : 'bg-red-100 text-red-800 border border-red-300'
                                }`}
                              >
                                {status === 'ongoing' ? 'Ongoing' : 'Pending'}
                              </span>
                            </div>
                            
                            {/* Purchase Items - Better Layout */}
                            {purchaseItems.length > 0 && (
                              <div className="bg-white rounded-lg p-4 border border-gray-100">
                                <p className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-3">Purchase Items</p>
                                <div className="space-y-2">
                                  {purchaseItems.map((item, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border border-gray-100">
                                      <div className="flex-1">
                                        <p className="text-sm font-semibold text-gray-900">{item.productName || 'Unknown Product'}</p>
                                        <p className="text-xs text-gray-500 mt-0.5">Quantity: {item.quantity} × Rs. {(item.unitPrice || item.price || 0).toFixed(2)}</p>
                                      </div>
                                      <p className="text-sm font-bold text-gray-900">
                                        Rs. {((item.unitPrice || item.price || 0) * item.quantity).toFixed(2)}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {/* Payment Summary - Professional Cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div className="bg-white rounded-lg p-3 border border-gray-200">
                                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Total</p>
                                <p className="text-base font-bold text-gray-900">{formatCurrency(sale.totalAmount)}</p>
                              </div>
                              <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                                <p className="text-xs font-semibold text-green-700 uppercase mb-1">Paid</p>
                                <p className="text-base font-bold text-green-700">{formatCurrency(totalPaid)}</p>
                              </div>
                              <div className="bg-red-50 rounded-lg p-3 border border-red-200">
                                <p className="text-xs font-semibold text-red-700 uppercase mb-1">Pending</p>
                                <p className="text-base font-bold text-red-700">{formatCurrency(pendingAmount)}</p>
                              </div>
                              <div className={`rounded-lg p-3 border ${
                                pendingCash > 0 && pendingCheque > 0
                                  ? 'bg-orange-50 border-orange-200'
                                  : pendingCheque > 0
                                  ? 'bg-blue-50 border-blue-200'
                                  : pendingCash > 0
                                  ? 'bg-yellow-50 border-yellow-200'
                                  : 'bg-gray-50 border-gray-200'
                              }`}>
                                <p className={`text-xs font-semibold uppercase mb-1 ${
                                  pendingCash > 0 && pendingCheque > 0
                                    ? 'text-orange-700'
                                    : pendingCheque > 0
                                    ? 'text-blue-700'
                                    : pendingCash > 0
                                    ? 'text-yellow-700'
                                    : 'text-gray-700'
                                }`}>
                                  {pendingCash > 0 && pendingCheque > 0 ? 'Cash+Cheque' : pendingCheque > 0 ? 'Cheque' : pendingCash > 0 ? 'Cash' : 'Type'}
                                </p>
                                <p className={`text-base font-bold ${
                                  pendingCash > 0 && pendingCheque > 0
                                    ? 'text-orange-700'
                                    : pendingCheque > 0
                                    ? 'text-blue-700'
                                    : pendingCash > 0
                                    ? 'text-yellow-700'
                                    : 'text-gray-700'
                                }`}>
                                  {pendingCash > 0 && pendingCheque > 0
                                    ? `${formatCurrency(pendingCash + pendingCheque)}`
                                    : pendingCheque > 0
                                    ? formatCurrency(pendingCheque)
                                    : pendingCash > 0
                                    ? formatCurrency(pendingCash)
                                    : '-'}
                                </p>
                              </div>
                            </div>
                          </div>
                          
                          {/* Right: Action Button */}
                          <div className="flex-shrink-0 lg:ml-6 flex items-center lg:items-start">
                            {pendingAmount > 0 && (
                              <button
                                onClick={() => handleProcessPayment(sale)}
                                className="w-full lg:w-auto btn-primary flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold whitespace-nowrap shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5"
                                title="Settle Payment"
                              >
                                <CreditCard className="w-5 h-5" />
                                Settle Payment
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : shopSales.length > 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium mb-1">No pending payments found</p>
                <p className="text-sm text-gray-400">All payments have been settled</p>
              </div>
            ) : (
              <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium mb-1">No sales found for this shop</p>
                <p className="text-sm text-gray-400">Create a sale to get started</p>
              </div>
            );
          })()}
        </div>

        {/* Sales Entry Section */}
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Sales Entry</h2>
            <button
              onClick={addSaleItem}
              className="btn-secondary flex items-center gap-2 px-3 py-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Item
            </button>
          </div>

          {saleItems.length > 0 ? (
            <div className="space-y-3 mb-4">
              {saleItems.map((item, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1 text-gray-700">Item *</label>
                      <select
                        value={item.inventoryItemId}
                        onChange={(e) => updateSaleItem(index, 'inventoryItemId', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                        required
                      >
                        <option value="">Select product...</option>
                        {inventoryItems.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.name} - Rs. {inv.price.toFixed(2)}/{inv.unit}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1 text-gray-700">Quantity *</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.quantity || ''}
                          onChange={(e) => updateSaleItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1 text-gray-700">Price per Unit *</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice || ''}
                          onChange={(e) => updateSaleItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium text-gray-700">
                        Subtotal: <span className="text-primary-600">Rs. {((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}</span>
                      </div>
                      <button
                        onClick={() => removeSaleItem(index)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500 text-sm mb-4">
              No items added. Click "Add Item" to start.
            </div>
          )}

          {saleItems.length > 0 && (
            <>
              <div className="p-4 bg-primary-50 rounded-lg mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-base font-semibold text-gray-900">Total Amount:</span>
                  <span className="text-xl font-bold text-primary-600">
                    Rs. {calculateTotal().toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 mb-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Payment Method (Optional)</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Select Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => {
                        const method = e.target.value as 'cash' | 'cheque' | 'split';
                        setPaymentMethod(method);
                        const total = calculateTotal();
                        if (method === 'cash') {
                          setCashAmount(0);
                          setChequeAmount(0);
                          setChequeNumber('');
                          setChequeBank('');
                          setChequeExpiryDate('');
                        } else if (method === 'cheque') {
                          setCashAmount(0);
                          setChequeAmount(0);
                          setChequeNumber('');
                          setChequeBank('');
                          setChequeExpiryDate('');
                        } else {
                          setCashAmount(0);
                          setChequeAmount(0);
                          setChequeNumber('');
                          setChequeBank('');
                          setChequeExpiryDate('');
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                    >
                      <option value="cash">Cash Only</option>
                      <option value="cheque">Cheque Only</option>
                      <option value="split">Cash + Cheque</option>
                    </select>
                  </div>

                  {/* Cash Amount */}
                  {(paymentMethod === 'cash' || paymentMethod === 'split') && (
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">
                        Cash Amount <span className="text-xs text-gray-500">(Max: Rs. {calculateTotal().toFixed(2)})</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={calculateTotal()}
                        value={cashAmount || ''}
                        onChange={(e) => {
                          const amt = parseFloat(e.target.value) || 0;
                          const total = calculateTotal();
                          setCashAmount(Math.min(amt, total));
                          if (paymentMethod === 'split') {
                            setChequeAmount(Math.max(0, total - Math.min(amt, total)));
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                        placeholder="Enter cash amount (optional)"
                      />
                    </div>
                  )}

                  {/* Cheque Amount and Details */}
                  {(paymentMethod === 'cheque' || paymentMethod === 'split') && (
                    <>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">
                          Cheque Amount <span className="text-xs text-gray-500">(Max: Rs. {calculateTotal().toFixed(2)})</span>
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={calculateTotal()}
                          value={chequeAmount || ''}
                          onChange={(e) => {
                            const amt = parseFloat(e.target.value) || 0;
                            const total = calculateTotal();
                            setChequeAmount(Math.min(amt, total));
                            if (paymentMethod === 'split') {
                              setCashAmount(Math.max(0, total - Math.min(amt, total)));
                            }
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                          placeholder="Enter cheque amount (optional)"
                        />
                      </div>
                      {chequeAmount > 0 && (
                        <>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">Cheque Number *</label>
                            <input
                              type="text"
                              value={chequeNumber}
                              onChange={(e) => setChequeNumber(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                              required={chequeAmount > 0}
                              placeholder="Enter cheque number"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">Bank Name</label>
                            <input
                              type="text"
                              value={chequeBank}
                              onChange={(e) => setChequeBank(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                              placeholder="Enter bank name (optional)"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700">Cheque Expiry Date *</label>
                            <input
                              type="date"
                              value={chequeExpiryDate}
                              onChange={(e) => setChequeExpiryDate(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                              required={chequeAmount > 0}
                            />
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSaleItems([]);
                    setPaymentMethod('cash');
                    setCashAmount(0);
                    setChequeAmount(0);
                    setChequeNumber('');
                    setChequeBank('');
                    setChequeExpiryDate('');
                  }}
                  className="btn-secondary flex-1 py-2.5 text-sm"
                >
                  Clear
                </button>
                <button
                  onClick={handleCreateSale}
                  className="btn-primary flex-1 py-2.5 text-sm"
                >
                  Create Sale
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Payment Window Modal */}
      {showPaymentWindow && selectedSaleForPayment && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowPaymentWindow(false);
            }
          }}
        >
          <div 
            className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Process Payment</h2>
              <button
                onClick={() => setShowPaymentWindow(false)}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium">Shop Name:</span>
                    <span>{shop?.shopName || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Sale Amount:</span>
                    <span>{formatCurrency(selectedSaleForPayment.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Total Paid:</span>
                    <span className="text-green-600">{formatCurrency((selectedSaleForPayment as any).totalPaid || 0)}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t pt-2 mt-2">
                    <span>Remaining Balance:</span>
                    <span className="text-red-600">{formatCurrency((selectedSaleForPayment.totalAmount || 0) - ((selectedSaleForPayment as any).totalPaid || 0))}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Payment Method *</label>
                <select
                  value={paymentWindowMethod}
                  onChange={(e) => {
                    const method = e.target.value as 'cash' | 'cheque' | 'split';
                    setPaymentWindowMethod(method);
                    setPaymentWindowCash(0);
                    setPaymentWindowCheque(0);
                    setPaymentWindowChequeNumber('');
                    setPaymentWindowChequeBank('');
                    setPaymentWindowChequeExpiry('');
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="split">Cash + Cheque</option>
                </select>
              </div>

              {(paymentWindowMethod === 'cash' || paymentWindowMethod === 'split') && (
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700">Cash Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={paymentWindowCash || ''}
                    onChange={(e) => {
                      const inputValue = e.target.value;
                      const amt = inputValue === '' ? 0 : parseFloat(inputValue);
                      if (!isNaN(amt) && amt >= 0) {
                        const remaining = (selectedSaleForPayment.totalAmount || 0) - ((selectedSaleForPayment as any).totalPaid || 0);
                        setPaymentWindowCash(Math.min(amt, remaining));
                        if (paymentWindowMethod === 'split') {
                          setPaymentWindowCheque(Math.max(0, remaining - Math.min(amt, remaining)));
                        }
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Enter cash amount"
                    required
                  />
                </div>
              )}

              {(paymentWindowMethod === 'cheque' || paymentWindowMethod === 'split') && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Cheque Amount *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={paymentWindowCheque || ''}
                      onChange={(e) => {
                        const inputValue = e.target.value;
                        const amt = inputValue === '' ? 0 : parseFloat(inputValue);
                        if (!isNaN(amt) && amt >= 0) {
                          const remaining = (selectedSaleForPayment.totalAmount || 0) - ((selectedSaleForPayment as any).totalPaid || 0);
                          setPaymentWindowCheque(Math.min(amt, remaining));
                          if (paymentWindowMethod === 'split') {
                            setPaymentWindowCash(Math.max(0, remaining - Math.min(amt, remaining)));
                          }
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Enter cheque amount"
                      required
                    />
                  </div>
                  {paymentWindowCheque > 0 && (
                    <>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Cheque Number *</label>
                        <input
                          type="text"
                          value={paymentWindowChequeNumber}
                          onChange={(e) => setPaymentWindowChequeNumber(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          required
                          placeholder="Enter cheque number"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Bank Name</label>
                        <input
                          type="text"
                          value={paymentWindowChequeBank}
                          onChange={(e) => setPaymentWindowChequeBank(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          placeholder="Enter bank name (optional)"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Cheque Expiry Date *</label>
                        <input
                          type="date"
                          value={paymentWindowChequeExpiry}
                          onChange={(e) => setPaymentWindowChequeExpiry(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          required
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              <div className="p-3 bg-primary-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Total Payment:</span>
                  <span className="text-xl font-bold text-primary-600">
                    {formatCurrency(paymentWindowCash + paymentWindowCheque)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowPaymentWindow(false)}
                  className="btn-secondary flex-1 py-2.5"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCompletePayment}
                  className="btn-primary flex-1 py-2.5 flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Complete Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Returns Modal */}
      {showReturnModal && selectedSaleForReturn && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowReturnModal(false);
            }
          }}
        >
          <div 
            className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Process Return</h2>
              <button
                onClick={() => setShowReturnModal(false)}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium">Shop Name:</span>
                    <span>{shop?.shopName || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Sale Date:</span>
                    <span>{new Date(selectedSaleForReturn.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Sale Amount:</span>
                    <span>{formatCurrency(selectedSaleForReturn.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Reason for Return</label>
                <textarea
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                  placeholder="Enter reason for return (optional)"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">Return Items</h3>
                  <button
                    onClick={() => setReturnItems([...returnItems, { inventoryItemId: '', quantity: 0 }])}
                    className="btn-secondary flex items-center gap-2 px-3 py-1.5 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Item
                  </button>
                </div>

                {returnItems.length > 0 ? (
                  <div className="space-y-3">
                    {returnItems.map((item, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="grid grid-cols-1 gap-3">
                          <div>
                            <label className="block text-xs font-medium mb-1 text-gray-700">Product *</label>
                            <select
                              value={item.inventoryItemId}
                              onChange={(e) => {
                                const newItems = [...returnItems];
                                newItems[index].inventoryItemId = e.target.value;
                                setReturnItems(newItems);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                              required
                            >
                              <option value="">Select product...</option>
                              {inventoryItems.map((inv) => (
                                <option key={inv.id} value={inv.id}>
                                  {inv.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium mb-1 text-gray-700">Return Quantity *</label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.quantity || ''}
                                onChange={(e) => {
                                  const newItems = [...returnItems];
                                  newItems[index].quantity = parseFloat(e.target.value) || 0;
                                  setReturnItems(newItems);
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium mb-1 text-gray-700">Replacement Quantity (Optional)</label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.replacementQuantity || ''}
                                onChange={(e) => {
                                  const newItems = [...returnItems];
                                  newItems[index].replacementQuantity = parseFloat(e.target.value) || undefined;
                                  setReturnItems(newItems);
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                              />
                            </div>
                          </div>
                          {item.replacementQuantity && item.replacementQuantity > 0 && (
                            <div>
                              <label className="block text-xs font-medium mb-1 text-gray-700">Replacement Product (Optional)</label>
                              <select
                                value={item.replacementItemId || ''}
                                onChange={(e) => {
                                  const newItems = [...returnItems];
                                  newItems[index].replacementItemId = e.target.value || undefined;
                                  setReturnItems(newItems);
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                              >
                                <option value="">No replacement</option>
                                {inventoryItems.map((inv) => (
                                  <option key={inv.id} value={inv.id}>
                                    {inv.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                          <button
                            onClick={() => setReturnItems(returnItems.filter((_, i) => i !== index))}
                            className="self-end p-2 text-red-600 hover:bg-red-50 rounded text-sm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-500 text-sm">
                    No items added. Click "Add Item" to start.
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowReturnModal(false);
                    setReturnItems([]);
                    setReturnReason('');
                  }}
                  className="btn-secondary flex-1 py-2.5"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateReturn}
                  className="btn-primary flex-1 py-2.5"
                >
                  Process Return
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

