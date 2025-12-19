import { useEffect, useState, useCallback } from "react";

export default function useProducts() {
  const API_BASE_URL = "http://localhost:5000";
  const API = `${API_BASE_URL}/api/products`;

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Hàm xử lý URL ảnh từ MongoDB
  const processImageUrl = (imagePath: string): string => {
    if (!imagePath || imagePath.trim() === '') {
      return "/images/default-product.png";
    }

    // Nếu đã là URL đầy đủ (http/https)
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }

    // Nếu là base64 image
    if (imagePath.startsWith('data:image')) {
      return imagePath;
    }

    // Nếu đường dẫn bắt đầu bằng /images/ - ảnh trong thư mục tĩnh backend
    if (imagePath.startsWith('/images/')) {
      return `${API_BASE_URL}${imagePath}`;
    }

    // Nếu chỉ có tên file (thuoc8.jpg)
    if (imagePath.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i)) {
      return `${API_BASE_URL}/images/${imagePath}`;
    }

    // Nếu đường dẫn tương đối khác
    if (imagePath.startsWith('/')) {
      return `${API_BASE_URL}${imagePath}`;
    }

    // Fallback
    return "/images/default-product.png";
  };

  const getSafeImage = (image: any): string => {
    if (!image) {
      return "/images/default-product.png";
    }

    // Nếu là string (trường hợp phổ biến nhất)
    if (typeof image === 'string') {
      return processImageUrl(image);
    }

    // Nếu là mảng
    if (Array.isArray(image)) {
      if (image.length === 0) {
        return "/images/default-product.png";
      }

      const firstItem = image[0];

      if (typeof firstItem === 'string') {
        return processImageUrl(firstItem);
      }

      // Nếu là object trong mảng
      if (firstItem && typeof firstItem === 'object') {
        const possibleKeys = ['url', 'path', 'image', 'src', 'file'];
        for (const key of possibleKeys) {
          if (firstItem[key] && typeof firstItem[key] === 'string') {
            return processImageUrl(firstItem[key]);
          }
        }
      }
    }

    // Nếu là object
    if (image && typeof image === 'object') {
      const possibleKeys = ['url', 'path', 'image', 'src', 'file'];
      for (const key of possibleKeys) {
        if (image[key] && typeof image[key] === 'string') {
          return processImageUrl(image[key]);
        }
      }
    }

    return "/images/default-product.png";
  };

  const loadProducts = useCallback(async (filters: any = {}) => {
    try {
      setLoading(true);
      setError(null);

      const queryParams = new URLSearchParams();
      if (filters.category) queryParams.append("category", filters.category);
      if (filters.brand) queryParams.append("brand", filters.brand);
      if (filters.q) queryParams.append("q", filters.q);
      if (filters.sort) queryParams.append("sort", filters.sort);
      if (filters.limit) queryParams.append("limit", filters.limit.toString());
      if (filters.page) queryParams.append("page", filters.page.toString());

      const url = queryParams.toString() ? `${API}?${queryParams.toString()}` : API;

      const res = await fetch(url, {
        headers: {
          "Accept": "application/json",
        },
        cache: "no-store"
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errorText}`);
      }

      const data = await res.json();

      let productsData: any[] = [];

      if (Array.isArray(data)) {
        productsData = data;
      } else if (data && typeof data === 'object') {
        const possibleKeys = ['products', 'data', 'items', 'result', 'docs'];
        for (const key of possibleKeys) {
          if (data[key] && Array.isArray(data[key])) {
            productsData = data[key];
            break;
          }
        }

        if (productsData.length === 0 && (data._id || data.id)) {
          productsData = [data];
        }
      }

      const formattedProducts = productsData.map((product: any) => {
        const imageUrl = getSafeImage(product.image);

        return {
          _id: product._id || product.id,
          name: product.name || product.productName || "",
          desc: product.desc || product.description || "",
          price: Number(product.price) || 0,
          discount: Number(product.discount) || 0,
          image: imageUrl,
          unit: product.unit || product.donVi || "cái",
          category: product.category || product.type || "Khác",
          brand: product.brand || product.manufacturer || "Không rõ",
          rating: Number(product.rating) || 0,
          stock: Number(product.stock) || 0,
          sold: Number(product.sold) || 0,
          createdAt: product.createdAt || "",
          expiry: product.expiry,
          origin: product.origin,
          specs: product.specs,
          ingredients: product.ingredients || [],
          usage: product.usage,
          expert_advice: product.expert_advice,
          indicators: product.indicators || []
        };
      });

      setProducts(formattedProducts);

    } catch (err: any) {
      console.error("Error loading products:", err);
      setError(err.message || "Lỗi không xác định khi tải sản phẩm");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const createProduct = async (
    data: FormData | Record<string, any>,
    isFormData: boolean = false
  ) => {
    try {
      const res = await fetch(API, {
        method: "POST",
        body: isFormData ? data as FormData : JSON.stringify(data),
        headers: isFormData ? undefined : { "Content-Type": "application/json" },
      });

      if (!res.ok) throw new Error("Thêm sản phẩm thất bại");

      const newProduct = await res.json();
      setProducts((prev) => [...prev, newProduct]);
      return newProduct;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const updateProduct = async (id: string, data: FormData | Record<string, any>, isFormData: boolean = false) => {
    try {
      const res = await fetch(`${API}/${id}`, {
        method: "PUT",
        body: isFormData ? data as FormData : JSON.stringify(data),
        headers: isFormData ? undefined : { "Content-Type": "application/json" },
      });

      if (!res.ok) throw new Error("Cập nhật sản phẩm thất bại");

      const updated = await res.json();
      setProducts((prev) => prev.map((p) => (p._id === id ? updated : p)));
      return updated;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      const res = await fetch(`${API}/${id}`, { method: "DELETE" });

      if (!res.ok) throw new Error("Xóa sản phẩm thất bại");

      setProducts((prev) => prev.filter((p) => p._id !== id));
      return true;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const batchDeleteProducts = async (ids: string[]) => {
    try {
      const res = await fetch(`${API}/admin/batch`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });

      if (!res.ok) throw new Error("Xóa hàng loạt sản phẩm thất bại");

      setProducts((prev) => prev.filter((p) => !ids.includes(p._id)));
      return true;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const batchUpdateProducts = async (ids: string[], updates: any) => {
    try {
      const res = await fetch(`${API}/admin/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, updates }),
      });

      if (!res.ok) throw new Error("Cập nhật hàng loạt sản phẩm thất bại");

      const result = await res.json();
      loadProducts(); // Reload all to be safe since it's a batch update
      return result;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Helper functions
  const getProductsByCategory = (category: string) => {
    return products.filter(p => p.category === category);
  };

  const getProductsWithDiscount = () => {
    return products.filter(p => p.discount > 0);
  };

  const getBestSellingProducts = () => {
    return [...products].sort((a, b) => (b.sold || 0) - (a.sold || 0));
  };

  return {
    products,
    loading,
    error,
    createProduct,
    updateProduct,
    deleteProduct,
    batchDeleteProducts,
    batchUpdateProducts,
    loadProducts,
    getProductsByCategory,
    getProductsWithDiscount,
    getBestSellingProducts,
  };
}