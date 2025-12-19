"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LoadingLogoProps {
    isLoading: boolean;
    fullScreen?: boolean;
}

export default function LoadingLogo({ isLoading, fullScreen = true }: LoadingLogoProps) {
    return (
        <AnimatePresence>
            {isLoading && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className={`${fullScreen
                            ? "fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center"
                            : "w-full h-full flex flex-col items-center justify-center min-h-[400px]"
                        }`}
                >
                    <div className="relative flex flex-col items-center">
                        {/* Logo container with pulse and scale effect */}
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{
                                scale: [0.8, 1.1, 1],
                                opacity: 1
                            }}
                            transition={{
                                duration: 1.5,
                                repeat: Infinity,
                                repeatType: "reverse",
                                ease: "easeInOut"
                            }}
                            className="relative w-32 h-32 md:w-48 md:h-48"
                        >
                            <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-3xl animate-pulse" />
                            <img
                                src="/images/logo.jpg"
                                alt="Benzen Logo"
                                className="w-full h-full object-contain relative z-10 rounded-full shadow-2xl border-4 border-white"
                            />
                        </motion.div>

                        {/* Premium Loading Text */}
                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.5, duration: 0.8 }}
                            className="mt-8 text-center"
                        >
                            <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tighter uppercase italic">
                                Benzen <span className="text-emerald-600">Pharmacy</span>
                            </h2>
                            <div className="mt-4 flex items-center justify-center gap-1">
                                {[0, 1, 2].map((i) => (
                                    <motion.div
                                        key={i}
                                        animate={{
                                            scale: [1, 1.5, 1],
                                            opacity: [0.3, 1, 0.3],
                                        }}
                                        transition={{
                                            duration: 1,
                                            repeat: Infinity,
                                            delay: i * 0.2,
                                        }}
                                        className="w-2 h-2 bg-emerald-500 rounded-full"
                                    />
                                ))}
                            </div>
                            <p className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] font-mono">
                                Loading Experience...
                            </p>
                        </motion.div>

                        {/* Bottom Progress Line */}
                        <motion.div
                            className="absolute bottom-[-60px] w-48 h-[2px] bg-slate-100 rounded-full overflow-hidden"
                            initial={{ width: 0 }}
                            animate={{ width: 192 }}
                            transition={{ duration: 1, delay: 0.3 }}
                        >
                            <motion.div
                                animate={{
                                    x: [-200, 200]
                                }}
                                transition={{
                                    duration: 1.5,
                                    repeat: Infinity,
                                    ease: "easeInOut"
                                }}
                                className="w-1/2 h-full bg-gradient-to-r from-transparent via-emerald-500 to-transparent"
                            />
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
