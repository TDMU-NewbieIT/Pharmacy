"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    Send, X, Minimize2, Maximize2, MessageSquare, User,
    Loader2, CheckCircle, AlertCircle, Clock, Paperclip,
    Smile, Bot, HelpCircle
} from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const SOCKET_SERVER_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";

import io from "socket.io-client";
import { motion, AnimatePresence } from "framer-motion";
import useAuth from "@/hooks/useAuth";

interface Message {
    id?: string;
    content: string;
    sender: "user" | "bot";
    timestamp: Date;
    type?: "text" | "image" | "file";
    status?: "sending" | "sent" | "error";
}

interface SupportRequest {
    _id: string;
    customerName: string;
    summary: string;
    status: "new" | "in_progress" | "completed" | "closed";
    assignedTo: string | null;
    createdAt: string;
    updatedAt: string;
}

interface Toast {
    id: number;
    type: 'success' | 'error' | 'info' | 'warning';
    message: string;
}

interface ChatWidgetProps {
    userId?: string;
    customerName?: string;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ userId: propUserId, customerName: propCustomerName }) => {
    const { user, isAuthenticated } = useAuth();

    // State management
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            content: "Xin chào! Tôi có thể giúp gì cho bạn?",
            sender: "bot",
            timestamp: new Date(),
            type: "text"
        }
    ]);
    const [inputMessage, setInputMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [customerName, setCustomerName] = useState("");
    const [showNameInput, setShowNameInput] = useState(true);
    const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
    const [connectionStatus, setConnectionStatus] = useState<"connected" | "disconnected" | "connecting">("connecting");

    // Refs
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const socketRef = useRef<any>(null);

    // Toast notifications
    const [toasts, setToasts] = useState<Toast[]>([]);
    const toastIdRef = useRef(0);

    // Add toast notification
    const addToast = useCallback((type: Toast['type'], message: string) => {
        const id = ++toastIdRef.current;
        const newToast = { id, type, message };
        setToasts(prev => [...prev, newToast]);

        // Auto remove after 5 seconds
        setTimeout(() => {
            setToasts(prev => prev.filter(toast => toast.id !== id));
        }, 5000);

        return id;
    }, []);

    // Remove toast
    const removeToast = useCallback((id: number) => {
        setToasts(prev => prev.filter(toast => toast.id !== id));
    }, []);

    // Scroll to bottom of messages
    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    // Focus input when chat opens
    useEffect(() => {
        if (isOpen && !isMinimized && inputRef.current) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    }, [isOpen, isMinimized]);

    // Auto-scroll when messages change
    // Auto-scroll when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    // Socket connection management
    useEffect(() => {
        // Initialize socket
        if (!socketRef.current) {
            socketRef.current = io(SOCKET_SERVER_URL, {
                transports: ["websocket"],
                autoConnect: true,
                withCredentials: true,
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
            } as any);

            socketRef.current?.on("connect", () => {
                console.log("Socket connected:", socketRef.current?.id);
                setConnectionStatus("connected");
            });

            socketRef.current?.on("disconnect", () => {
                console.log("Socket disconnected");
                setConnectionStatus("disconnected");
            });

            socketRef.current?.on("connect_error", (err: any) => {
                console.error("Socket connection error:", err);
                setConnectionStatus("disconnected");
            });
        }

        // Cleanup
        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, []);

    // Listen for custom open event
    useEffect(() => {
        const handleOpen = () => {
            setIsOpen(true);
            setIsMinimized(false);
        };
        window.addEventListener('open-chat-widget', handleOpen);
        return () => window.removeEventListener('open-chat-widget', handleOpen);
    }, []);


    // Join room & Listen for messages
    useEffect(() => {
        if (!socketRef.current || !activeRequestId) return;

        // Join the request room
        socketRef.current.emit("join_request", activeRequestId);
        console.log("Joined socket room:", activeRequestId);

        // Listen for incoming messages
        const handleReceiveMessage = (data: any) => {
            console.log("Received socket message:", data);

            // Only add if it's from someone else (staff/bot) or if it's our message confirming sent
            // But usually we optimistically add our own.
            // Backend broadcasts to `socket.to(requestId)`, so sender (us) won't receive it back usually.
            // But if we use multiple tabs, helpful.

            // Allow 'bot' or 'staff'
            if (data.type === 'staff' || data.type === 'bot' || data.type === 'sys') {
                setMessages(prev => {
                    // Check duplicate
                    const exists = prev.some(m =>
                        m.content === data.message &&
                        Math.abs(new Date(m.timestamp).getTime() - new Date(data.time).getTime()) < 1000
                    );
                    if (exists) return prev;

                    return [...prev, {
                        content: data.message,
                        sender: 'bot', // Display as bot/staff
                        timestamp: new Date(data.time),
                        type: 'text',
                        status: 'sent'
                    }];
                });
            }
        };

        const handleRequestUpdated = (updatedRequest: any) => {
            console.log("Request updated:", updatedRequest);
            if (updatedRequest.status === 'completed') {
                addToast('info', 'Phiên hỗ trợ đã kết thúc.');
            }
        };

        socketRef.current.on("receive_message", handleReceiveMessage);
        socketRef.current.on("request_updated", handleRequestUpdated);

        return () => {
            socketRef.current?.off("receive_message", handleReceiveMessage);
            socketRef.current?.off("request_updated", handleRequestUpdated);
        };
    }, [activeRequestId, addToast]);

    // Initialize with saved name
    // Initialize from localStorage with 24h expiry
    useEffect(() => {
        const lastActive = localStorage.getItem("chat_last_active");
        const oneDay = 24 * 60 * 60 * 1000;

        if (lastActive && Date.now() - parseInt(lastActive) > oneDay) {
            // Expired: Clear all chat data
            localStorage.removeItem("chat_customer_name");
            localStorage.removeItem("chat_messages");
            localStorage.removeItem("chat_request_id");
            localStorage.removeItem("chat_last_active");
            console.log("Chat session expired locally.");
            return;
        }

        const savedName = localStorage.getItem("chat_customer_name");
        if (user?.name) {
            setCustomerName(user.name);
            setShowNameInput(false);
        } else if (propCustomerName) {
            setCustomerName(propCustomerName);
            setShowNameInput(false);
        } else if (savedName) {
            setCustomerName(savedName);
            setShowNameInput(false);
        }

        const savedRequestId = localStorage.getItem("chat_request_id");
        if (savedRequestId) {
            setActiveRequestId(savedRequestId);
        }

        const savedMessages = localStorage.getItem("chat_messages");
        if (savedMessages) {
            try {
                const parsed = JSON.parse(savedMessages, (key, value) => {
                    if (key === 'timestamp') return new Date(value);
                    return value;
                });
                if (Array.isArray(parsed) && parsed.length > 0) {
                    setMessages(parsed);
                }
            } catch (e) {
                console.error("Failed to parse saved messages", e);
            }
        }
    }, []);

    // Persist to localStorage
    useEffect(() => {
        if (customerName) localStorage.setItem("chat_customer_name", customerName);
        if (activeRequestId) localStorage.setItem("chat_request_id", activeRequestId);

        if (messages.length > 0) {
            localStorage.setItem("chat_messages", JSON.stringify(messages));
        }

        localStorage.setItem("chat_last_active", Date.now().toString());
    }, [messages, customerName, activeRequestId]);

    // Handle name submission
    const handleNameSubmit = useCallback(() => {
        if (customerName.trim()) {
            localStorage.setItem("chat_customer_name", customerName.trim());
            setShowNameInput(false);
            addToast('success', `Xin chào ${customerName}!`);

            // Add welcome message
            let welcomeMsg = `Xin chào ${customerName.trim()}! Tôi có thể giúp gì cho bạn?`;
            if (!isAuthenticated) {
                welcomeMsg += " (Lưu ý: Đăng nhập để lưu lại lịch sử trò chuyện của bạn nhé!)";
            }

            setMessages(prev => [...prev, {
                content: welcomeMsg,
                sender: "bot",
                timestamp: new Date(),
                type: "text"
            }]);
        } else {
            addToast('warning', 'Vui lòng nhập tên của bạn');
        }
    }, [customerName, addToast]);

    // Handle error response from API
    const handleErrorResponse = useCallback(async (response: Response): Promise<void> => {
        // Luôn khởi tạo với thông tin cơ bản
        const errorDetails: any = {
            status: response.status,
            statusText: response.statusText || "Unknown status",
            url: response.url,
            ok: response.ok,
            type: response.type,
            redirected: response.redirected,
            headers: {}
        };

        try {
            // Thêm headers info
            response.headers.forEach((value, key) => {
                errorDetails.headers[key] = value;
            });

            // Kiểm tra nếu response có body
            const reader = response.body?.getReader();
            if (!reader) {
                errorDetails.noBody = true;
                console.error("API Error Response (no body):", errorDetails);

                // Fallback error message
                let userMessage = `Lỗi ${response.status}: ${response.statusText || "Không xác định"}`;
                if (response.status === 0) {
                    userMessage = "Không thể kết nối đến server. Có thể server đang tắt hoặc có lỗi CORS.";
                }
                addToast('error', userMessage);
                return;
            }

            // Đọc response body
            const { value, done } = await reader.read();

            if (done) {
                errorDetails.emptyBody = true;
                console.error("API Error Response (empty body):", errorDetails);
            } else {
                // Chuyển đổi Uint8Array thành string
                const decoder = new TextDecoder();
                const text = decoder.decode(value);

                if (text && text.trim()) {
                    const contentType = response.headers.get("content-type") || "";

                    if (contentType.includes("application/json")) {
                        try {
                            const data = JSON.parse(text);
                            errorDetails.body = data;
                        } catch (parseError) {
                            errorDetails.parseError = String(parseError);
                            errorDetails.rawText = text.substring(0, 500);
                        }
                    } else {
                        errorDetails.rawText = text.substring(0, 500);
                    }
                } else {
                    errorDetails.emptyBody = true;
                }
            }

            // Giải phóng reader
            reader.releaseLock();

        } catch (readError) {
            errorDetails.readError = String(readError);
        }

        // Log với kiểm tra an toàn
        try {
            console.error("API Error Response:", JSON.stringify(errorDetails, null, 2));
        } catch (logError) {
            console.error("API Error Response (simplified):", {
                status: errorDetails.status,
                statusText: errorDetails.statusText,
                url: errorDetails.url
            });
        }

        // User-friendly error messages
        let userMessage = "Đã xảy ra lỗi khi gửi tin nhắn";

        // Sử dụng safe access với fallback
        const errorMessage = errorDetails.body?.message ||
            errorDetails.body?.error ||
            errorDetails.rawText ||
            errorDetails.statusText ||
            `Mã lỗi: ${errorDetails.status}`;

        switch (response.status) {
            case 0:
                userMessage = "Không thể kết nối đến máy chủ. Vui lòng kiểm tra: 1) Server đang chạy, 2) Không bị chặn CORS";
                break;
            case 400:
                userMessage = errorMessage || "Thông tin gửi lên không hợp lệ";
                break;
            case 401:
                userMessage = "Yêu cầu xác thực";
                break;
            case 403:
                userMessage = "Không có quyền truy cập";
                break;
            case 404:
                const endpoint = response.url.split('/').pop();
                userMessage = `Không tìm thấy endpoint: ${endpoint || 'unknown'}`;
                break;
            case 405:
                userMessage = "Phương thức HTTP không được hỗ trợ";
                break;
            case 408:
                userMessage = "Quá thời gian kết nối";
                break;
            case 413:
                userMessage = "Dữ liệu quá lớn";
                break;
            case 415:
                userMessage = "Định dạng không được hỗ trợ";
                break;
            case 422:
                userMessage = "Dữ liệu không hợp lệ";
                break;
            case 429:
                userMessage = "Quá nhiều yêu cầu. Vui lòng thử lại sau";
                break;
            case 500:
                userMessage = "Lỗi máy chủ nội bộ";
                break;
            case 502:
                userMessage = "Bad Gateway - Server trung gian lỗi";
                break;
            case 503:
                userMessage = "Dịch vụ tạm thời không khả dụng";
                break;
            case 504:
                userMessage = "Gateway Timeout";
                break;
            default:
                if (response.status >= 400 && response.status < 500) {
                    userMessage = `Lỗi client: ${response.status} - ${errorMessage}`;
                } else if (response.status >= 500) {
                    userMessage = `Lỗi server: ${response.status} - ${errorMessage}`;
                }
        }

        // Giới hạn độ dài message
        if (userMessage.length > 150) {
            userMessage = userMessage.substring(0, 150) + "...";
        }

        addToast('error', userMessage);

        // Update message status to error
        setMessages(prev => prev.map(msg =>
            msg.status === "sending" ? { ...msg, status: "error" } : msg
        ));
    }, [addToast]);

    // Handle network error
    const handleNetworkError = useCallback((error: unknown) => {
        console.error("Network error details:", error);

        let errorMessage = "Lỗi mạng. Vui lòng kiểm tra kết nối.";

        if (error instanceof TypeError) {
            if (error.message.includes("fetch")) {
                errorMessage = "Không thể kết nối đến máy chủ. Có thể server đang tắt hoặc có vấn đề CORS.";
            } else if (error.message.includes("Failed to fetch")) {
                errorMessage = "Không thể lấy dữ liệu. Vui lòng kiểm tra kết nối internet.";
            }
        } else if (error instanceof Error) {
            errorMessage = error.message;
        }

        // Kiểm tra nếu là CORS error
        if (error instanceof Error && error.name === 'TypeError') {
            console.warn("Có thể là lỗi CORS. Kiểm tra server headers.");
        }

        addToast('error', errorMessage);

        // Update message status to error
        setMessages(prev => prev.map(msg =>
            msg.status === "sending" ? { ...msg, status: "error" } : msg
        ));

        // Update connection status
        setConnectionStatus("disconnected");
    }, [addToast]);

    // Handle success response
    const handleSuccessResponse = useCallback(async (response: Response) => {
        let data: any = null;

        try {
            // Kiểm tra xem response có body không
            const contentType = response.headers.get("content-type") || "";

            if (contentType.includes("application/json")) {
                const text = await response.text();

                if (text && text.trim()) {
                    try {
                        data = JSON.parse(text);
                        console.log("API Success Response:", data);
                    } catch (jsonError) {
                        console.error("Invalid JSON in success response:", jsonError, "Raw text:", text);
                        addToast('warning', 'Phản hồi từ server không đúng định dạng');
                        return null;
                    }
                } else {
                    console.log("Empty response body for success");
                    data = { success: true, status: response.status };
                }
            } else if (contentType.includes("text/plain")) {
                const text = await response.text();
                console.log("Plain text response:", text);
                data = { message: text, status: response.status };
            } else {
                // Không có body hoặc không xác định được content-type
                console.log("Response without parseable body:", {
                    status: response.status,
                    statusText: response.statusText,
                    contentType
                });
                data = { success: true, status: response.status };
            }

            // Handle different response structures
            if (data) {
                if (data.requestId || data._id) {
                    const requestId = data.requestId || data._id;
                    setActiveRequestId(requestId);
                    addToast('success', 'Yêu cầu hỗ trợ đã được tạo thành công!');

                    // Add bot confirmation message
                    setMessages(prev => [...prev, {
                        content: `Yêu cầu hỗ trợ của bạn đã được ghi nhận (Mã: ${requestId.substring(0, 8)}...). Nhân viên sẽ liên hệ với bạn sớm nhất.`,
                        sender: "bot",
                        timestamp: new Date(),
                        type: "text"
                    }]);
                } else if (data.success) {
                    addToast('success', data.message || 'Tin nhắn đã được gửi thành công!');
                }
            }

            return data;
        } catch (error) {
            console.error("Error processing success response:", error);
            addToast('info', 'Tin nhắn đã được gửi!');
            return null;
        }
    }, [addToast]);

    // Generate random ID
    const generateId = () => {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    };

    // Send message to API - CHỈ CÒN 1 HÀM DUY NHẤT
    // Send message to API or Socket
    const handleSendMessage = useCallback(async () => {
        if (!inputMessage.trim() || isLoading) return;

        if (!customerName.trim()) {
            addToast('warning', 'Vui lòng nhập tên của bạn trước khi gửi tin nhắn');
            setShowNameInput(true);
            return;
        }

        const messageContent = inputMessage.trim();
        const userMessage: Message = {
            content: messageContent,
            sender: "user",
            timestamp: new Date(),
            type: "text",
            status: "sending"
        };

        // Optimistic update
        setMessages(prev => [...prev, userMessage]);
        setInputMessage("");
        setIsLoading(true);
        // setConnectionStatus("connecting"); // Don't reset status if already connected via socket

        // Logic branching:
        // 1. If activeRequestId exists -> Use Socket.io to send message
        // 2. If NO activeRequestId -> Use HTTP POST to create new request

        if (activeRequestId && socketRef.current && socketRef.current.connected) {
            console.log("=== SENDING VIA SOCKET ===");
            console.log("Request ID:", activeRequestId);

            try {
                const socketPayload = {
                    requestId: activeRequestId,
                    message: messageContent,
                    senderType: 'client',
                    customerName: customerName,
                    time: new Date().toISOString()
                };

                socketRef.current.emit("send_message", socketPayload);

                // Update status to sent immediately (optimistic)
                setMessages(prev => prev.map(msg =>
                    msg === userMessage ? { ...msg, status: "sent" } : msg
                ));

                setIsLoading(false);
                return; // Done
            } catch (error) {
                console.error("Socket emit error:", error);
                // Fallback to HTTP if socket fails?
            }
        }

        // Falls back to HTTP POST for New Requests (or if socket failed)
        // Determine request ID
        const currentRequestId = activeRequestId || generateId();
        const apiUrl = `${API_BASE_URL}/support`;

        console.log("=== SENDING REQUEST VIA HTTP ===");
        console.log("URL:", apiUrl);

        let timeoutId: NodeJS.Timeout | undefined;

        try {
            const controller = new AbortController();
            timeoutId = setTimeout(() => {
                console.log("Request timeout after 10 seconds");
                controller.abort();
            }, 10000);

            // Xây dựng payload
            // Note: If activeRequestId exists but we reached here (socket failed/disconnected),
            // currentRequestId will be activeRequestId.
            // But POST /api/support might try to create NEW.
            // We should ensure backend handles this OR we only use POST for INITIAL creation.
            // Assuming this is mostly for INITIAL creation.

            const payload = {
                _id: currentRequestId,
                customerName: customerName.trim(),
                summary: messageContent,
                status: "new",
                history: [{
                    type: "client",
                    message: messageContent,
                    time: new Date().toISOString()
                }]
            };

            const response = await fetch(apiUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            if (timeoutId) clearTimeout(timeoutId);

            console.log("=== RESPONSE RECEIVED ===");
            console.log("Status:", response.status);

            if (!response.ok) {
                await handleErrorResponse(response);
            } else {
                await handleSuccessResponse(response);

                setMessages(prev => prev.map(msg =>
                    msg === userMessage ? { ...msg, status: "sent" } : msg
                ));

                // Lưu requestId mới
                if (!activeRequestId) {
                    setActiveRequestId(currentRequestId);
                    // Join user to room immediately after creation?
                    // The useEffect [activeRequestId] will trigger join.
                }
            }
        } catch (error: unknown) {
            if (timeoutId) clearTimeout(timeoutId);
            console.error("Fetch error:", error);
            handleNetworkError(error);
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
            setIsLoading(false);
        }
    }, [
        inputMessage,
        isLoading,
        customerName,
        activeRequestId,
        addToast,
        handleErrorResponse,
        handleSuccessResponse,
        handleNetworkError
    ]);

    // Send via socket if connected (fallback to API handled above)
    // Actually, we use API for first message (create), then we could use socket for subsequent?
    // But `handleSendMessage` currently uses `fetch` for everything.
    // Let's keep `fetch` for reliability for now, but ensured `socket` listens for replies.

    // Test API connection - CHỈ CÒN 1 HÀM DUY NHẤT
    const testAPIConnection = useCallback(async () => {
        // Fix endpoint: /support/test for lightweight health check
        const testUrl = `${API_BASE_URL}/support/test`;
        console.log("Testing URL:", testUrl);

        try {
            setConnectionStatus("connecting");

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

            const response = await fetch(testUrl, {
                method: "GET",
                headers: { "Accept": "application/json" },
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            console.log("Test response:", {
                status: response.status,
                statusText: response.statusText,
                ok: response.ok
            });

            if (response.ok) {
                setConnectionStatus("connected");
                console.log("API connection test: OK");
            } else {
                setConnectionStatus("disconnected");
                console.log("API connection test: FAILED", response.status);
            }
        } catch (error: unknown) {
            setConnectionStatus("disconnected");
            if (error instanceof Error && error.name === 'AbortError') {
                console.error("API connection test timed out");
            } else {
                console.error("API connection test error:", error);
            }
        }
    }, []);

    // Handle quick responses
    const handleQuickResponse = useCallback((response: string) => {
        setInputMessage(response);
        setTimeout(() => {
            if (inputRef.current) {
                inputRef.current.focus();
            }
        }, 100);
    }, []);

    // Format timestamp
    const formatTime = useCallback((date: Date) => {
        return date.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit"
        });
    }, []);

    // Handle enter key press
    const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    }, [handleSendMessage]);

    // Quick responses suggestions
    const quickResponses = [
        "Tôi cần hỗ trợ về sản phẩm",
        "Làm thế nào để đặt hàng?",
        "Tôi muốn kiểm tra đơn hàng",
        "Có vấn đề với thanh toán",
        "Tôi cần tư vấn kỹ thuật"
    ];

    // Test connection on mount and periodically
    useEffect(() => {
        testAPIConnection();

        const interval = setInterval(() => {
            if (isOpen && connectionStatus === "disconnected") {
                testAPIConnection();
            }
        }, 30000);

        return () => clearInterval(interval);
    }, [isOpen, connectionStatus, testAPIConnection]);

    // Toast Notification Component
    const ToastNotification = React.memo(({ toast, onClose }: { toast: Toast; onClose: () => void }) => {
        const bgColor = {
            success: "bg-green-50 border-green-200 text-green-800",
            error: "bg-red-50 border-red-200 text-red-800",
            info: "bg-blue-50 border-blue-200 text-blue-800",
            warning: "bg-yellow-50 border-yellow-200 text-yellow-800"
        }[toast.type];

        const Icon = {
            success: CheckCircle,
            error: AlertCircle,
            info: HelpCircle,
            warning: AlertCircle
        }[toast.type];

        return (
            <div className={`fixed bottom-20 right-4 z-50 p-4 rounded-lg border shadow-lg max-w-sm ${bgColor} animate-slide-in`}>
                <div className="flex items-start">
                    <Icon className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                        <p className="font-medium text-sm">{toast.message}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="ml-4 text-gray-400 hover:text-gray-600 flex-shrink-0"
                        aria-label="Đóng thông báo"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>
        );
    });

    ToastNotification.displayName = 'ToastNotification';

    // Render toasts
    const renderToasts = () => (
        <>
            <style>{`
                @keyframes slide-in {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                .animate-slide-in {
                    animation: slide-in 0.3s ease-out;
                }
            `}</style>
            {toasts.map((toast) => (
                <ToastNotification
                    key={toast.id}
                    toast={toast}
                    onClose={() => removeToast(toast.id)}
                />
            ))}
        </>
    );

    // Render chat interface
    return (
        <>
            {renderToasts()}

            <AnimatePresence>
                {!isOpen ? (
                    <motion.button
                        key="chat-trigger"
                        initial={{ scale: 0, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0, opacity: 0, y: 20 }}
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setIsOpen(true)}
                        className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-tr from-emerald-600 to-green-500 text-white rounded-[2rem] shadow-2xl shadow-emerald-200 flex items-center justify-center group border-4 border-white overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <MessageSquare className="h-7 w-7" />
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 border-2 border-white rounded-full animate-bounce" />
                    </motion.button>
                ) : (
                    <div className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 z-[9999] flex flex-col items-end pointer-events-none">
                        <motion.div
                            initial={{ opacity: 0, y: 50, scale: 0.9, filter: "blur(10px)" }}
                            animate={{
                                opacity: 1,
                                y: 0,
                                scale: 1,
                                filter: "blur(0px)",
                                height: isMinimized ? "auto" : (typeof window !== 'undefined' && window.innerWidth < 768 ? "100%" : "600px")
                            }}
                            exit={{ opacity: 0, y: 50, scale: 0.9, filter: "blur(10px)" }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className={`pointer-events-auto flex flex-col bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white/50 overflow-hidden w-full h-full md:w-[380px] md:max-h-[calc(100vh-120px)] relative`}
                        >
                            {/* Header */}
                            <div className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-green-500 p-5 text-white flex justify-between items-center shrink-0">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-inner">
                                            <MessageSquare className="h-6 w-6" />
                                        </div>
                                        <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-emerald-500 ${connectionStatus === "connected" ? 'bg-green-400' :
                                            connectionStatus === "connecting" ? 'bg-yellow-400 animate-pulse' : 'bg-rose-400'
                                            }`} />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-lg tracking-tight">Hỗ trợ 24/7</h3>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100 opacity-80">
                                            {connectionStatus === "connected" ? "Đội ngũ đang trực tuyến" : "Đang thử kết nối..."}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setIsMinimized(!isMinimized)}
                                        className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-2xl transition-all"
                                    >
                                        <Minimize2 className="h-5 w-5" />
                                    </button>
                                    <button
                                        onClick={() => setIsOpen(false)}
                                        className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-2xl transition-all"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>

                            {!isMinimized && (
                                <>
                                    {/* Name input - Premium version */}
                                    {showNameInput && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            className="p-4 bg-emerald-50/50 border-b border-emerald-100/50"
                                        >
                                            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-4">Thông tin của bạn</p>
                                            <div className="flex gap-3">
                                                <div className="relative flex-1">
                                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
                                                    <input
                                                        type="text"
                                                        value={customerName}
                                                        onChange={(e) => setCustomerName(e.target.value)}
                                                        onKeyPress={(e) => e.key === 'Enter' && handleNameSubmit()}
                                                        className="w-full pl-12 pr-4 py-3.5 bg-white border border-emerald-100 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all text-sm font-bold shadow-sm"
                                                        placeholder="Nhập tên..."
                                                    />
                                                </div>
                                                <button
                                                    onClick={handleNameSubmit}
                                                    className="px-6 py-3.5 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-700 transition-all font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-200 active:scale-95"
                                                >
                                                    Bắt đầu
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* Messages area */}
                                    <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                                        {messages.map((message, index) => (
                                            <motion.div
                                                initial={{ opacity: 0, x: message.sender === "user" ? 20 : -20, scale: 0.9 }}
                                                animate={{ opacity: 1, x: 0, scale: 1 }}
                                                key={index}
                                                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                                            >
                                                <div className={`max-w-[85%] group`}>
                                                    <div className={`flex items-center gap-2 mb-2 ${message.sender === "user" ? "flex-row-reverse" : ""}`}>
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black ${message.sender === "user" ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-600"
                                                            }`}>
                                                            {message.sender === "user" ? "U" : "S"}
                                                        </div>
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                            {message.sender === "user" ? "Bạn" : "Hỗ trợ viên"}
                                                        </span>
                                                        <span className="text-[8px] text-slate-300 font-bold">{formatTime(message.timestamp)}</span>
                                                    </div>

                                                    <div className={`relative p-4 rounded-3xl text-sm leading-relaxed shadow-sm ${message.sender === "user"
                                                        ? "bg-gradient-to-tr from-emerald-600 to-green-500 text-white rounded-tr-sm shadow-emerald-100"
                                                        : "bg-white text-slate-700 border border-slate-100 rounded-tl-sm shadow-slate-100"
                                                        } ${message.status === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : ""}`}>
                                                        {message.content}

                                                        {message.status === "sending" && (
                                                            <div className="absolute -bottom-5 right-0 flex items-center gap-1 text-[8px] font-black text-emerald-500 uppercase tracking-widest animate-pulse">
                                                                <Loader2 size={8} className="animate-spin" /> Đang gửi...
                                                            </div>
                                                        )}
                                                        {message.status === "error" && (
                                                            <div className="absolute -bottom-5 right-0 flex items-center gap-1 text-[8px] font-black text-rose-500 uppercase tracking-widest">
                                                                <AlertCircle size={8} /> Lỗi gửi tin
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {/* Bottom Area */}
                                    <div className="p-4 bg-slate-50/50 shrink-0">
                                        {/* Quick responses */}
                                        {messages.length <= 2 && (
                                            <div className="mb-4 flex flex-wrap gap-2">
                                                {quickResponses.map((response, index) => (
                                                    <button
                                                        key={index}
                                                        onClick={() => handleQuickResponse(response)}
                                                        className="px-4 py-2 bg-white hover:bg-emerald-600 hover:text-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm active:scale-95"
                                                    >
                                                        {response}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* Input Box */}
                                        <div className="flex items-center gap-3">
                                            <div className="flex-1 bg-white rounded-2xl border border-slate-200 p-1 flex items-center gap-1 shadow-inner-sm focus-within:ring-4 focus-within:ring-emerald-500/10 focus-within:border-emerald-500 transition-all">
                                                <textarea
                                                    ref={inputRef}
                                                    value={inputMessage}
                                                    onChange={(e) => setInputMessage(e.target.value)}
                                                    onKeyPress={handleKeyPress}
                                                    className="flex-1 bg-transparent px-4 py-3 text-sm focus:outline-none resize-none max-h-24 font-medium"
                                                    placeholder="Nhập tin nhắn..."
                                                    rows={1}
                                                    disabled={!customerName.trim() || isLoading}
                                                />
                                                <div className="flex items-center px-2 border-l border-slate-100">
                                                    <button className="p-2 text-slate-400 hover:text-emerald-500 transition-colors"><Smile size={18} /></button>
                                                    <button className="p-2 text-slate-400 hover:text-emerald-500 transition-colors"><Paperclip size={18} /></button>
                                                </div>
                                            </div>
                                            <motion.button
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                                onClick={handleSendMessage}
                                                disabled={!inputMessage.trim() || isLoading || !customerName.trim()}
                                                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-lg ${inputMessage.trim() && customerName.trim() && !isLoading
                                                    ? "bg-emerald-600 text-white shadow-emerald-200"
                                                    : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                                                    }`}
                                            >
                                                {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                                            </motion.button>
                                        </div>

                                        <div className="mt-4 flex justify-between items-center text-[8px] font-black uppercase tracking-[0.2em] text-slate-400">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${connectionStatus === "connected" ? 'bg-green-500' : 'bg-rose-500'}`} />
                                                {connectionStatus === "connected" ? "Hệ thống ổn định" : "Mất kết nối server"}
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <span>Enter để gửi</span>
                                                <button onClick={testAPIConnection} className="text-emerald-600 hover:underline">Phục hồi</button>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
};

export default ChatWidget;
