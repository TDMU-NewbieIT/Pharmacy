"use client";

import { useState, useEffect, useCallback } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface Article {
    _id: string;
    title: string;
    category: string;
    desc: string;
    image: string;
    sections: {
        type: "text" | "image" | "heading";
        content: string;
        caption?: string;
    }[];
    author: string;
    views: number;
    comments: {
        name: string;
        phone: string;
        text: string;
        rating: number;
        createdAt: string;
    }[];
    createdAt: string;


}

export default function useArticles() {
    const [articles, setArticles] = useState<Article[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadArticles = useCallback(async (params: { category?: string } = {}) => {
        setLoading(true);
        setError(null);
        try {
            let url = `${API_BASE_URL}/articles`;
            if (params.category) {
                url += `?category=${encodeURIComponent(params.category)}`;
            }
            const response = await fetch(url);
            if (!response.ok) throw new Error("Không thể tải bài viết");
            const data = await response.json();
            setArticles(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadArticles();
    }, [loadArticles]);

    return { articles, loading, error, reload: loadArticles };
}
