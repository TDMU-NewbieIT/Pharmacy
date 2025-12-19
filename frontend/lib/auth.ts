// frontend/lib/auth.ts

import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// 1. Xác thực và Khẳng định kiểu cho biến môi trường
// Đảm bảo rằng các biến này tồn tại trước khi chạy ứng dụng
if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.NEXTAUTH_SECRET) {
  throw new Error("Missing mandatory environment variables for NextAuth. Check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and NEXTAUTH_SECRET.");
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      // 2. Khẳng định kiểu (as string) cho TypeScript
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
  ],
  // 3. Khẳng định kiểu (as string) cho Secret
  secret: process.env.NEXTAUTH_SECRET as string,
  
  // Tùy chọn: Thêm callbacks để quản lý user ID hoặc role
  callbacks: {
    // Nếu bạn muốn thêm ID từ database vào session/token:
    // async jwt({ token, user }) {
    //   if (user) {
    //     token.id = user.id;
    //   }
    //   return token;
    // },
    // async session({ session, token }) {
    //   if (session.user) {
    //     session.user.id = token.id;
    //   }
    //   return session;
    // },
  }
};