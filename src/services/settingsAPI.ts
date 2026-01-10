// Settings API Service
import api from './api';

export interface MilkPrice {
  price: number;
}

export const settingsAPI = {
  // Get milk price
  getMilkPrice: async (): Promise<MilkPrice> => {
    const response = await api.get<{ success: boolean; data: MilkPrice }>('/settings/milk-price');
    return response.data.data;
  },

  // Update milk price
  updateMilkPrice: async (price: number): Promise<MilkPrice> => {
    const response = await api.put<{ success: boolean; data: MilkPrice; message: string }>('/settings/milk-price', {
      price
    });
    return response.data.data;
  }
};




