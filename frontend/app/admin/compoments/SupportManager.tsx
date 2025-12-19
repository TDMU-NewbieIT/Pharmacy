"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import io from "socket.io-client";
import type { Socket } from "socket.io-client";
import {
  List, MessageSquare, ChevronLeft, Send, Check, Loader2,
  XCircle, CheckCircle, Info, Trash2, Archive, Clock, User,
  FileText, AlertCircle, RefreshCw, MoreVertical
} from "lucide-react";

type IoSocket = ReturnType<typeof io>;

const SOCKET_SERVER_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api") + "/support";

interface Message {
  type: "client" | "staff";
  message: string;
  time: string;
  requestId: string;
}

interface SupportRequest {
  _id: string;
  customerName: string;
  summary: string;
  status: "new" | "in_progress" | "completed" | "closed";
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
  history?: Message[];
}

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

// Helper function để xử lý error
const handleError = (error: unknown, context: string): string => {
  console.error(`${context}:`, error);

  let errorMessage = "Đã xảy ra lỗi không xác định";

  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === "string") {
    errorMessage = error;
  } else if (error && typeof error === "object" && "message" in error) {
    errorMessage = String(error.message);
  }

  return errorMessage;
};

const handleResponse = async (res: Response) => {
  if (!res.ok) {
    try {
      const errorData = await res.json();
      const message = errorData.error || errorData.message || `Lỗi từ server: ${res.status}`;
      throw new Error(message);
    } catch {
      throw new Error(`HTTP ${res.status}: Không thể kết nối đến server`);
    }
  }
  return res.json();
};

// Helper functions để check status (tránh lỗi TypeScript)
const canSendMessages = (status: SupportRequest["status"]): boolean => {
  return status === "new" || status === "in_progress";
};

const isArchived = (status: SupportRequest["status"]): boolean => {
  return status === "closed";
};

const isCompleted = (status: SupportRequest["status"]): boolean => {
  return status === "completed";
};

const StatusBadge: React.FC<{ status: SupportRequest["status"] }> = ({ status }) => {
  const configs = {
    new: { label: "Mới", bg: "bg-emerald-50 text-emerald-600 border-emerald-100" },
    in_progress: { label: "Đang hỗ trợ", bg: "bg-blue-50 text-blue-600 border-blue-100" },
    completed: { label: "Đã giải quyết", bg: "bg-slate-50 text-slate-500 border-slate-100" },
    closed: { label: "Đã đóng", bg: "bg-slate-100 text-slate-400 border-slate-200" },
  };
  const config = configs[status] || configs.new;
  return (
    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm ${config.bg}`}>
      {config.label}
    </span>
  );
};

// Toast Notification Component
const ToastNotification: React.FC<{ toast: Toast; onClose: () => void }> = ({ toast, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle className="text-emerald-500" size={20} />,
    error: <XCircle className="text-rose-500" size={20} />,
    info: <Info className="text-blue-500" size={20} />,
    warning: <AlertCircle className="text-amber-500" size={20} />,
  };

  return (
    <div className="fixed top-8 right-8 z-[100] flex items-center gap-4 bg-white/80 backdrop-blur-xl p-4 pr-6 rounded-2xl shadow-2xl border border-white/50 animate-in slide-in-from-right-10 duration-500">
      <div className="p-2 bg-slate-50 rounded-xl shadow-inner">
        {icons[toast.type]}
      </div>
      <p className="text-sm font-bold text-slate-700">{toast.message}</p>
      <button onClick={onClose} className="ml-auto text-slate-300 hover:text-slate-500 transition-colors">
        <XCircle size={16} />
      </button>
    </div>
  );
};

// Confirmation Modal Component
const ConfirmationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}> = ({
  isOpen, onClose, onConfirm, title, message,
  confirmText = "Xác nhận", cancelText = "Hủy", type = "danger"
}) => {
    if (!isOpen) return null;

    const colorConfig = {
      danger: "text-rose-600 hover:bg-rose-600 shadow-rose-100 bg-rose-50",
      warning: "text-amber-600 hover:bg-amber-600 shadow-amber-100 bg-amber-50",
      info: "text-blue-600 hover:bg-blue-600 shadow-blue-100 bg-blue-50",
    };

    const btnColor = {
      danger: "bg-rose-600",
      warning: "bg-amber-600",
      info: "bg-blue-600"
    };

    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-md z-[100] p-4">
        <div className="bg-white p-10 rounded-[2rem] w-full max-w-sm text-center shadow-2xl border border-white/50 animate-in zoom-in-95 duration-300">
          <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg ${colorConfig[type].split(' ').slice(2, 4).join(' ')} ${colorConfig[type].split(' ').pop()}`}>
            <AlertCircle size={40} />
          </div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-2">{title}</h2>
          <p className="text-sm font-bold text-slate-400 mb-8 leading-relaxed">{message}</p>
          <div className="flex gap-4">
            <button onClick={onClose} className="flex-1 px-4 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer">
              {cancelText}
            </button>
            <button onClick={onConfirm} className={`flex-1 px-4 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-white transition-all shadow-xl active:scale-95 cursor-pointer ${btnColor[type]}`}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    );
  };

