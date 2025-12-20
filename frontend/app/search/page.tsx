"use client";

import React, { useEffect, useState, useCallback, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FaSearch,
  FaFilter,
  FaTimes,
  FaStar,
  FaTag,
  FaTruck,
  FaCheck,
  FaSortAmountDown,
  FaShoppingCart,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaHeart,
  FaFire
} from "react-icons/fa";
import {
  MdCategory,
  MdPriceCheck,
  MdOutlineDiscount,
  MdInventory,
  MdGridView,
  MdViewList
} from "react-icons/md";
import { SlMagnifier } from "react-icons/sl";

interface ProductImage {
  url: string;
  alt?: string;
}

interface Product {
  _id: string;
  name: string;
  desc: string;
  price: number;
  image: string | string[];
  unit: string;
  discount: number;
  category?: string;
  brand?: string;
  rating?: number;
  stock?: number;
  sold?: number;
  createdAt?: string;
}

interface FilterState {
  categories: string[];
  priceRange: { min: number; max: number };
  brands: string[];
  discount: boolean;
  inStock: boolean;
  freeShipping: boolean;
  rating: number;
  sortBy: string;
  viewMode: 'grid' | 'list';
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const query = searchParams.get("q") || "";
  const categoryParam = searchParams.get("category") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [filter, setFilter] = useState<FilterState>({
    categories: categoryParam ? [categoryParam] : [],
    priceRange: { min: 0, max: 10000000 },
    brands: [],
    discount: false,
    inStock: false,
    freeShipping: false,
    rating: 0,
    sortBy: "relevance",
    viewMode: 'grid'
  });

  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [priceInput, setPriceInput] = useState({ min: "0", max: "10000000" });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(12);
  const [searchInput, setSearchInput] = useState(query);

  const API_BASE_URL = "http://localhost:5000";
  const filtersRef = useRef<HTMLDivElement>(null);

  // Hàm xử lý URL ảnh
  const processImageUrl = (url: string): string => {
    if (!url || url.trim() === '') {
      return "/images/default-product.png";
    }

    // URL đầy đủ
    if (url.startsWith('http')) {
      return url;
    }

    // Base64 image
    if (url.startsWith('data:image')) {
      return url;
    }

    // Đường dẫn tương đối
    if (url.startsWith('/')) {
      return `${API_BASE_URL}${url}`;
    }

    // Tên file
    return `${API_BASE_URL}/uploads/${url}`;
  };

  // Hàm lấy URL ảnh an toàn
  const getSafeImageUrl = (image: string | string[]): string => {
    if (!image) {
      return "/images/default-product.png";
    }

    // Nếu là mảng
    if (Array.isArray(image)) {
      if (image.length === 0) {
        return "/images/default-product.png";
      }

      const firstImage = image[0];

      // Nếu phần tử đầu là string
      if (typeof firstImage === 'string') {
        return processImageUrl(firstImage);
      }

      // Nếu phần tử đầu là object có url
      if (typeof firstImage === 'object' && firstImage) {
        return processImageUrl(firstImage);
      }

      return "/images/default-product.png";
    }

    // Nếu là string
    if (typeof image === 'string') {
      return processImageUrl(image);
    }

    return "/images/default-product.png";
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      let url = `${API_BASE_URL}/api/products`;
      const params = new URLSearchParams();

      if (query) {
        params.append('q', query);
      }

      if (filter.categories.length > 0) {
        params.append('category', filter.categories[0]);
      }

      const queryString = params.toString();
      const fullUrl = queryString ? `${url}?${queryString}` : url;

      console.log("Fetching from:", fullUrl);

      const res = await fetch(fullUrl, {
        cache: "no-store",
        headers: {
          "Accept": "application/json",
        },
      });

      if (res.ok) {
        const data = await res.json();

        let productsData: Product[] = [];

        if (Array.isArray(data)) {
          productsData = data;
        } else if (data.products && Array.isArray(data.products)) {
          productsData = data.products;
        } else if (data.data && Array.isArray(data.data)) {
          productsData = data.data;
        } else {
          console.warn("Unexpected API response format:", data);
          productsData = [];
        }

        console.log("Products data received:", productsData.length, "items");

        // Debug thông tin ảnh
        if (productsData.length > 0) {
          console.log("First product:", {
            name: productsData[0].name,
            image: productsData[0].image,
            processedImage: getSafeImageUrl(productsData[0].image)
          });
        }

        const formattedProducts = productsData.map((product: Product) => {
          return {
            ...product,
            image: getSafeImageUrl(product.image),
            category: product.category || "Khác",
            brand: product.brand || "Không rõ",
            rating: product.rating || Math.random() * 2 + 3,
            stock: product.stock || Math.random() > 0.2 ? 100 : 0,
            sold: product.sold || Math.floor(Math.random() * 500)
          };
        });

        setProducts(formattedProducts);

        const categories = Array.from(new Set(
          formattedProducts.map(p => p.category).filter(Boolean)
        )) as string[];

        const brands = Array.from(new Set(
          formattedProducts.map(p => p.brand).filter(Boolean)
        )) as string[];

        setAvailableCategories(categories);
        setAvailableBrands(brands);

        if (formattedProducts.length > 0) {
          const prices = formattedProducts.map(p => p.price);
          const minPrice = Math.min(...prices);
          const maxPrice = Math.max(...prices);
          setFilter(prev => ({
            ...prev,
            priceRange: {
              min: Math.max(0, minPrice - 10000),
              max: maxPrice + 10000
            }
          }));
          setPriceInput({
            min: Math.max(0, minPrice - 10000).toString(),
            max: (maxPrice + 10000).toString()
          });
        }

      } else {
        const errorText = await res.text();
        console.error("Failed to fetch products:", errorText);
        setProducts([]);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  }, [query, filter.categories]);

