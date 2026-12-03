import api from './axios';

/** Prices are rupees. */
export interface MasterPlanPrice {
    price: number;
    currency: string;
    minPrice: number;
    maxPrice: number;
    updatedAt: string;
    updatedBy: { id: string; name: string } | null;
}

export const pricingService = {
    getMasterPlan: async (): Promise<MasterPlanPrice> => (await api.get('/admin/pricing/master-plan')).data.data,
    setMasterPlan: async (price: number): Promise<MasterPlanPrice> => (await api.put('/admin/pricing/master-plan', { price })).data.data,
};
