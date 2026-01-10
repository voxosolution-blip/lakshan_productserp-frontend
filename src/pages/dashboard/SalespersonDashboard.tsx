import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { buyerAPI } from '../../services/buyerAPI';
import type { Buyer, CreateBuyerData } from '../../types';
import { dashboardAPI } from '../../services/dashboardAPI';
import { Plus, MapPin, X, Search, Store, Filter } from 'lucide-react';
import { ShopDetailsPage } from './ShopDetailsPage';

// Fix for default marker icon in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

type ViewType = 'dashboard' | 'shop-details';

// Helper function to extract city from address
const extractCityFromAddress = (address: string | undefined): string => {
  if (!address) return '';
  // Try to extract city (usually the last part before country/postal code)
  const parts = address.split(',').map(p => p.trim());
  // Return the second-to-last or last part as city
  if (parts.length >= 2) {
    return parts[parts.length - 2] || parts[parts.length - 1] || '';
  }
  return parts[0] || '';
};


export const SalespersonDashboard = () => {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [shops, setShops] = useState<Buyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showShopModal, setShowShopModal] = useState(false);
  const [newShop, setNewShop] = useState<CreateBuyerData>({
    shopName: '',
    contact: '',
    address: ''
  });
  const [shopsWithPayments, setShopsWithPayments] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCity, setFilterCity] = useState<string>('');
  const [showSearchFilter, setShowSearchFilter] = useState(false);

  // Load shops with payment status
  const loadShopsWithPayments = async () => {
    try {
      const shops = await buyerAPI.getWithPaymentStatus();
      setShopsWithPayments(Array.isArray(shops) ? shops : []);
    } catch (error) {
      console.error('Failed to load shops with payments:', error);
      setShopsWithPayments([]);
    }
  };

  // Filter shops based on search and city filter
  const filteredShops = shops.filter(shop => {
    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = (
        shop.shopName?.toLowerCase().includes(query) ||
        shop.contact?.toLowerCase().includes(query) ||
        shop.address?.toLowerCase().includes(query)
      );
      if (!matchesSearch) return false;
    }
    
    // City filter
    if (filterCity) {
      const shopCity = extractCityFromAddress(shop.address).toLowerCase();
      if (shopCity !== filterCity.toLowerCase()) return false;
    }
    
    return true;
  });

  // Get unique cities from all shops
  const getUniqueCities = (): string[] => {
    const cities = new Set<string>();
    shops.forEach(shop => {
      const city = extractCityFromAddress(shop.address);
      if (city) {
        cities.add(city);
      }
    });
    return Array.from(cities).sort();
  };

  // Request location permission on mount
  useEffect(() => {
    requestLocation();
    loadData();
    loadShopsWithPayments();
  }, []);



  const requestLocation = () => {
    console.log('Requesting location...');
    
    if (!navigator.geolocation) {
      const errorMsg = 'Geolocation is not supported by your browser';
      setLocationError(errorMsg);
      setLocationLoading(false);
      console.error(errorMsg);
      return;
    }

    // Clear any previous error and set loading state
    setLocationError(null);
    setLocationLoading(true);

    const geoOptions = {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log('Location obtained:', position.coords);
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });
        setLocationError(null);
        setLocationLoading(false);
        
        // Send location to backend
        dashboardAPI.updateLocation(latitude, longitude, position.coords.accuracy)
          .then(() => {
            console.log('Location updated successfully on server');
          })
          .catch(err => {
            console.error('Failed to update location on server:', err);
            // Don't show error to user if location was obtained successfully
          });

        // Clear any existing interval
        if ((window as any).locationUpdateInterval) {
          clearInterval((window as any).locationUpdateInterval);
        }

        // Update location every 30 seconds
        const locationUpdateInterval = setInterval(() => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              dashboardAPI.updateLocation(
                pos.coords.latitude,
                pos.coords.longitude,
                pos.coords.accuracy
              ).catch(console.error);
            },
            (err) => {
              console.error('Background location update failed:', err);
              clearInterval(locationUpdateInterval);
            },
            geoOptions
          );
        }, 30000);

        // Store interval ID to clear later if needed
        (window as any).locationUpdateInterval = locationUpdateInterval;
      },
      (error) => {
        console.error('Geolocation error:', error);
        setLocationLoading(false);
        let errorMessage = 'Please enable location permissions to use this feature';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied. Please click the lock icon (🔒) in your browser address bar, go to Site settings, and allow Location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable. Please check your device GPS settings.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out. Please try again.';
            break;
          default:
            errorMessage = 'An unknown error occurred while getting location.';
            break;
        }
        
        setLocationError(errorMessage);
      },
      geoOptions
    );
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const buyersResponse = await buyerAPI.getAll().catch((error) => {
        console.error('Error fetching buyers:', error);
        return [];
      });

      // Transform buyer data from snake_case to camelCase
      const transformedShops = Array.isArray(buyersResponse) ? buyersResponse.map((shop: any) => ({
        id: shop.id,
        shopName: shop.shop_name || shop.shopName,
        contact: shop.contact,
        address: shop.address,
        latitude: shop.latitude ? parseFloat(shop.latitude) : null,
        longitude: shop.longitude ? parseFloat(shop.longitude) : null,
        isActive: shop.is_active !== undefined ? shop.is_active : (shop.isActive !== undefined ? shop.isActive : true),
        createdAt: shop.created_at || shop.createdAt,
        updatedAt: shop.updated_at || shop.updatedAt
      })) : [];
      setShops(transformedShops);
      console.log('Loaded shops:', transformedShops.length);
    } catch (error) {
      console.error('Failed to load data:', error);
      setShops([]); // Ensure shops is set to empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Get values directly from form inputs as fallback (in case state hasn't updated)
    const form = e.currentTarget as HTMLFormElement;
    const shopNameInput = form.querySelector<HTMLInputElement>('#shop-name');
    const phoneInput = form.querySelector<HTMLInputElement>('#shop-phone');
    const addressInput = form.querySelector<HTMLTextAreaElement>('#shop-address');
    
    // Get shop name from input field first, then fallback to state
    const shopNameValue = (shopNameInput?.value || newShop.shopName || '').trim();
    const contactValue = (phoneInput?.value || newShop.contact || '').trim();
    const addressValue = (addressInput?.value || newShop.address || '').trim();
    
    // Validate shop name
    if (!shopNameValue || shopNameValue.length === 0) {
      alert('Shop name is required');
      if (shopNameInput) {
        shopNameInput.focus();
      }
      return;
    }
    
    // Prepare data with current values
    const shopData: CreateBuyerData = {
      shopName: shopNameValue,
      contact: contactValue || undefined,
      address: addressValue || undefined
    };
    
    console.log('Creating shop with data:', shopData); // Debug log
    
    try {
      await buyerAPI.create(shopData);
      // Reload shops list from API to ensure consistency (includes coordinates)
      const updatedShops = await buyerAPI.getAll();
      setShops(updatedShops);
      setShowShopModal(false);
      setNewShop({ shopName: '', contact: '', address: '' });
      loadShopsWithPayments(); // Refresh payment data
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to create shop';
      alert(errorMessage);
      console.error('Failed to create shop:', error);
      console.error('Shop data that was sent:', shopData);
    }
  };



  // Show Shop Details Page if a shop is selected
  if (currentView === 'shop-details' && selectedShopId) {
    return (
      <ShopDetailsPage 
        shopId={selectedShopId} 
        onBack={() => {
          setCurrentView('dashboard');
          setSelectedShopId(null);
        }} 
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  // Get payment status for shop cards with daily tracking
  const getShopPaymentStatus = (shopId: string): 'paid' | 'pending' | 'ongoing' => {
    const shopWithPayment = shopsWithPayments.find(s => s.id === shopId);
    if (!shopWithPayment) return 'pending';
    
    // Check if fully paid (no pending cash or cheque)
    if (shopWithPayment.paymentStatus === 'paid' || 
        ((shopWithPayment.pendingCashAmount || 0) === 0 && (shopWithPayment.pendingChequeAmount || 0) === 0)) {
      return 'paid';
    }
    
    // Check if there's any pending payment (ongoing)
    if ((shopWithPayment.pendingCashAmount || 0) > 0 || (shopWithPayment.pendingChequeAmount || 0) > 0) {
      return 'ongoing';
    }
    
    return 'pending';
  };

  // Get pending amount display for shop
  const getShopPendingAmount = (shopId: string): string => {
    const shopWithPayment = shopsWithPayments.find(s => s.id === shopId);
    if (!shopWithPayment) return '';
    
    const pendingCash = shopWithPayment.pendingCashAmount || 0;
    const pendingCheque = shopWithPayment.pendingChequeAmount || 0;
    const totalPending = pendingCash + pendingCheque;
    
    if (totalPending === 0) return '';
    
    let statusText = '';
    if (pendingCash > 0 && pendingCheque > 0) {
      statusText = `Cash + Cheque: ${totalPending.toFixed(2)}`;
    } else if (pendingCash > 0) {
      statusText = `Cash: ${pendingCash.toFixed(2)}`;
    } else if (pendingCheque > 0) {
      statusText = `Cheque: ${pendingCheque.toFixed(2)}`;
    }
    
    return statusText;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {/* Map Section - At Top - Reduced View like Admin Dashboard */}
        <div className="p-4">
          <div className="w-full h-[14rem] sm:h-[16rem] bg-gray-200 relative rounded-lg border-2 border-gray-200 shadow-sm overflow-hidden">
          {location ? (
            <MapContainer
              center={[location.lat, location.lng]}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
              className="z-0"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              {/* Salesperson Location Marker */}
              <Marker position={[location.lat, location.lng]}>
                <Popup>Your Location</Popup>
              </Marker>
              {/* Shop Markers */}
              {shops.filter(shop => shop.latitude && shop.longitude).map((shop) => (
                <Marker 
                  key={shop.id} 
                  position={[shop.latitude!, shop.longitude!]}
                  icon={L.icon({
                    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                    popupAnchor: [1, -34],
                  })}
                >
                  <Popup>
                    <div className="text-sm">
                      <div className="font-semibold">{shop.shopName}</div>
                      {shop.address && <div className="text-gray-600">{shop.address}</div>}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex items-center justify-center h-full bg-gray-100">
              <div className="text-center">
                <MapPin className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                {locationLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                    <p className="text-gray-500 text-xs sm:text-sm">Requesting location...</p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-500 text-xs sm:text-sm px-4">
                      {locationError || 'Location permission required'}
                    </p>
                    {locationError && (
                      <button
                        onClick={requestLocation}
                        className="mt-2 text-primary-600 text-xs sm:text-sm font-medium hover:text-primary-700"
                      >
                        Try Again
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Add Shop Button */}
        <div className="p-4 bg-white border-b border-gray-200">
          <button
            onClick={() => {
              setNewShop({ shopName: '', contact: '', address: '' });
              setShowShopModal(true);
            }}
            className="w-full btn-primary flex items-center justify-center gap-2 py-3 text-base font-medium"
          >
            <Plus className="w-5 h-5" />
            Add Shop
          </button>
        </div>

        {/* Search and Filter Section */}
        <div className="p-4 bg-white border-b border-gray-200 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shops..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => setShowSearchFilter(!showSearchFilter)}
              className={`px-4 py-2.5 border border-gray-300 rounded-lg flex items-center gap-2 ${
                filterCity ? 'bg-primary-50 border-primary-300 text-primary-700' : 'bg-white text-gray-700'
              }`}
            >
              <Filter className="w-5 h-5" />
            </button>
          </div>

          {/* City Filter Dropdown */}
          {showSearchFilter && (
            <div className="pb-2">
              <label className="block text-sm font-medium mb-2 text-gray-700">Filter by City</label>
              <select
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Cities</option>
                {getUniqueCities().map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {filterCity && (
                <button
                  onClick={() => setFilterCity('')}
                  className="mt-2 text-sm text-primary-600 hover:text-primary-700"
                >
                  Clear filter
                </button>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Shops List Section */}
        <div className="p-4">
          {filteredShops.length > 0 ? (
            <div className="space-y-3 max-h-[calc(100vh-500px)] overflow-y-auto pr-2">
              {filteredShops.map((shop) => (
                <div
                  key={shop.id}
                  onClick={() => {
                    setSelectedShopId(shop.id);
                    setCurrentView('shop-details');
                  }}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 active:bg-gray-50 cursor-pointer touch-manipulation hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 mb-2">
                        {shop.shopName}
                      </h3>
                      {shop.contact && (
                        <p className="text-sm text-gray-600 mb-1">📞 {shop.contact}</p>
                      )}
                      {shop.address && (
                        <p className="text-sm text-gray-600 mb-2">📍 {shop.address}</p>
                      )}
                      {getShopPendingAmount(shop.id) && (
                        <p className="text-sm font-medium text-orange-600 mt-2">
                          ⚠️ Pending: Rs. {getShopPendingAmount(shop.id)}
                        </p>
                      )}
                    </div>
                    <div className="flex-shrink-0">
                      <span
                        className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                          getShopPaymentStatus(shop.id) === 'paid'
                            ? 'bg-green-100 text-green-800'
                            : getShopPaymentStatus(shop.id) === 'ongoing'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {getShopPaymentStatus(shop.id) === 'paid' ? 'Completed' : getShopPaymentStatus(shop.id) === 'ongoing' ? 'Ongoing' : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">
                {searchQuery || filterCity ? 'No shops match your search/filter' : 'No shops added yet'}
              </p>
              {!searchQuery && !filterCity && (
                <button
                  onClick={() => {
                    setNewShop({ shopName: '', contact: '', address: '' });
                    setShowShopModal(true);
                  }}
                  className="mt-3 text-primary-600 text-sm font-medium hover:text-primary-700"
                >
                  Add your first shop
                </button>
              )}
              {(searchQuery || filterCity) && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterCity('');
                  }}
                  className="mt-3 text-primary-600 text-sm font-medium hover:text-primary-700"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Shop Modal */}
      {showShopModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowShopModal(false);
              setNewShop({ shopName: '', contact: '', address: '' });
            }
          }}
        >
          <div 
            className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg sm:text-xl font-bold">Add New Shop</h2>
              <button
                type="button"
                onClick={() => {
                  setShowShopModal(false);
                  setNewShop({ shopName: '', contact: '', address: '' });
                }}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateShop} className="space-y-4">
              <div>
                <label htmlFor="shop-name" className="block text-sm font-medium mb-2 text-gray-700">Shop Name *</label>
                <input
                  id="shop-name"
                  name="shopName"
                  type="text"
                  autoComplete="off"
                  autoFocus
                  value={newShop.shopName || ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    setNewShop((prev: CreateBuyerData) => ({ ...prev, shopName: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter shop name"
                />
              </div>
              <div>
                <label htmlFor="shop-phone" className="block text-sm font-medium mb-2 text-gray-700">Phone Number</label>
                <input
                  id="shop-phone"
                  name="contact"
                  type="tel"
                  autoComplete="off"
                  value={newShop.contact || ''}
                  onChange={(e) => {
                    setNewShop((prev: CreateBuyerData) => ({ ...prev, contact: e.target.value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter phone number"
                />
              </div>
              <div>
                <label htmlFor="shop-address" className="block text-sm font-medium mb-2 text-gray-700">Address</label>
                <textarea
                  id="shop-address"
                  name="address"
                  autoComplete="off"
                  value={newShop.address || ''}
                  onChange={(e) => {
                    setNewShop((prev: CreateBuyerData) => ({ ...prev, address: e.target.value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                  placeholder="Enter shop address (will be geocoded automatically)"
                />
                <p className="mt-1 text-xs text-gray-500">The address will be automatically set on the map</p>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowShopModal(false);
                    setNewShop({ shopName: '', contact: '', address: '' });
                  }}
                  className="btn-secondary flex-1 min-h-[44px] touch-manipulation text-base sm:text-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px] touch-manipulation text-base sm:text-sm">
                  Create Shop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
