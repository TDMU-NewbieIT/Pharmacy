"use client";

import React from "react";
import Image from "next/image";

interface GlobalLoaderProps {
    fullScreen?: boolean;
}

const GlobalLoader: React.FC<GlobalLoaderProps> = ({ fullScreen = false }) => {
    const containerClass = fullScreen
        ? "fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm"
        : "flex items-center justify-center min-h-[200px] w-full";

    return (
        <div className={containerClass}>
            <div className="relative flex items-center justify-center">
                {/* Spinning Ring */}
                <div className="absolute h-24 w-24 animate-spin rounded-full border-4 border-gray-200 border-t-green-600"></div>

                {/* Static Logo */}
                <div className="relative h-16 w-16 overflow-hidden rounded-full bg-white shadow-sm">
                    <Image
                        src="/images/logo.jpg"
                        alt="Benzen Pharmacy Logo"
                        fill
                        className="object-contain p-1"
                        onError={(e) => {
                            // Fallback if logo fails
                            const target = e.target as HTMLImageElement;
                            target.src = "https://via.placeholder.com/64?text=B";
                        }}
                    />
                </div>
            </div>
        </div>
    );
};

export default GlobalLoader;
