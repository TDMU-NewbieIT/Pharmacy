"use client";

import { useState, useEffect, useCallback } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface Pharmacy {
    _id: string;
    name: string;
    address: string;
    phone: string;
    hours: string;
    city: string;
    district: string;
    coordinates: {
        lat: number;
        lng: number;
    };
    mapUrl?: string;
}

export default function usePharmacies() {
    const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadPharmacies = useCallback(async (params: { city?: string, q?: string } = {}) => {
        setLoading(true);
        setError(null);
        try {
            const query = new URLSearchParams();
            if (params.city) query.append("city", params.city);
            if (params.q) query.append("q", params.q);

            const url = `${API_BASE_URL}/pharmacies?${query.toString()}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error("Không thể tải danh sách nhà thuốc");
            const data = await response.json();
            setPharmacies(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPharmacies();
    }, [loadPharmacies]);

    return { pharmacies, loading, error, search: loadPharmacies };
}