  const applyFilters = useCallback(() => {
    let result = [...products];

    if (query && products.length > 0) {
      const lowerQuery = query.toLowerCase();
      result = result.filter(product =>
        product.name.toLowerCase().includes(lowerQuery) ||
        product.desc?.toLowerCase().includes(lowerQuery) ||
        product.category?.toLowerCase().includes(lowerQuery) ||
        product.brand?.toLowerCase().includes(lowerQuery)
      );
    }

    if (filter.categories.length > 0) {
      result = result.filter(product =>
        product.category && filter.categories.includes(product.category)
      );
    }

    result = result.filter(product =>
      product.price >= filter.priceRange.min &&
      product.price <= filter.priceRange.max
    );

    if (filter.brands.length > 0) {
      result = result.filter(product =>
        product.brand && filter.brands.includes(product.brand)
      );
    }

    if (filter.discount) {
      result = result.filter(product => product.discount > 0);
    }

    if (filter.inStock) {
      result = result.filter(product => product.stock && product.stock > 0);
    }

    if (filter.freeShipping) {
      result = result.filter(product => product.price > 300000);
    }

    if (filter.rating > 0) {
      result = result.filter(product =>
        product.rating && product.rating >= filter.rating
      );
    }

    switch (filter.sortBy) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "name-asc":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "rating":
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "discount":
        result.sort((a, b) => b.discount - a.discount);
        break;
      case "sold":
        result.sort((a, b) => (b.sold || 0) - (a.sold || 0));
        break;
      case "newest":
        result.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        break;
      default:
        break;
    }

    setFilteredProducts(result);
    setCurrentPage(1);
  }, [products, query, filter]);

  const handleFilterChange = (key: keyof FilterState, value: any) => {
    setFilter(prev => ({ ...prev, [key]: value }));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchInput.trim())}`);
    } else {
      router.push("/search");
    }
  };

  const clearFilters = () => {
    setFilter({
      categories: [],
      priceRange: { min: 0, max: 10000000 },
      brands: [],
      discount: false,
      inStock: false,
      freeShipping: false,
      rating: 0,
      sortBy: "relevance",
      viewMode: 'grid'
    });
    setPriceInput({ min: "0", max: "10000000" });
  };

  const handlePriceInput = (type: 'min' | 'max', value: string) => {
    const numValue = parseInt(value) || 0;
    setPriceInput(prev => ({ ...prev, [type]: value }));

    if (type === 'min') {
      handleFilterChange('priceRange', { ...filter.priceRange, min: numValue });
    } else {
      handleFilterChange('priceRange', { ...filter.priceRange, max: numValue });
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const hasActiveFilters =
    filter.categories.length > 0 ||
    filter.brands.length > 0 ||
    filter.discount ||
    filter.inStock ||
    filter.freeShipping ||
    filter.rating > 0 ||
    filter.priceRange.min > 0 ||
    filter.priceRange.max < 10000000 ||
    filter.sortBy !== 'relevance';

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filtersRef.current && !filtersRef.current.contains(event.target as Node)) {
        setShowMobileFilters(false);
      }
    };

    if (showMobileFilters) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showMobileFilters]);

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
          <FaStar
            key={i}
            className={`${i < Math.floor(rating) ? 'text-yellow-400' : 'text-gray-300'} text-sm`}
          />
        ))}
        <span className="ml-1 text-xs text-gray-500">({rating.toFixed(1)})</span>
      </div>
    );
  };

  // Xử lý lỗi ảnh
  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>, productName: string) => {
    const target = e.target as HTMLImageElement;
    console.log(`Failed to load image for product: ${productName}`);
    console.log(`Current src: ${target.src}`);
    target.src = "/images/default-product.png";
    target.onerror = null;
  };

  // Xử lý thêm vào giỏ hàng
  const handleAddToCart = async (product: Product, e: React.MouseEvent) => {
    e.stopPropagation(); // Ngăn click vào sản phẩm
    e.preventDefault(); // Ngăn chuyển trang

    try {
      const productId = typeof product._id === 'string' ? product._id : String(product._id);

      const res = await fetch(`${API_BASE_URL}/api/cart/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          productId: productId,
          quantity: 1
        }),
      });

      if (res.ok) {
        alert("Đã thêm vào giỏ hàng!");
      } else {
        alert("Vui lòng đăng nhập để thêm vào giỏ hàng");
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      alert("Có lỗi xảy ra!");
    }
  };

  // Hàm chuyển đến trang chi tiết sản phẩm
  const goToProductDetail = (productId: string) => {
    router.push(`/products/${productId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="bg-white shadow-lg">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4 text-center">
              {query ? `Kết quả tìm kiếm cho "${query}"` : "Khám phá sản phẩm"}
            </h1>

            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Nhập tên thuốc, thực phẩm chức năng, mỹ phẩm..."
                className="w-full px-6 py-4 pl-14 text-lg border-2 border-green-500 rounded-2xl focus:outline-none focus:ring-4 focus:ring-green-200 focus:border-green-600 shadow-lg"
                autoFocus
              />
              <div className="absolute left-5 top-1/2 transform -translate-y-1/2 text-green-600">
                <FaSearch size={24} />
              </div>
              <button
                type="submit"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg flex items-center gap-2"
              >
                <SlMagnifier size={20} />
                <span className="font-semibold">Tìm kiếm</span>
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-2 justify-center">
              {['Vitamin C', 'Thuốc cảm', 'Kem dưỡng da', 'Thực phẩm bổ sung', 'Thuốc kháng sinh'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => router.push(`/search?q=${encodeURIComponent(tag)}`)}
                  className="px-4 py-2 bg-gray-100 hover:bg-green-100 text-gray-700 hover:text-green-700 rounded-full text-sm transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="lg:w-1/4">
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-24 border border-gray-100">
              <div className="flex items-center justify-between mb-6 pb-4 border-b">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <FaFilter className="text-green-600" />
                  Bộ lọc
                </h2>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1 font-medium"
                  >
                    <FaTimes />
                    Xóa tất cả
                  </button>
                )}
              </div>

              <div className="mb-6">
                <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <FaSortAmountDown className="text-green-500" />
                  Sắp xếp theo
                </h3>
                <select
                  value={filter.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-300 focus:border-green-500 bg-white"
                >
                  <option value="relevance">Liên quan nhất</option>
                  <option value="newest">Mới nhất</option>
                  <option value="price-asc">Giá: Thấp → Cao</option>
                  <option value="price-desc">Giá: Cao → Thấp</option>
                  <option value="name-asc">Tên: A → Z</option>
                  <option value="name-desc">Tên: Z → A</option>
                  <option value="rating">Đánh giá cao nhất</option>
                  <option value="discount">Khuyến mãi tốt nhất</option>
                  <option value="sold">Bán chạy nhất</option>
                </select>
              </div>

              {availableCategories.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <MdCategory className="text-green-500" />
                    Danh mục
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {availableCategories.map(cat => (
                      <button
                        key={cat}
                        onClick={() => {
                          const newCategories = filter.categories.includes(cat)
                            ? filter.categories.filter(c => c !== cat)
                            : [...filter.categories, cat];
                          handleFilterChange('categories', newCategories);
                        }}
                        className={`flex items-center justify-between w-full px-4 py-3 rounded-xl text-left transition-all ${filter.categories.includes(cat)
                          ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 text-green-700 font-semibold'
                          : 'hover:bg-gray-50 border border-gray-200'
                          }`}
                      >
                        <span>{cat}</span>
                        {filter.categories.includes(cat) && (
                          <FaCheck className="text-green-600" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-6">
                <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <MdPriceCheck className="text-green-500" />
                  Khoảng giá
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <input
                        type="number"
                        value={priceInput.min}
                        onChange={(e) => handlePriceInput('min', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-300"
                        placeholder="Từ"
                      />
                    </div>
                    <span className="text-gray-400">-</span>
                    <div className="flex-1">
                      <input
                        type="number"
                        value={priceInput.max}
                        onChange={(e) => handlePriceInput('max', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-300"
                        placeholder="Đến"
                      />
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="inline-block bg-green-50 text-green-700 px-4 py-2 rounded-lg font-medium">
                      {filter.priceRange.min.toLocaleString()}₫ - {filter.priceRange.max.toLocaleString()}₫
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-gray-700">Tính năng</h3>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={filter.discount}
                    onChange={(e) => handleFilterChange('discount', e.target.checked)}
                    className="w-5 h-5 text-green-600 rounded-lg focus:ring-green-500"
                  />
                  <div className="flex items-center gap-2">
                    <MdOutlineDiscount className="text-red-500 text-xl" />
                    <div>
                      <p className="font-medium">Có khuyến mãi</p>
                      <p className="text-sm text-gray-500">Giảm giá đặc biệt</p>
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={filter.inStock}
                    onChange={(e) => handleFilterChange('inStock', e.target.checked)}
                    className="w-5 h-5 text-green-600 rounded-lg focus:ring-green-500"
                  />
                  <div className="flex items-center gap-2">
                    <MdInventory className="text-blue-500 text-xl" />
                    <div>
                      <p className="font-medium">Còn hàng</p>
                      <p className="text-sm text-gray-500">Giao hàng ngay</p>
                    </div>
                  </div>
                </label>
              </div>

              <div className="mt-6 pt-6 border-t">
                <h3 className="font-semibold text-gray-700 mb-3">Đánh giá</h3>
                <div className="space-y-2">
                  {[4, 3, 2, 1].map(rating => (
                    <button
                      key={rating}
                      onClick={() => handleFilterChange('rating', filter.rating === rating ? 0 : rating)}
                      className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${filter.rating === rating
                        ? 'bg-yellow-50 border-2 border-yellow-200'
                        : 'hover:bg-gray-50 border border-gray-200'
                        }`}
                    >
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <FaStar
                            key={i}
                            className={`${i < rating ? 'text-yellow-400' : 'text-gray-300'} text-lg`}
                          />
                        ))}
                      </div>
                      <span className={`font-medium ${filter.rating === rating ? 'text-yellow-700' : 'text-gray-600'}`}>
                        {rating} sao trở lên
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:w-3/4">
            <div className="bg-white rounded-2xl shadow-xl p-6 mb-6 border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-2xl font-bold text-gray-800">
                      {query ? `"${query}"` : "Tất cả sản phẩm"}
                    </h2>
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-semibold">
                      {filteredProducts.length} sản phẩm
                    </span>
                  </div>

                  {hasActiveFilters && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {filter.categories.map(cat => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm"
                        >
                          {cat}
                          <button
                            onClick={() => {
                              const newCategories = filter.categories.filter(c => c !== cat);
                              handleFilterChange('categories', newCategories);
                            }}
                            className="hover:text-green-900"
                          >
                            <FaTimes size={10} />
                          </button>
                        </span>
                      ))}
                      {filter.discount && (
                        <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm">
                          Khuyến mãi
                          <button
                            onClick={() => handleFilterChange('discount', false)}
                            className="hover:text-red-900"
                          >
                            <FaTimes size={10} />
                          </button>
                        </span>
                      )}
                      {filter.rating > 0 && (
                        <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm">
                          {filter.rating}+ sao
                          <button
                            onClick={() => handleFilterChange('rating', 0)}
                            className="hover:text-yellow-900"
                          >
                            <FaTimes size={10} />
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex border border-gray-300 rounded-xl overflow-hidden">
                    <button
                      onClick={() => handleFilterChange('viewMode', 'grid')}
                      className={`p-3 ${filter.viewMode === 'grid' ? 'bg-green-600 text-white' : 'bg-white text-gray-600'}`}
                    >
                      <MdGridView size={20} />
                    </button>
                    <button
                      onClick={() => handleFilterChange('viewMode', 'list')}
                      className={`p-3 ${filter.viewMode === 'list' ? 'bg-green-600 text-white' : 'bg-white text-gray-600'}`}
                    >
                      <MdViewList size={20} />
                    </button>
                  </div>

                  <button
                    onClick={() => setShowMobileFilters(true)}
                    className="lg:hidden flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl hover:bg-green-700 transition-colors"
                  >
                    <FaFilter />
                    <span>Lọc</span>
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className={`grid ${filter.viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'} gap-6`}>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl shadow-lg p-6 animate-pulse">
                    <div className="h-48 bg-gray-200 rounded-xl mb-4"></div>
                    <div className="h-6 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <>
                <div className={`${filter.viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid grid-cols-1'} gap-6`}>
                  {currentItems.map(product => (
                    <Link
                      key={product._id}
                      href={`/products/${product._id}`}
                      className={`bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 group block ${filter.viewMode === 'list' ? 'flex' : ''
                        } hover:no-underline`}
                    >
                      <div className={`relative ${filter.viewMode === 'list' ? 'w-1/3' : 'w-full h-56'} overflow-hidden bg-gray-50`}>
                        <div className="absolute top-4 left-4 z-10">
                          {product.discount > 0 && (
                            <span className="bg-gradient-to-r from-red-500 to-red-600 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
                              -{product.discount}%
                            </span>
                          )}
                        </div>

                        <div className="absolute top-4 right-4 z-10">
                          <button
                            className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-colors shadow-lg"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              // Xử lý yêu thích sản phẩm
                            }}
                          >
                            <FaHeart className="text-gray-400 group-hover:text-red-500" />
                          </button>
                        </div>

                        <img
                          src={product.image as string}
                          alt={product.name}
                          className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-500"
                          onError={(e) => handleImageError(e, product.name)}
                          loading="lazy"
                        />

                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300"></div>
                      </div>

                      <div className={`p-5 ${filter.viewMode === 'list' ? 'w-2/3' : ''}`}>
                        <div className="mb-3">
                          <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                            {product.category}
                          </span>
                          {product.rating ? renderStars(product.rating) : (
                            <div className="text-xs text-gray-400 mt-1">Chưa có đánh giá</div>
                          )}
                        </div>

                        <h3 className="font-bold text-gray-800 text-lg mb-2 line-clamp-2 group-hover:text-green-600 transition-colors">
                          {product.name}
                        </h3>

                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                          {product.desc}
                        </p>

                        <div className="flex items-center justify-between mb-4">
                          <div>
                            {product.discount > 0 ? (
                              <div className="flex items-baseline gap-2">
                                <span className="text-gray-400 line-through text-sm">
                                  {Math.round(product.price * (100 + product.discount) / 100).toLocaleString()}₫
                                </span>
                                <span className="text-2xl font-bold text-green-600">
                                  {product.price.toLocaleString()}₫
                                </span>
                              </div>
                            ) : (
                              <span className="text-2xl font-bold text-green-600">
                                {product.price.toLocaleString()}₫
                              </span>
                            )}
                            <p className="text-xs text-gray-500">{product.unit}</p>
                          </div>

                          <div className="text-right">
                            {product.brand && product.brand !== "Không rõ" && (
                              <p className="text-sm text-gray-500">{product.brand}</p>
                            )}
                            {product.sold && product.sold > 0 && (
                              <p className="text-xs text-gray-400">
                                <FaFire className="inline text-orange-500 mr-1" />
                                Đã bán {product.sold.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={(e) => handleAddToCart(product, e)}
                            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all flex items-center justify-center gap-2 font-semibold"
                          >
                            <FaShoppingCart />
                            Thêm giỏ hàng
                          </button>
                          <div
                            className="w-12 h-12 border border-green-500 text-green-600 rounded-xl hover:bg-green-50 flex items-center justify-center transition-colors cursor-pointer"
                            onClick={(e) => {
                              e.preventDefault();
                              goToProductDetail(product._id);
                            }}
                          >
                            <FaEye />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 flex justify-center">
                    <nav className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FaChevronLeft />
                      </button>

                      {[...Array(Math.min(5, totalPages))].map((_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-10 h-10 flex items-center justify-center rounded-lg font-medium ${currentPage === pageNum
                              ? 'bg-green-600 text-white'
                              : 'border border-gray-300 hover:bg-gray-50'
                              }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FaChevronRight />
                      </button>
                    </nav>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
                <div className="text-6xl mb-6 text-gray-300">🔍</div>
                <h3 className="text-2xl font-bold text-gray-700 mb-3">
                  Không tìm thấy sản phẩm
                </h3>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">
                  {query
                    ? `Không có sản phẩm nào phù hợp với "${query}"`
                    : "Không có sản phẩm nào trong hệ thống"
                  }
                </p>
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={clearFilters}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all font-semibold"
                  >
                    Xóa bộ lọc
                  </button>
                  <button
                    onClick={() => router.push("/products")}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Xem tất cả sản phẩm
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {showMobileFilters && (
        <div className="fixed inset-0 bg-black/50 z-50 lg:hidden flex items-end">
          <div
            ref={filtersRef}
            className="bg-white rounded-t-3xl w-full max-h-[80vh] overflow-y-auto animate-slide-up"
          >
            <div className="sticky top-0 bg-white border-b p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-800">Bộ lọc</h3>
                <button
                  onClick={() => setShowMobileFilters(false)}
                  className="p-2 text-gray-500 hover:text-gray-700"
                >
                  <FaTimes size={24} />
                </button>
              </div>
            </div>

            {/* Mobile filter content - Simplified */}
            <div className="p-4 space-y-6">
              {/* Sort */}
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Sắp xếp</h4>
                <select
                  value={filter.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="relevance">Liên quan nhất</option>
                  <option value="price-asc">Giá thấp đến cao</option>
                  <option value="price-desc">Giá cao đến thấp</option>
                  <option value="newest">Mới nhất</option>
                </select>
              </div>

              {/* Categories */}
              {availableCategories.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Danh mục</h4>
                  <div className="space-y-2">
                    {availableCategories.map(cat => (
                      <label key={cat} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={filter.categories.includes(cat)}
                          onChange={(e) => {
                            const newCategories = e.target.checked
                              ? [...filter.categories, cat]
                              : filter.categories.filter(c => c !== cat);
                            handleFilterChange('categories', newCategories);
                          }}
                          className="w-4 h-4 text-green-600"
                        />
                        <span>{cat}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick filters */}
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">Tính năng</h4>
                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={filter.discount}
                      onChange={(e) => handleFilterChange('discount', e.target.checked)}
                      className="w-4 h-4 text-green-600"
                    />
                    <span>Có khuyến mãi</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={filter.inStock}
                      onChange={(e) => handleFilterChange('inStock', e.target.checked)}
                      className="w-4 h-4 text-green-600"
                    />
                    <span>Còn hàng</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t p-4 mt-6">
              <div className="flex gap-3">
                <button
                  onClick={clearFilters}
                  className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-xl hover:bg-gray-50"
                >
                  Xóa tất cả
                </button>
                <button
                  onClick={() => setShowMobileFilters(false)}
                  className="flex-1 bg-green-600 text-white py-3 rounded-xl hover:bg-green-700 font-semibold"
                >
                  Áp dụng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Đang tải kết quả tìm kiếm...</p>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}