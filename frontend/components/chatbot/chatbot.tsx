"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import {
  Send,
  X,
  Bot,
  User,
  Loader2,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Copy,
  Phone,
  Pill,
  Thermometer,
  Heart,
  MessageCircle,
  Tag,
  Calendar,
  Leaf,
  Stethoscope,
  Shield,
  Sparkles,
  MessageSquare
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

// Icon mapping
const iconMap: Record<string, any> = {
  Pill,
  Thermometer,
  Heart,
  MessageCircle,
  AlertTriangle,
  AlertCircle,
  Clock: Calendar,
  Tag,
  Truck: Leaf,
  Leaf,
  Bot,
  User,
  Phone,
  Calendar,
  MapPin: Heart,
  Stethoscope,
  Shield,
  Sparkles
}

// Message interface
interface Message {
  id: string
  text: string
  sender: "user" | "bot"
  timestamp: Date
  iconName?: string
  details?: string
  hotline?: string
  isError?: boolean
  isFallback?: boolean
  emergency?: boolean
  intent?: string
  hasKnowledge?: boolean
  confidence?: number
  isStreaming?: boolean
  sources?: string[]
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Xin chào! Tôi là Dược sĩ AI thông minh của hệ thống y tế Việt Nam. 🩺",
      sender: "bot",
      timestamp: new Date(),
      iconName: "Sparkles",
      details:
        "Tôi có thể hỗ trợ bạn về:\n\n• 💊 Thông tin thuốc, liều dùng, giá cả\n• 🏥 Tìm bệnh viện, bác sĩ chuyên khoa\n• 🤒 Phân loại triệu chứng, hướng dẫn sơ cứu\n• 🥗 Tư vấn dinh dưỡng, phòng bệnh\n• 📰 Tin tức y tế mới nhất\n\nLưu ý: Thông tin chỉ mang tính tham khảo. Luôn hỏi ý kiến chuyên gia y tế.",
      hotline: "1800-1234",
      confidence: 0.95
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showQuickQuestions, setShowQuickQuestions] = useState(true)
  const [streamingText, setStreamingText] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, streamingText])

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  // Handle sending message
  const handleSendMessage = async () => {
    const trimmedInput = input.trim()
    if (!trimmedInput || isLoading) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text: trimmedInput,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setShowQuickQuestions(false)
    setStreamingText("")

    try {
      // Choose between streaming and regular API
      const useStreaming = trimmedInput.length > 20 // Use streaming for longer queries

      if (useStreaming) {
        await handleStreamingResponse(trimmedInput)
      } else {
        await handleRegularResponse(trimmedInput)
      }

    } catch (err: any) {
      console.error("Chat error:", err)

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Xin lỗi, có lỗi kết nối. Vui lòng thử lại hoặc gọi hotline 1800-1234.",
        sender: "bot",
        timestamp: new Date(),
        isError: true,
        iconName: "AlertCircle"
      }

      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      setStreamingText("")
    }
  }

  // Regular API response
  const handleRegularResponse = async (query: string) => {
    const response = await fetch("/api/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: query })
    })

    const data = await response.json()

    // Map data.response (from API) or data.text (legacy)
    const botResponseText = data.response || data.text || "Xin lỗi, tôi không nhận được phản hồi.";

    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: botResponseText,
      sender: "bot",
      timestamp: new Date(),
      isFallback: data.isFallback || false,
      hotline: data.hotline,
      emergency: data.emergency,
      intent: data.intent,
      hasKnowledge: data.hasKnowledge,
      confidence: data.confidence,
      sources: data.sources,
      iconName: getIconForIntent(data.intent)
    }

    setMessages(prev => [...prev, botMessage])
  }

  // Streaming response
  const handleStreamingResponse = async (query: string) => {
    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          stream: true
        })
      })

      if (!response.body) throw new Error("No response body")

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulatedText = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)

            if (data === '[DONE]') continue

            try {
              const parsed = JSON.parse(data)

              switch (parsed.type) {
                case 'thinking':
                  setStreamingText("🤔 Đang phân tích...")
                  break

                case 'analyzing':
                  setStreamingText(`🔍 ${parsed.content}`)
                  break

                case 'chunk':
                  accumulatedText += parsed.content
                  setStreamingText(accumulatedText)
                  break

                case 'complete':
                  // Add completed message
                  const botMessage: Message = {
                    id: (Date.now() + 1).toString(),
                    text: accumulatedText,
                    sender: "bot",
                    timestamp: new Date(),
                    isStreaming: true,
                    iconName: getIconForIntent(parsed.intent)
                  }

                  setMessages(prev => [
                    ...prev,
                    botMessage
                  ])
                  setStreamingText("")
                  return
              }
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }

    } catch (error) {
      console.error("Streaming error:", error)
      throw error
    }
  }

  // Quick questions
  const quickQuestions = [
    {
      text: "Paracetamol dùng như thế nào?",
      icon: "Pill",
      intent: "DRUG_INFO"
    },
    {
      text: "Bệnh viện tim mạch tốt ở Hà Nội?",
      icon: "Heart",
      intent: "HOSPITAL_INFO"
    },
    {
      text: "Đau đầu và sốt phải làm sao?",
      icon: "Thermometer",
      intent: "SYMPTOM_QUERY"
    },
    {
      text: "Giá thuốc cảm cúm hiện nay?",
      icon: "Tag",
      intent: "PRICE_CHECK"
    },
    {
      text: "Cách phòng bệnh sốt xuất huyết?",
      icon: "Shield",
      intent: "PREVENTION_INFO"
    },
    {
      text: "Tin tức y tế mới nhất?",
      icon: "MessageCircle",
      intent: "NEWS_INFO"
    }
  ]

  const handleQuickQuestionClick = (question: string) => {
    setInput(question)
    setTimeout(() => {
      handleSendMessage()
    }, 300)
  }

  // Clear chat history
  const clearChat = () => {
    if (window.confirm("Bạn có chắc muốn xóa toàn bộ lịch sử trò chuyện?")) {
      setMessages([
        {
          id: "1",
          text: "Xin chào! Tôi là Dược sĩ AI thông minh của hệ thống y tế Việt Nam. 🩺",
          sender: "bot",
          timestamp: new Date(),
          iconName: "Sparkles",
          details: "Tôi có thể hỗ trợ bạn về các vấn đề sức khỏe.",
          hotline: "1800-1234"
        },
      ])
      setShowQuickQuestions(true)
    }
  }

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert("Đã sao chép vào clipboard!")
  }

  // Format time
  const formatTime = (date: Date) => {
    try {
      return date.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch (e) {
      return ""
    }
  }

  // Get icon based on intent
  const getIconForIntent = (intent?: string): string => {
    if (!intent) return "MessageCircle"

    const iconMap: Record<string, string> = {
      "DRUG_INFO": "Pill",
      "HOSPITAL_INFO": "Heart",
      "SYMPTOM_QUERY": "Thermometer",
      "EMERGENCY_GUIDE": "AlertTriangle",
      "PRICE_CHECK": "Tag",
      "PROCEDURE_INFO": "Calendar",
      "NUTRITION_ADVICE": "Leaf",
      "PREVENTION_INFO": "Shield",
      "NEWS_INFO": "MessageCircle",
      "OTHER": "MessageCircle"
    }

    return iconMap[intent] || "MessageCircle"
  }

  // Get color based on intent
  const getIntentColor = (intent?: string) => {
    if (!intent) return "bg-emerald-100 text-emerald-600"

    const colorMap: Record<string, string> = {
      "DRUG_INFO": "bg-blue-100 text-blue-600",
      "HOSPITAL_INFO": "bg-red-100 text-red-600",
      "SYMPTOM_QUERY": "bg-amber-100 text-amber-600",
      "EMERGENCY_GUIDE": "bg-red-100 text-red-600",
      "PRICE_CHECK": "bg-green-100 text-green-600",
      "PROCEDURE_INFO": "bg-purple-100 text-purple-600",
      "NUTRITION_ADVICE": "bg-lime-100 text-lime-600",
      "PREVENTION_INFO": "bg-cyan-100 text-cyan-600",
      "NEWS_INFO": "bg-indigo-100 text-indigo-600"
    }

    return colorMap[intent] || "bg-emerald-100 text-emerald-600"
  }

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  // Bot Message Component
  const BotMessage = ({ message }: { message: Message }) => {
    const IconComponent = message.iconName ? iconMap[message.iconName] : Bot

    return (
      <div className="flex gap-4">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getIntentColor(message.intent)} ${message.isError ? "bg-red-100" : ""}`}>
          {message.isError ? (
            <AlertCircle className="text-red-600" size={16} />
          ) : (
            <IconComponent size={16} />
          )}
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Dược sĩ AI</span>
            {message.intent && (
              <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${getIntentColor(message.intent)}`}>
                {message.intent.replace('_', ' ')}
              </span>
            )}
          </div>

          <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {message.text}
            {message.details && (
              <div className="mt-3 pt-3 border-t border-slate-50 text-[13px] text-slate-600 italic">
                {message.details}
              </div>
            )}

            {message.hotline && (
              <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700">{message.hotline}</span>
                </div>
                <span className="text-[10px] font-black text-emerald-600 uppercase">Tư vấn 24/7</span>
              </div>
            )}
          </div>

          <div className="mt-2 flex items-center gap-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
              {formatTime(message.timestamp)}
            </span>
            <button
              onClick={() => copyToClipboard(message.text)}
              className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:text-emerald-700 transition-colors"
            >
              Sao chép
            </button>
          </div>
        </div>
      </div>
    )
  }

  // User Message Component
  const UserMessage = ({ message }: { message: Message }) => {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 pr-2">Bạn</div>
        <div className="bg-emerald-600 text-white p-4 rounded-2xl rounded-tr-none shadow-lg shadow-emerald-200 text-sm font-medium leading-relaxed max-w-[85%]">
          {message.text}
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter pr-2">
          {formatTime(message.timestamp)}
        </span>
      </div>
    )
  }

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-[110px] right-6 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white w-14 h-14 rounded-2xl shadow-2xl shadow-emerald-200 flex items-center justify-center z-[9999] group border-4 border-white"
            aria-label="Mở chatbot tư vấn y tế"
          >
            <div className="relative">
              <Stethoscope size={24} />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-ping opacity-75" />
            </div>
            <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-white text-emerald-600 text-[10px] font-black uppercase tracking-widest py-2 px-4 rounded-xl opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap shadow-xl border border-emerald-50 pointer-events-none translate-x-2 group-hover:translate-x-0">
              Dược sĩ AI tư vấn
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[9998]"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 50, scale: 0.9, filter: "blur(10px)" }}
              className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 md:w-[380px] md:h-[600px] md:max-h-[calc(100vh-120px)] bg-white/90 backdrop-blur-2xl md:rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white flex flex-col z-[9999] overflow-hidden"
            >
              <div className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 text-white p-5 shrink-0">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg">
                      <Bot className="text-emerald-600" size={28} />
                    </div>
                    <div>
                      <h2 className="font-black text-lg tracking-tight">Dược sĩ AI</h2>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-emerald-300 rounded-full animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-100 opacity-80">Trực Tuyến</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={clearChat}
                      className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-2xl transition-all"
                      title="Xóa chat"
                    >
                      <Trash2 size={18} />
                    </button>
                    <button
                      onClick={() => setIsOpen(false)}
                      className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-2xl transition-all"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`group ${message.sender === "user" ? "flex justify-end" : "flex justify-start"}`}
                  >
                    {message.sender === "bot" ? (
                      <BotMessage message={message} />
                    ) : (
                      <UserMessage message={message} />
                    )}
                  </div>
                ))}

                {streamingText && (
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                      <Bot className="text-emerald-600" size={16} />
                    </div>
                    <div className="flex-1">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                        Dược sĩ AI
                      </div>
                      <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm text-sm text-slate-700 leading-relaxed">
                        {streamingText}
                        <span className="inline-block w-2 h-4 ml-1 bg-emerald-500 animate-pulse align-middle"></span>
                      </div>
                    </div>
                  </div>
                )}

                {isLoading && !streamingText && (
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                      <Bot className="text-emerald-600" size={16} />
                    </div>
                    <div className="flex-1">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                        Dược sĩ AI
                      </div>
                      <div className="flex items-center gap-3 bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm">
                        <Loader2
                          size={16}
                          className="animate-spin text-emerald-600"
                        />
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Đang tìm câu trả lời...
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 bg-slate-50/50 shrink-0">
                {showQuickQuestions && messages.length <= 1 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 bg-white/50 backdrop-blur-md border border-white rounded-3xl p-4 relative shadow-sm"
                  >
                    <button
                      onClick={() => setShowQuickQuestions(false)}
                      className="absolute top-2 right-2 p-1 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <X size={14} />
                    </button>

                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3">
                      💡 Gợi ý cho bạn:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickQuestions.map((question, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleQuickQuestionClick(question.text)}
                          className="text-[10px] font-bold bg-white hover:bg-emerald-600 hover:text-white border border-slate-100 px-3 py-2 rounded-xl transition-all shadow-sm active:scale-95 flex items-center gap-2"
                        >
                          {iconMap[question.icon] &&
                            React.createElement(iconMap[question.icon], { size: 10 })
                          }
                          {question.text}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                <div className="flex gap-3 items-end">
                  <div className="flex-1 relative bg-white rounded-2xl border border-slate-200 p-1 shadow-inner-sm focus-within:ring-4 focus-within:ring-emerald-500/10 focus-within:border-emerald-500 transition-all">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Hỏi về thuốc, bệnh viện, triệu chứng..."
                      className="w-full bg-transparent px-4 py-3 text-sm focus:outline-none resize-none max-h-32 font-medium"
                      rows={1}
                      disabled={isLoading}
                      maxLength={500}
                    />
                    <div className="flex justify-between items-center px-4 pb-2">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
                        {input.length}/500 ký tự
                      </span>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSendMessage}
                    disabled={isLoading || !input.trim()}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-lg ${input.trim() && !isLoading
                      ? "bg-emerald-600 text-white shadow-emerald-200"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                      }`}
                  >
                    <Send size={20} />
                  </motion.button>
                </div>

                <div className="mt-4 p-3 bg-amber-50/50 border border-amber-100/50 rounded-2xl flex items-start gap-3">
                  <div className="bg-amber-100 p-1.5 rounded-lg shrink-0">
                    <AlertCircle size={10} className="text-amber-600" />
                  </div>
                  <p className="text-[8px] font-bold text-amber-800 leading-relaxed uppercase tracking-tight">
                    Tư vấn AI chỉ mang tính tham khảo. LUÔN hỏi ý kiến chuyên gia y tế trước khi dùng thuốc.
                    Khẩn cấp: Gọi 115.
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}