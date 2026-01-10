// Dashboard API Service
import api from './api';

export interface SalespersonLocation {
  userId: string;
  name: string;
  username: string;
  email?: string;
  location: {
    latitude: number;
    longitude: number;
    accuracy: number | null;
  };
  lastUpdated: string;
}

export const dashboardAPI = {
  // Update salesperson location
  updateLocation: async (latitude: number, longitude: number, accuracy?: number) => {
    const response = await api.post<{ success: boolean; data: any; message: string }>('/dashboard/location', {
      latitude,
      longitude,
      accuracy
    });
    return response.data;
  },

  // Get all salesperson locations (admin only)
  getAllSalespersonLocations: async (): Promise<SalespersonLocation[]> => {
    const response = await api.get<{ success: boolean; data: SalespersonLocation[] }>('/dashboard/locations');
    return response.data.data;
  },

  // Get daily milk collection and usage chart data (from January 1st of current year to today)
  getDailyMilkChartData: async (): Promise<{ date: string; collection: number; usage: number }[]> => {
    const response = await api.get<{ success: boolean; data: { date: string; collection: number; usage: number }[] }>('/dashboard/milk-chart');
    return response.data.data;
  },

  // Get product sales data for pie chart
  getProductSalesData: async (): Promise<{ productId: string; productName: string; amount: number; quantity: number; count: number; percentage: number }[]> => {
    const response = await api.get<{ success: boolean; data: { productId: string; productName: string; amount: number; quantity: number; count: number; percentage: number }[] }>('/dashboard/product-sales');
    return response.data.data;
  }
};



