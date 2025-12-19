"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import useCartCount from "@/hooks/useCartCount";

// Định nghĩa interface cho dữ liệu gửi đi khi đặt lại mật khẩu
export interface ResetPasswordData {
    email?: string;
    phone?: string;
    otp: string;
    newPassword: string;
}

// Định nghĩa interface User đầy đủ hơn (thêm phone, customerID)
export interface User {
    _id: string;
    name: string;
    email: string;
    phone?: string; // Số điện thoại
    customerID?: string; // Mã khách hàng
    role?: string;
    address?: string;
    gender?: string;
    birthDate?: string;
    image?: string;
    code?: string;
    googleId?: string;
    githubId?: string;
}

// --- GLOBAL STATE MANAGEMENT ---
let globalUser: User | null = null;
let globalListeners: ((user: User | null) => void)[] = [];
let unauthorizedListeners: (() => void)[] = [];

export function updateGlobalUser(newUser: User | null) {
    globalUser = newUser;
    globalListeners.forEach((listener) => listener(globalUser));
}

export function onUnauthorized(callback: () => void) {
    unauthorizedListeners.push(callback);
}

function triggerUnauthorized() {
    unauthorizedListeners.forEach((cb) => cb());
}

// --- HOOK useAuth ---

export default function useAuth() {
    const [backendUser, setBackendUser] = useState<User | null>(globalUser);
    const [loading, setLoading] = useState<boolean>(true);
    const { data: session } = useSession();
    const { fetchCartCount, setCartCount } = useCartCount();
    const API_URL = "http://localhost:5000/api/users";

    // Merge next-auth session with backend user. Prioritize backendUser (fresh from MongoDB)
    const user = backendUser || (session?.user as User | null);
    const isAuthenticated = !!user;

    useEffect(() => {
        globalListeners.push(setBackendUser);
        return () => {
            globalListeners = globalListeners.filter((l) => l !== setBackendUser);
        };
    }, []);

    const fetchUser = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/me`, {
                method: "GET",
                credentials: "include",
            });

            if (res.status === 401) {
                updateGlobalUser(null);
                triggerUnauthorized();
                setLoading(false);
                return;
            }

            if (!res.ok) {
                updateGlobalUser(null);
                setLoading(false);
                return;
            }

            const data = await res.json();
            updateGlobalUser(data.user || null); // Cập nhật: data.user
        } catch {
            updateGlobalUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    // --- 1. LOGIN ---

    const login = async (email: string, password: string) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();
            setLoading(false);

            if (!res.ok)
                return {
                    success: false,
                    message: data.message || "Sai email/mật khẩu",
                };

            updateGlobalUser(data.user);
            fetchCartCount();
            return { success: true, user: data.user };
        } catch (err: any) {
            setLoading(false);
            return { success: false, message: err.message || "Lỗi đăng nhập" };
        }
    };

    // --- 2. REGISTER ---

    const register = async (name: string, email: string, password: string) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ name, email, password }),
            });

            const data = await res.json();
            setLoading(false);

            if (!res.ok)
                return { success: false, message: data.message || "Đăng ký thất bại" };

            updateGlobalUser(data.user);
            fetchCartCount();
            return { success: true, user: data.user };
        } catch (err: any) {
            setLoading(false);
            return { success: false, message: err.message || "Lỗi server" };
        }
    };

    // --- 3. LOGOUT ---

    const logout = async () => {
        setLoading(true);
        try {
            await fetch(`${API_URL}/logout`, {
                method: "POST",
                credentials: "include",
            });
            updateGlobalUser(null);
            setCartCount(0);
            setLoading(false);
            window.location.reload();
            return { success: true };
        } catch (err: any) {
            setLoading(false);
            return { success: false, message: err.message || "Lỗi đăng xuất" };
        }
    };

    // --- 4. FORGOT PASSWORD (Gửi OTP) ---
    // Cập nhật: Nhận inputID và methodType, gửi đúng dữ liệu tới backend.
    const forgot = async (inputID: string, methodType: "email" | "sms") => {
        setLoading(true);

        // Chuẩn bị body request: chỉ chứa email hoặc phone
        const requestBody = methodType === "email"
            ? { email: inputID, method: methodType }
            : { phone: inputID, method: methodType };

        try {
            const res = await fetch(`${API_URL}/forgot`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody),
            });

            const data = await res.json();
            setLoading(false);

            if (!res.ok)
                return {
                    success: false,
                    message: data.message || "Gửi yêu cầu thất bại",
                };

            return { success: true, message: data.message };

        } catch (err: any) {
            setLoading(false);
            return { success: false, message: err.message || "Lỗi server" };
        }
    };

    // --- 5. RESET PASSWORD (Xác nhận OTP & Đặt lại) ---

    const resetPassword = async (data: ResetPasswordData) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            const result = await res.json();
            setLoading(false);

            if (!res.ok) {
                return {
                    success: false,
                    message: result.message || "Đặt lại mật khẩu thất bại.",
                };
            }

            return { success: true, message: result.message };

        } catch (error: any) {
            setLoading(false);
            console.error("Reset Password Error:", error);
            return {
                success: false,
                message: error.message || "Lỗi kết nối server khi đặt lại mật khẩu.",
            };
        }
    };

    const loginWithOAuth = useCallback(
        async (token: string) => {
            setLoading(true);
            try {
                const res = await fetch("http://localhost:5000/api/users/oauth-login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ token }),
                    credentials: "include",
                });

                const data = await res.json();
                setLoading(false);

                if (!res.ok) {
                    return {
                        success: false,
                        message: data.message || "Lỗi đồng bộ OAuth",
                    };
                }

                updateGlobalUser(data.user);
                fetchCartCount();
                return { success: true, user: data.user };
            } catch (err: any) {
                setLoading(false);
                return { success: false, message: err.message || "Lỗi server OAuth" };
            }
        },
        [fetchCartCount]
    );

    // --- 6. UPDATE PROFILE ---
    const updateProfile = async (data: Partial<User>) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/me`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(data),
            });

            const result = await res.json();
            setLoading(false);

            if (!res.ok) {
                return { success: false, message: result.message || "Cập nhật thất bại" };
            }

            updateGlobalUser(result.user);
            return { success: true, user: result.user, message: result.message };
        } catch (error: any) {
            setLoading(false);
            return { success: false, message: error.message || "Lỗi cập nhật" };
        }
    };

    // --- 7. CHANGE PASSWORD ---
    const changePassword = async (currentPassword: string, newPassword: string) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/update-password`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ currentPassword, newPassword }),
            });

            const result = await res.json();
            setLoading(false);

            if (!res.ok) {
                return { success: false, message: result.message || "Đổi mật khẩu thất bại" };
            }

            return { success: true, message: result.message };
        } catch (error: any) {
            setLoading(false);
            return { success: false, message: error.message || "Lỗi thay đổi mật khẩu" };
        }
    };

    // --- 8. UPDATE AVATAR ---
    const updateAvatar = async (file: File) => {
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append("avatar", file);

            const res = await fetch(`${API_URL}/me/avatar`, {
                method: "PUT",
                // Browser automatically sets Content-Type for FormData
                credentials: "include",
                body: formData,
            });

            const result = await res.json();
            setLoading(false);

            if (!res.ok) {
                return { success: false, message: result.message || "Cập nhật ảnh thất bại" };
            }

            updateGlobalUser(result.user);
            return { success: true, user: result.user, message: result.message };
        } catch (error: any) {
            setLoading(false);
            return { success: false, message: error.message || "Lỗi upload ảnh" };
        }
    };

    return {
        user,
        isAuthenticated,
        loading,
        login,
        register,
        logout,
        fetchUser,
        forgot,
        resetPassword,
        onUnauthorized,
        loginWithOAuth,
        updateProfile,
        changePassword,
        updateAvatar
    };
}