"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { useSession, signOut, signIn } from "next-auth/react";
import { DefaultSession } from "next-auth";

interface AuthUser {
  _id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  googleId?: string | null;
  role?: string | null;
}

interface LoginResult {
  success: boolean;
  message: string;
  user: AuthUser | null;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<LoginResult>;
  logout: () => void;
  signInWithGoogle: () => void;
}

interface AuthProviderProps {
  children: ReactNode;
}
interface Session {
  user: {
    _id: string;
    role: string;
  } & DefaultSession["user"];
}

const loginStub = async (
  email: string,
  password: string
): Promise<LoginResult> => {
  return { success: false, message: "Auth context chưa sẵn sàng.", user: null };
};
const registerStub = async (
  name: string,
  email: string,
  password: string
): Promise<LoginResult> => {
  return { success: false, message: "Auth context chưa sẵn sàng.", user: null };
};
const logoutStub = (): void => {};
const signInWithGoogleStub = (): void => {};

const defaultAuthContextValue: AuthContextType = {
  user: null,
  isAuthenticated: false,
  loading: false,
  login: loginStub,
  register: registerStub,
  logout: logoutStub,
  signInWithGoogle: signInWithGoogleStub,
};

const AuthContext = createContext<AuthContextType>(defaultAuthContextValue);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const { data: session, status } = useSession();
  const isLoadingSession = status === "loading";
  const [loadingCustom, setLoadingCustom] = useState(false);
  const isAuthenticated: boolean = status === "authenticated";
  const user: AuthUser | null = session?.user
    ? (session.user as AuthUser)
    : null;
  const API_URL = "http://localhost:5000/api/users";
  const loading = isLoadingSession || loadingCustom;

  const login = async (
    email: string,
    password: string
  ): Promise<LoginResult> => {
    setLoadingCustom(true);
    let result: LoginResult = {
      success: false,
      message: "Lỗi không xác định",
      user: null,
    };

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        result.message = data.message || "Sai email/mật khẩu";
        return result;
      }

      result.success = true;
      result.message = "Đăng nhập thành công";
      result.user = data.user as AuthUser;
    } catch (error: any) {
      console.error("Lỗi đăng nhập custom:", error);
      result.message = error.message || "Đã xảy ra lỗi hệ thống.";
    } finally {
      setLoadingCustom(false);
    }
    return result;
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<LoginResult> => {
    setLoadingCustom(true);
    let result: LoginResult = {
      success: false,
      message: "Lỗi không xác định",
      user: null,
    };

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        result.message = data.message || "Đăng ký thất bại";
        return result;
      }

      result.success = true;
      result.message = "Đăng ký thành công";
      result.user = data.user as AuthUser;
    } catch (error: any) {
      console.error("Lỗi đăng ký custom:", error);
      result.message = error.message || "Lỗi server";
    } finally {
      setLoadingCustom(false);
    }
    return result;
  };

  const logout = (): void => {
    fetch(`${API_URL}/logout`, {
      method: "POST",
      credentials: "include",
    }).finally(() => {
      signOut({ callbackUrl: "/" });
    });
  };

  const signInWithGoogle = (): void => {
    signIn("google", { callbackUrl: "/" });
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout,
    signInWithGoogle,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default useAuth;