export default function SupportManager() {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [pendingBatchAction, setPendingBatchAction] = useState<'delete' | 'complete' | 'archive' | null>(null);

  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);
  const pendingMessagesRef = useRef<Set<string>>(new Set());
  const toastIdRef = useRef(0);

  // Thêm toast notification
  const addToast = (type: Toast['type'], message: string) => {
    const id = ++toastIdRef.current;
    const newToast = { id, type, message };
    setToasts(prev => [...prev, newToast]);
    return id;
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      console.log("[SupportManager] Loading requests from:", API_BASE_URL);
      const res = await fetch(API_BASE_URL);
      const responseData = await handleResponse(res);

      // Debug log để xem kiểu dữ liệu thực tế
      console.log("[SupportManager] Data type:", typeof responseData);
      console.log("[SupportManager] Is array?", Array.isArray(responseData));
      console.log("[SupportManager] Data:", responseData);

      // Extract array from response handling both formats (direct array or {data: []})
      const requestsArray = Array.isArray(responseData)
        ? responseData
        : (responseData.data && Array.isArray(responseData.data) ? responseData.data : []);

      console.log("[SupportManager] Loaded", requestsArray.length, "requests");
      setRequests(requestsArray);
      addToast('success', `Đã tải ${requestsArray.length} yêu cầu hỗ trợ`);
    } catch (error: unknown) {
      const errorMsg = handleError(error, "Loading requests");
      console.error("Lỗi khi tải danh sách:", errorMsg);
      addToast('error', `Lỗi tải danh sách: ${errorMsg}`);
      setRequests([]); // Luôn set thành mảng rỗng nếu có lỗi
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedRequest?.history]);

  // Socket connection
  useEffect(() => {
    const socketInstance = io(SOCKET_SERVER_URL, {
      autoConnect: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socketInstance;

    const handleConnect = () => {
      console.log("[Socket] Admin connected:", socketInstance.id);
      addToast('success', 'Đã kết nối với server');
    };

    const handleDisconnect = (reason: unknown) => {
      console.log("[Socket] Admin disconnected:", reason);
      addToast('info', 'Mất kết nối với server. Đang thử kết nối lại...');
    };

    const handleConnectError = (error: Error) => {
      console.error("[Socket] Connection error:", error.message);
      addToast('error', `Lỗi kết nối: ${error.message}`);
    };

    const handleNewRequest = (newRequest: SupportRequest) => {
      console.log("[Socket] New request received:", newRequest._id);
      addToast('info', `Có yêu cầu mới từ ${newRequest.customerName}`);
      setRequests((prev) => {
        const exists = prev.some(r => r._id === newRequest._id);
        if (exists) {
          return prev.map(r => r._id === newRequest._id ? newRequest : r);
        }
        return [newRequest, ...prev];
      });
    };

    const handleRequestUpdated = (updatedRequest: SupportRequest) => {
      console.log("[Socket] Request updated:", updatedRequest._id);
      setRequests((prev) =>
        prev.map((r) =>
          r._id === updatedRequest._id ? updatedRequest : r
        )
      );

      setSelectedRequest(prev => {
        if (prev && prev._id === updatedRequest._id) {
          return updatedRequest;
        }
        return prev;
      });
    };

    const handleStatusUpdate = (data: { requestId: string; status: SupportRequest["status"] }) => {
      console.log("[Socket] Status update:", data);
      setRequests((prev) =>
        prev.map((r) =>
          r._id === data.requestId ? { ...r, status: data.status } : r
        )
      );

      setSelectedRequest(prev => {
        if (prev && prev._id === data.requestId) {
          return { ...prev, status: data.status };
        }
        return prev;
      });
    };

    // Event listeners
    socketInstance.on("connect", handleConnect);
    socketInstance.on("disconnect", handleDisconnect);
    socketInstance.on("connect_error", handleConnectError);
    socketInstance.on("new_request", handleNewRequest);
    socketInstance.on("request_updated", handleRequestUpdated);
    socketInstance.on("status_update", handleStatusUpdate);

    return () => {
      socketInstance.off("connect", handleConnect);
      socketInstance.off("disconnect", handleDisconnect);
      socketInstance.off("connect_error", handleConnectError);
      socketInstance.off("new_request", handleNewRequest);
      socketInstance.off("request_updated", handleRequestUpdated);
      socketInstance.off("status_update", handleStatusUpdate);
      socketInstance.disconnect();
    };
  }, []); // Remove dependency on selectedRequest

  // Socket for selected request
  useEffect(() => {
    const socket = socketRef.current;
    const requestId = selectedRequest?._id;

    if (!socket || !requestId) return;

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit("join_request", requestId);
    console.log("[Socket] Joined room:", requestId);

    const handleReceiveMessage = (msg: any) => {
      if (msg.requestId !== requestId) return;

      const messageId = `${msg.requestId}_${msg.time}_${msg.message}`;
      if (pendingMessagesRef.current.has(messageId)) {
        pendingMessagesRef.current.delete(messageId);
        return;
      }

      const typedMsg: Message = {
        type: msg.type === "client" || msg.type === "staff" ? msg.type : "staff",
        message: msg.message,
        time: msg.time,
        requestId: msg.requestId,
      };

      setSelectedRequest((prev) => {
        if (!prev) return null;

        const isDuplicate = prev.history?.some(
          (historyMsg) =>
            historyMsg.message === typedMsg.message &&
            historyMsg.time === typedMsg.time &&
            historyMsg.type === typedMsg.type
        );

        if (isDuplicate) return prev;

        return {
          ...prev,
          history: [...(prev.history || []), typedMsg],
        };
      });
    };

    socket.on("receive_message", handleReceiveMessage);

    return () => {
      socket.off("receive_message", handleReceiveMessage);
    };
  }, [selectedRequest?._id]);

  const handleSelectRequest = async (request: SupportRequest) => {
    setIsLoading(true);
    try {
      console.log("[SupportManager] Fetching details for:", request._id);
      const res = await fetch(`${API_BASE_URL}/${request._id}`);
      const detail = await handleResponse(res);
      // Backend returns { success: true, data: { ... } }
      setSelectedRequest(detail.data || detail);
      addToast('success', `Đã tải chi tiết yêu cầu #${request._id.substring(0, 8)}`);
    } catch (error: unknown) {
      const errorMsg = handleError(error, "Loading request details");
      console.error("Lỗi khi tải chi tiết:", errorMsg);
      addToast('error', `Lỗi tải chi tiết: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToList = () => {
    setSelectedRequest(null);
    loadRequests();
  };

  const handleSendReply = async () => {
    const socket = socketRef.current;

    // Kiểm tra với helper function (type-safe)
    if (!selectedRequest || !canSendMessages(selectedRequest.status)) {
      addToast('error', 'Yêu cầu này đã đóng hoặc hoàn thành, không thể gửi tin nhắn');
      return;
    }

    if (!replyMessage.trim() || !socket || !socket.connected) {
      addToast('error', 'Socket chưa kết nối hoặc tin nhắn trống');
      return;
    }

    const currentMessage = replyMessage.trim();
    const requestId = selectedRequest._id;
    const currentTime = new Date().toISOString();

    const messageData = {
      requestId: requestId,
      message: currentMessage,
      senderType: "staff" as const,
      timestamp: currentTime
    };

    // Pending message tracking
    const messageId = `${requestId}_${currentTime}_${currentMessage}`;
    pendingMessagesRef.current.add(messageId);

    // Optimistic update
    const tempMsg: Message = {
      type: "staff",
      message: currentMessage,
      time: currentTime,
      requestId: requestId,
    };

    const newStatus = selectedRequest.status === "new" ? "in_progress" : selectedRequest.status;

    setSelectedRequest((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        history: [...(prev.history || []), tempMsg],
        status: newStatus,
      };
    });

    setRequests((prevRequests) =>
      prevRequests.map((r) =>
        r._id === requestId ? { ...r, status: newStatus } : r
      )
    );

    // Send via socket
    socket.emit("send_message", messageData);
    setReplyMessage("");
    addToast('success', 'Đã gửi phản hồi');
  };

  const handleMarkComplete = async () => {
    if (!selectedRequest) return;

    // Kiểm tra với helper function
    if (!canSendMessages(selectedRequest.status)) {
      addToast('warning', 'Yêu cầu này không thể đánh dấu hoàn thành');
      return;
    }

    setIsUpdating(true);
    const toastId = addToast('info', 'Đang cập nhật trạng thái...');

    try {
      console.log("[SupportManager] Marking complete for:", selectedRequest._id);

      const res = await fetch(`${API_BASE_URL}/${selectedRequest._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ status: "completed" }),
      });

      console.log("[SupportManager] PATCH response status:", res.status);

      if (!res.ok) {
        let errorText = "";
        try {
          errorText = await res.text();
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.error || errorData.message || `HTTP ${res.status}`);
        } catch {
          throw new Error(`HTTP ${res.status}: ${errorText || "Failed to update status"}`);
        }
      }

      const data = await res.json();
      console.log("[SupportManager] Update successful:", data);

      const newStatus = "completed";

      // Update state
      setSelectedRequest((prev) =>
        prev ? { ...prev, status: newStatus } : null
      );

      setRequests((prevRequests) =>
        prevRequests.map((r) =>
          r._id === selectedRequest._id ? { ...r, status: newStatus } : r
        )
      );

      // Send socket update
      if (socketRef.current?.connected) {
        socketRef.current.emit("status_update", {
          requestId: selectedRequest._id,
          status: newStatus,
        });
      }

      removeToast(toastId);
      addToast('success', `✅ Yêu cầu #${selectedRequest._id.substring(0, 8)} đã hoàn thành`);
    } catch (error: unknown) {
      const errorMsg = handleError(error, "Completing request");
      console.error("Lỗi khi hoàn thành yêu cầu:", errorMsg);

      removeToast(toastId);
      addToast('error', `❌ Không thể hoàn thành: ${errorMsg}`);
    } finally {
      setIsUpdating(false);
    }
  };

  // Xóa request và toàn bộ lịch sử chat
  const handleDeleteRequest = async () => {
    if (!selectedRequest) return;

    setIsDeleting(true);
    const toastId = addToast('info', 'Đang xóa yêu cầu...');

    try {
      console.log("[SupportManager] Deleting request:", selectedRequest._id);

      const res = await fetch(`${API_BASE_URL}/${selectedRequest._id}`, {
        method: "DELETE",
        headers: {
          "Accept": "application/json",
        },
      });

      console.log("[SupportManager] DELETE response status:", res.status);

      if (!res.ok) {
        let errorText = "";
        try {
          errorText = await res.text();
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.error || errorData.message || `HTTP ${res.status}`);
        } catch {
          throw new Error(`HTTP ${res.status}: ${errorText || "Failed to delete"}`);
        }
      }

      const data = await res.json();
      console.log("[SupportManager] Delete successful:", data);

      // Xóa khỏi state
      setRequests((prev) => prev.filter(r => r._id !== selectedRequest._id));

      // Nếu đang xem request này, quay lại danh sách
      if (selectedRequest) {
        setSelectedRequest(null);
      }

      // Gửi socket notification về việc xóa
      if (socketRef.current?.connected) {
        socketRef.current.emit("request_deleted", {
          requestId: selectedRequest._id,
        });
      }

      removeToast(toastId);
      addToast('success', `🗑️ Đã xóa yêu cầu #${selectedRequest._id.substring(0, 8)} và toàn bộ lịch sử chat`);

      // Đóng modal
      setShowDeleteModal(false);

      // Tải lại danh sách
      setTimeout(() => {
        loadRequests();
      }, 1000);

    } catch (error: unknown) {
      const errorMsg = handleError(error, "Deleting request");
      console.error("Lỗi khi xóa yêu cầu:", errorMsg);

      removeToast(toastId);
      addToast('error', `❌ Không thể xóa: ${errorMsg}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Chuyển trạng thái thành "closed" (lưu trữ)
  const handleArchiveRequest = async () => {
    if (!selectedRequest) return;

    setIsUpdating(true);
    const toastId = addToast('info', 'Đang lưu trữ yêu cầu...');

    try {
      console.log("[SupportManager] Archiving request:", selectedRequest._id);

      const res = await fetch(`${API_BASE_URL}/${selectedRequest._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ status: "closed" }),
      });

      console.log("[SupportManager] PATCH response status:", res.status);

      if (!res.ok) {
        let errorText = "";
        try {
          errorText = await res.text();
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.error || errorData.message || `HTTP ${res.status}`);
        } catch {
          throw new Error(`HTTP ${res.status}: ${errorText || "Failed to archive"}`);
        }
      }

      const data = await res.json();
      console.log("[SupportManager] Archive successful:", data);

      const newStatus = "closed";

      // Update state
      setSelectedRequest((prev) =>
        prev ? { ...prev, status: newStatus } : null
      );

      setRequests((prevRequests) =>
        prevRequests.map((r) =>
          r._id === selectedRequest._id ? { ...r, status: newStatus } : r
        )
      );

      // Send socket update
      if (socketRef.current?.connected) {
        socketRef.current.emit("status_update", {
          requestId: selectedRequest._id,
          status: newStatus,
        });
      }

      removeToast(toastId);
      addToast('success', `📁 Đã lưu trữ yêu cầu #${selectedRequest._id.substring(0, 8)}`);
      setShowArchiveModal(false);

    } catch (error: unknown) {
      const errorMsg = handleError(error, "Archiving request");
      console.error("Lỗi khi lưu trữ yêu cầu:", errorMsg);

      removeToast(toastId);
      addToast('error', `❌ Không thể lưu trữ: ${errorMsg}`);
    } finally {
      setIsUpdating(false);
    }
  };

  // Xuất lịch sử chat
  const handleExportChat = () => {
    if (!selectedRequest || !selectedRequest.history) {
      addToast('warning', 'Không có dữ liệu chat để xuất');
      return;
    }

    try {
      const chatData = {
        requestId: selectedRequest._id,
        customerName: selectedRequest.customerName,
        summary: selectedRequest.summary,
        status: selectedRequest.status,
        createdAt: selectedRequest.createdAt,
        history: selectedRequest.history
      };

      const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chat-history-${selectedRequest._id.substring(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      addToast('success', `Đã xuất lịch sử chat #${selectedRequest._id.substring(0, 8)}`);
    } catch (error) {
      addToast('error', 'Lỗi khi xuất chat');
    }
  };

  // Helper for batch actions
  const handleBatchAction = async (action: 'delete' | 'complete' | 'archive') => {
    if (selectedIds.length === 0) return;
    setPendingBatchAction(action);
    setShowBatchModal(true);
  };

  const executeBatchAction = async () => {
    if (!pendingBatchAction || selectedIds.length === 0) return;

    const action = pendingBatchAction;
    setShowBatchModal(false);

    setIsUpdating(true);
    const toastId = addToast('info', `Đang thực hiện ${action} cho ${selectedIds.length} mục...`);

    try {
      const res = await fetch(`${API_BASE_URL}/batch-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action })
      });

      // Handle response properly considering it might be void or data
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      console.log("Batch Action Result:", data);

      // Update local state based on action
      if (action === 'delete') {
        setRequests(prev => prev.filter(r => !selectedIds.includes(r._id)));
        if (selectedRequest && selectedIds.includes(selectedRequest._id)) {
          setSelectedRequest(null);
        }
      } else {
        // update status locally
        const newStatus = action === 'complete' ? 'completed' : 'closed';
        setRequests(prev => prev.map(r => selectedIds.includes(r._id) ? { ...r, status: newStatus } : r));

        if (selectedRequest && selectedIds.includes(selectedRequest._id)) {
          setSelectedRequest(prev => prev ? { ...prev, status: newStatus } : null);
        }
      }

      setSelectedIds([]); // Clear selection
      removeToast(toastId);
      addToast('success', `Đã xử lý xong ${selectedIds.length} mục.`);

    } catch (error) {
      console.error("Batch Action Error:", error);
      removeToast(toastId);
      addToast('error', "Lỗi khi thực hiện thao tác hàng loạt");
    } finally {
      setIsUpdating(false);
      setPendingBatchAction(null);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(requests.map(r => r._id));
    } else {
      setSelectedIds([]);
    }
  };

  // Loading state
  if (isLoading && !selectedRequest) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-green-600 mx-auto mb-4" />
        <div className="text-xl text-green-600">Đang tải danh sách yêu cầu...</div>
      </div>
    );
  }

  // Render toasts
  const renderToasts = () => (
    <div className="fixed top-8 right-8 z-[100] flex flex-col gap-4">
      {toasts.map(toast => (
        <ToastNotification
          key={toast.id}
          toast={toast}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </div>
  );

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (!selectedRequest) {
    return (
      <div className="p-8 bg-slate-50/30 min-h-screen space-y-8">
        {renderToasts()}

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-8">
          <div>
            <h2 className="text-4xl font-black text-slate-800 tracking-tight flex items-center gap-3">
              <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-100">
                <MessageSquare size={24} />
              </div>
              Trung tâm Hỗ trợ
            </h2>
            <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-[10px]">Quản lý hội thoại và giải quyết khiếu nại khách hàng</p>
          </div>

          <div className="flex items-center gap-4 bg-white/70 backdrop-blur-md p-2 rounded-2xl shadow-xl border border-white/50">
            <button
              onClick={loadRequests}
              disabled={isLoading}
              className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm group active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={18} className={isLoading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"} />
            </button>
            <div className="pr-4 border-r border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Yêu cầu mới</p>
              <p className="text-lg font-black text-indigo-600">{requests.filter(r => r.status === 'new').length}</p>
            </div>
            <button
              onClick={() => {
                if (requests.length > 0) {
                  const blob = new Blob([JSON.stringify(requests, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `support-requests-${new Date().toISOString().split('T')[0]}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                  addToast('success', 'Xuất dữ liệu thành công');
                }
              }}
              className="px-4 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm"
            >
              Xuất dữ liệu
            </button>
          </div>
        </div>

        {/* Bulk Actions Toolbar */}
        {selectedIds.length > 0 && (
          <div className="bg-indigo-600 p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4 text-white">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-black">
                {selectedIds.length}
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest opacity-70">Đang chọn</p>
                <p className="text-sm font-bold">Hành động hàng loạt</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleBatchAction('complete')} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Hoàn thành</button>
              <button onClick={() => handleBatchAction('archive')} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Lưu trữ</button>
              <button onClick={() => handleBatchAction('delete')} className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg">Xóa</button>
              <button onClick={() => setSelectedIds([])} className="px-4 py-2 text-white/50 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest">Hủy</button>
            </div>
          </div>
        )}

        {requests.length === 0 ? (
          <div className="bg-white/70 backdrop-blur-md rounded-[2.5rem] p-20 shadow-2xl border border-white/50 text-center">
            <div className="w-24 h-24 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-slate-200 shadow-inner">
              <MessageSquare size={48} strokeWidth={1} />
            </div>
            <h3 className="text-2xl font-black text-slate-400 uppercase tracking-widest">Hộp thư trống</h3>
            <p className="text-slate-400 font-bold mt-2">Tất cả khách hàng đang được hỗ trợ tốt!</p>
          </div>
        ) : (
          <div className="bg-white/70 backdrop-blur-md p-8 rounded-[2.5rem] shadow-2xl border border-white/50 overflow-hidden">
            <div className="overflow-x-auto rounded-3xl border border-slate-100">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/50">
                  <tr>
                    <th className="px-6 py-5 w-10">
                      <input
                        type="checkbox"
                        className="rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500 h-5 w-5 cursor-pointer"
                        onChange={handleSelectAll}
                        checked={requests.length > 0 && selectedIds.length === requests.length}
                      />
                    </th>
                    <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Hội thoại</th>
                    <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Vấn đề</th>
                    <th className="px-6 py-5 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Trạng thái</th>
                    <th className="px-6 py-5 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Tương tác</th>
                    <th className="px-6 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Hành động</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  {requests.map((request) => (
                    <tr
                      key={request._id}
                      className={`hover:bg-slate-50/80 transition-all duration-300 group cursor-pointer ${selectedIds.includes(request._id) ? 'bg-indigo-50/50' : ''}`}
                      onClick={() => handleSelectRequest(request)}
                    >
                      <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500 h-5 w-5 cursor-pointer"
                          checked={selectedIds.includes(request._id)}
                          onChange={() => toggleSelect(request._id)}
                        />
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-[2px] shadow-lg group-hover:rotate-6 transition-all">
                            <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
                              <span className="text-xs font-black bg-gradient-to-br from-indigo-500 to-purple-600 bg-clip-text text-transparent">
                                {getInitials(request.customerName)}
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="text-sm font-black text-slate-800 uppercase tracking-tight">{request.customerName}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">ID: {request._id.slice(-8).toUpperCase()}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="max-w-[200px] truncate text-sm font-bold text-slate-600" title={request.summary}>
                          {request.summary}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <StatusBadge status={request.status} />
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 text-slate-500 rounded-full text-[10px] font-black border border-slate-100">
                          <MessageSquare size={12} className="text-indigo-400" />
                          {request.history?.length || 0}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-40 group-hover:opacity-100 transition-all">
                          <div className="flex items-center gap-2 text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                            Tiếp tục chat <ChevronLeft size={16} className="rotate-180" />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Batch Action Confirmation Modal */}
        <ConfirmationModal
          isOpen={showBatchModal}
          onClose={() => setShowBatchModal(false)}
          onConfirm={executeBatchAction}
          title="Thao tác hàng loạt"
          message={`Hệ thống sẽ thực hiện ${pendingBatchAction} cho ${selectedIds.length} yêu cầu. Thao tác này có thể ảnh hưởng đến trải nghiệm khách hàng.`}
          confirmText="Tiếp tục"
          type="warning"
        />
      </div>
    );
  }

  // Request detail view
  return (
    <div className="bg-slate-50/30 min-h-screen">
      {renderToasts()}

      {/* Modals */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteRequest}
        title="Xóa vĩnh viễn"
        message="Hội thoại này sẽ bị xóa khỏi cơ sở dữ liệu. Toàn bộ lịch sử chat không thể phục hồi."
        confirmText="Xác nhận xóa"
      />

      <ConfirmationModal
        isOpen={showArchiveModal}
        onClose={() => setShowArchiveModal(false)}
        onConfirm={handleArchiveRequest}
        title="Lưu trữ"
        message="Cuộc đối thoại sẽ được chuyển vào kho lưu trữ. Bạn vẫn có thể xem lại nhưng không thể gửi tin nhắn mới."
        confirmText="Lưu trữ ngay"
        type="info"
      />

      <div className="max-w-7xl mx-auto p-4 md:p-8 flex flex-col lg:flex-row gap-8 h-[calc(100vh-2rem)]">
        {/* Sidebar Info */}
        <div className="lg:w-80 flex-shrink-0 space-y-6 flex flex-col overflow-y-auto pr-2 custom-scrollbar">
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2rem] shadow-xl border border-white/50 space-y-6">
            <button
              onClick={handleBackToList}
              className="w-full flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 hover:text-white transition-all group"
            >
              <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
              Quay lại danh sách
            </button>

            <div className="text-center pt-4">
              <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-indigo-500 to-purple-600 p-1 shadow-2xl mx-auto mb-4">
                <div className="w-full h-full rounded-[1.8rem] bg-white flex items-center justify-center">
                  <span className="text-2xl font-black bg-gradient-to-br from-indigo-500 to-purple-600 bg-clip-text text-transparent">
                    {getInitials(selectedRequest.customerName)}
                  </span>
                </div>
              </div>
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{selectedRequest.customerName}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Hội thoại #{selectedRequest._id.slice(-6).toUpperCase()}</p>
            </div>

            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Trạng thái</p>
                <StatusBadge status={selectedRequest.status} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Thời gian tạo</p>
                <p className="text-sm font-bold text-slate-600 flex items-center gap-2">
                  <Clock size={14} className="text-indigo-400" />
                  {new Date(selectedRequest.createdAt).toLocaleString("vi-VN")}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mô tả vấn đề</p>
                <p className="text-sm font-medium text-slate-500 leading-relaxed italic">"{selectedRequest.summary}"</p>
              </div>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-md p-6 rounded-[2rem] shadow-xl border border-white/50 flex flex-col gap-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Công cụ quản lý</p>

            {canSendMessages(selectedRequest.status) && (
              <button
                onClick={handleMarkComplete}
                disabled={isUpdating}
                className="w-full flex items-center justify-center gap-3 py-4 bg-emerald-50 text-emerald-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-emerald-100 shadow-lg disabled:opacity-50"
              >
                {isUpdating ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                Giải quyết xong
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleExportChat}
                className="flex flex-col items-center justify-center gap-2 py-4 bg-slate-50 text-slate-500 rounded-2xl border border-slate-100 hover:bg-white hover:border-indigo-200 hover:text-indigo-600 transition-all shadow-sm"
              >
                <FileText size={18} />
                <span className="text-[9px] font-black uppercase tracking-tight">Xuất HD</span>
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex flex-col items-center justify-center gap-2 py-4 bg-rose-50 text-rose-500 rounded-2xl border border-rose-100 hover:bg-rose-600 hover:text-white transition-all shadow-rose-100 shadow-sm"
              >
                <Trash2 size={18} />
                <span className="text-[9px] font-black uppercase tracking-tight">Xóa bỏ</span>
              </button>
            </div>

            {canSendMessages(selectedRequest.status) && (
              <button
                onClick={() => setShowArchiveModal(true)}
                className="w-full py-4 bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all shadow-xl"
              >
                Lưu trữ cuộc gặp
              </button>
            )}
          </div>
        </div>

        {/* Main Chat Interface */}
        <div className="flex-1 flex flex-col bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-2xl border border-white/50 overflow-hidden relative">
          {/* Chat Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/50">
            <div className="flex items-center gap-4">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="text-lg font-black text-slate-800 tracking-tight uppercase">Phòng chat trực tuyến</h3>
            </div>
            <div className="flex items-center gap-4">
              <div className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black border border-indigo-100">
                {selectedRequest.history?.length || 0} TIN NHẮN
              </div>
            </div>
          </div>

          {/* Message List */}
          <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar bg-slate-50/50">
            {selectedRequest.history && selectedRequest.history.length > 0 ? (
              selectedRequest.history.map((item, index) => (
                <div
                  key={`${item.time}_${item.message}_${index}`}
                  className={`flex ${item.type === "staff" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`flex flex-col ${item.type === "staff" ? "items-end" : "items-start"} max-w-[80%]`}>
                    <div className="flex items-center gap-2 mb-1 px-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {item.type === "staff" ? "Bạn" : selectedRequest.customerName}
                      </span>
                      <span className="text-[9px] font-bold text-slate-300">
                        {new Date(item.time).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div
                      className={`p-4 rounded-[1.5rem] shadow-sm text-sm font-medium leading-relaxed ${item.type === "staff"
                        ? "bg-slate-800 text-white rounded-tr-none shadow-slate-200"
                        : "bg-white text-slate-700 rounded-tl-none border border-slate-100 shadow-slate-100"
                        }`}
                    >
                      {item.message}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4 opacity-50">
                <MessageSquare size={64} strokeWidth={1} />
                <p className="text-sm font-black uppercase tracking-widest font-mono">Chưa có dữ liệu hội thoại</p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-8 bg-white/80 border-t border-slate-100">
            {canSendMessages(selectedRequest.status) ? (
              <div className="relative group">
                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                  className="w-full p-6 pr-24 bg-slate-50 border-none rounded-[2rem] focus:ring-4 focus:ring-indigo-100 focus:bg-white transition-all text-sm font-bold text-slate-700 placeholder:text-slate-300 resize-none min-h-[100px]"
                  placeholder="Nhập nội dung phản hồi của bạn... (Enter để gửi)"
                  disabled={!socketRef.current?.connected}
                />
                <button
                  onClick={handleSendReply}
                  disabled={!replyMessage.trim() || !socketRef.current?.connected}
                  className="absolute right-3 bottom-3 p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95 disabled:opacity-30 disabled:grayscale"
                >
                  <Send size={20} />
                </button>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 border border-slate-100 rounded-[2rem] text-center">
                <div className="flex items-center justify-center gap-3 text-slate-400">
                  {isCompleted(selectedRequest.status) ? <CheckCircle size={20} /> : <Archive size={20} />}
                  <span className="text-xs font-black uppercase tracking-widest">
                    {isCompleted(selectedRequest.status) ? "Hội thoại đã hoàn thành" : "Hội thoại đã được lưu trữ"}
                  </span>
                </div>
                <p className="text-[10px] font-bold text-slate-300 mt-2">Hệ thống đã khóa tính năng phản hồi cho yêu cầu này</p>
              </div>
            )}
            <div className="mt-4 flex items-center justify-between opacity-50">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${socketRef.current?.connected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {socketRef.current?.connected ? "Hệ thống trực tuyến" : "Mất kết nối server"}
                </span>
              </div>
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">Powered by Antigravity Support System</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
