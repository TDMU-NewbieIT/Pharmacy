"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    FaHeartbeat, FaCalendarAlt, FaUser, FaChevronLeft,
    FaShareAlt, FaEye, FaStar, FaCheckCircle, FaChevronRight
} from "react-icons/fa";
import Link from "next/link";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function ArticleDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [article, setArticle] = useState<any>(null);
    const [relatedArticles, setRelatedArticles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [showScrollTop, setShowScrollTop] = useState(false);

    // Comment Form State
    const [commentData, setCommentData] = useState({ name: "", phone: "", text: "", rating: 5 });
    const [submitting, setSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const articleRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            const totalScroll = document.documentElement.scrollTop;
            const windowHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const scroll = (totalScroll / windowHeight) * 100;
            setScrollProgress(scroll);
            setShowScrollTop(totalScroll > 1000);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/articles/${params.id}`);
            if (!res.ok) throw new Error("Article not found");
            const data = await res.json();
            setArticle(data);

            const relatedRes = await fetch(`${API_BASE_URL}/articles?category=${encodeURIComponent(data.category)}`);
            if (relatedRes.ok) {
                const relatedData = await relatedRes.json();
                setRelatedArticles(relatedData.filter((a: any) => a._id !== params.id).slice(0, 3));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (params.id) fetchData();
    }, [params.id]);

    const handleCommentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch(`${API_BASE_URL}/articles/${params.id}/comment`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(commentData)
            });
            if (res.ok) {
                setSubmitSuccess(true);
                setCommentData({ name: "", phone: "", text: "", rating: 5 });
                fetchData(); // Refresh data
                setTimeout(() => setSubmitSuccess(false), 5000);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto px-4 py-20 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700 mx-auto mb-4"></div>
                <p className="text-gray-500 font-medium">Đang chuẩn bị nội dung chuyên sâu...</p>
            </div>
        );
    }

    if (!article) {
        return (
            <div className="container mx-auto px-4 py-20 text-center">
                <h2 className="text-2xl font-bold mb-4">Không tìm thấy bài viết</h2>
                <Link href="/health-guide" className="text-green-700 font-bold hover:underline">
                    Quay lại danh sách
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-white min-h-screen pb-20">
            {/* Reading Progress Bar */}
            <div className="fixed top-0 left-0 w-full h-1.5 bg-gray-100 z-[100]">
                <div
                    className="h-full bg-green-600 transition-all duration-300"
                    style={{ width: `${scrollProgress}%` }}
                ></div>
            </div>

            {/* Breadcrumb */}
            <div className="bg-gray-50 border-b">
                <div className="container mx-auto px-4 py-4 flex items-center gap-2 text-sm text-gray-500">
                    <Link href="/" className="hover:text-green-700 font-medium">Trang chủ</Link>
                    <span><FaChevronRight size={10} /></span>
                    <Link href="/health-guide" className="hover:text-green-700 font-medium">Bệnh & Góc sức khỏe</Link>
                    <span><FaChevronRight size={10} /></span>
                    <span className="text-gray-900 truncate max-w-xs">{article.title}</span>
                </div>
            </div>

            <article className="container mx-auto px-4 max-w-6xl py-12">
                <div className="flex flex-col lg:flex-row gap-12">
                    {/* Left Sidebar - Table of Contents */}
                    <aside className="lg:w-1/4 hidden lg:block h-fit sticky top-20">
                        <div className="bg-gray-50 rounded-3xl p-8 border border-gray-100 shadow-sm">
                            <h4 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                                <span className="w-1.5 h-4 bg-green-600 rounded-full"></span> Mục lục bài viết
                            </h4>
                            <nav className="space-y-4">
                                {article.sections?.filter((s: any) => s.type === "heading").map((s: any, i: number) => (
                                    <a
                                        key={i}
                                        href={`#section-${i}`}
                                        className="block text-gray-600 hover:text-green-700 transition-colors text-sm font-bold leading-relaxed group"
                                    >
                                        <span className="text-gray-300 mr-2 group-hover:text-green-400">0{i + 1}.</span> {s.content}
                                    </a>
                                ))}
                            </nav>
                        </div>

                        <div className="mt-8 p-8 bg-green-50 rounded-3xl border border-green-100">
                            <h4 className="text-green-800 font-black mb-2 flex items-center gap-2">
                                <FaCheckCircle /> Nội dung tin cậy
                            </h4>
                            <p className="text-sm text-green-700/70 leading-relaxed">
                                Bài viết này đã được đội ngũ Dược sĩ Benzen kiểm duyệt về tính chính xác y khoa và cập nhật mới nhất.
                            </p>
                        </div>
                    </aside>

                    {/* Main Content Area */}
                    <div className="lg:w-3/4">
                        <Link href="/health-guide" className="inline-flex items-center gap-2 text-green-700 font-bold mb-8 hover:gap-4 transition-all uppercase text-xs tracking-widest">
                            <FaChevronLeft /> Quay lại danh sách bài viết
                        </Link>

                        <header className="mb-12">
                            <div className="flex items-center gap-4 mb-6">
                                <span className="bg-green-700 text-white px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-green-200">
                                    {article.category}
                                </span>
                                <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase">
                                    <FaEye size={12} />
                                    <span>{article.views?.toLocaleString() || 0} lượt đọc</span>
                                </div>
                            </div>

                            <h1 className="text-4xl md:text-6xl font-black text-gray-900 leading-[1.1] mb-10 tracking-tight">
                                {article.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-10 text-gray-500 border-y py-10">
                                <div className="flex items-center gap-4 group">
                                    <div className="w-14 h-14 bg-gradient-to-br from-green-600 to-green-800 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-green-100 font-black text-xl group-hover:scale-110 transition-transform">
                                        {article.author.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1">Cố vấn chuyên môn</p>
                                        <p className="font-bold text-gray-900 group-hover:text-green-700 transition-colors uppercase text-sm">{article.author} <FaCheckCircle className="inline ml-1 text-blue-500" /></p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center text-gray-400">
                                        <FaCalendarAlt />
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1">Cập nhật lúc</p>
                                        <p className="font-bold text-gray-700">{new Date(article.createdAt).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                    </div>
                                </div>
                                <div className="ml-auto flex items-center gap-4">
                                    <button className="flex items-center gap-2 bg-gray-50 hover:bg-green-50 hover:text-green-700 px-6 py-3 rounded-2xl transition-all font-black text-xs uppercase tracking-widest text-gray-600 active:scale-95">
                                        <FaShareAlt /> Lan tỏa
                                    </button>
                                </div>
                            </div>
                        </header>

                        {/* Hero Image */}
                        <div className="rounded-[3rem] overflow-hidden shadow-2xl mb-20 relative aspect-[16/8] bg-gray-50 group">
                            <img
                                src={article.image || "/images/pharmacy1.jpg"}
                                alt={article.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                                onError={(e: any) => {
                                    e.target.src = "/images/pharmacy2.jpg";
                                    e.target.onerror = null;
                                }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                        </div>

                        {/* Structured Content Area */}
                        <div className="max-w-4xl mx-auto" ref={articleRef}>
                            <p className="text-2xl md:text-3xl font-serif text-gray-700 mb-16 italic border-l-[10px] border-green-600 pl-10 leading-[1.7] opacity-90">
                                {article.desc}
                            </p>

                            <div className="space-y-16">
                                {article.sections?.map((section: any, idx: number) => {
                                    if (section.type === "heading") {
                                        const hIdx = article.sections.filter((s: any, i: number) => i < idx && s.type === "heading").length;
                                        return (
                                            <div key={idx} id={`section-${hIdx}`} className="pt-8">
                                                <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-8 flex items-baseline gap-4">
                                                    <span className="text-green-600 opacity-20 text-6xl font-serif leading-none shrink-0">0{hIdx + 1}</span>
                                                    <span>{section.content}</span>
                                                </h2>
                                            </div>
                                        );
                                    }
                                    if (section.type === "text") {
                                        return <p key={idx} className="text-xl text-gray-800 leading-[2] whitespace-pre-line tracking-normal font-light">{section.content}</p>;
                                    }
                                    if (section.type === "image") {
                                        return (
                                            <figure key={idx} className="my-16">
                                                <div className="rounded-[2.5rem] overflow-hidden shadow-2xl bg-gray-50 ring-1 ring-gray-100">
                                                    <img
                                                        src={section.content || "/images/thuoc1.jpg"}
                                                        alt={section.caption || "Benzen Health Gallery"}
                                                        className="w-full h-auto object-cover max-h-[700px] hover:scale-[1.03] transition-transform duration-[1.5s]"
                                                        onError={(e: any) => {
                                                            e.target.src = "https://picsum.photos/seed/health/1200/800";
                                                            e.target.onerror = () => { e.target.src = "/images/thuoc2.jpg"; };
                                                        }}
                                                    />
                                                </div>
                                                {section.caption && (
                                                    <figcaption className="text-center mt-6 text-gray-400 italic text-sm font-medium">
                                                        ℹ️ {section.caption}
                                                    </figcaption>
                                                )}
                                            </figure>
                                        );
                                    }
                                    return null;
                                })}
                            </div>

                            {/* End of article section */}
                            <div className="mt-24 p-12 bg-gray-900 rounded-[4rem] text-white overflow-hidden relative group">
                                <div className="absolute top-0 right-0 w-80 h-80 bg-green-500/20 rounded-full -mr-40 -mt-40 blur-3xl group-hover:scale-150 transition-all duration-1000"></div>
                                <div className="relative z-10">
                                    <div className="flex items-center gap-6 mb-8">
                                        <div className="w-16 h-1 bg-green-500 rounded-full"></div>
                                        <span className="text-xs font-black uppercase tracking-[0.3em] text-green-400">Y khoa vì cộng đồng</span>
                                    </div>
                                    <h3 className="text-4xl font-black mb-6 leading-tight max-w-xl">Cẩm nang sức khỏe này có giải đáp được thắc mắc của bạn?</h3>
                                    <div className="flex flex-col md:flex-row items-center gap-6">
                                        <p className="text-gray-400 text-lg flex-1">Đội ngũ chuyên gia của Benzen luôn trực chiến 24/7 để lắng nghe mọi lo lắng về sức khỏe của gia đình bạn.</p>
                                        <Link href="/support" className="bg-green-600 text-white font-black px-12 py-6 rounded-[2rem] hover:bg-green-500 transition-all shadow-2xl shadow-green-900/40 active:scale-95 text-lg">
                                            Chat với dược sĩ ngay
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Comments & Ratings Section */}
                        <section className="mt-32 max-w-4xl mx-auto bg-gray-50/50 rounded-[4rem] p-12 md:p-20 border border-gray-100 shadow-inner">
                            <div className="flex items-center justify-between mb-16">
                                <h2 className="text-3xl font-black text-gray-900 flex items-center gap-4">
                                    <FaStar className="text-yellow-400" /> Cộng đồng & Đánh giá
                                </h2>
                                <div className="text-right">
                                    <p className="text-4xl font-black text-gray-900">
                                        {article.comments?.length > 0 ? (article.comments.reduce((acc: any, c: any) => acc + c.rating, 0) / article.comments.length).toFixed(1) : "5.0"}
                                    </p>
                                    <div className="flex gap-1 text-yellow-400 justify-end mt-1">
                                        {[...Array(5)].map((_, i) => <FaStar key={i} />)}
                                    </div>
                                </div>
                            </div>

                            {/* Comment Form */}
                            <form onSubmit={handleCommentSubmit} className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-xl border border-gray-100 mb-20 relative animate-in fade-in slide-in-from-bottom-5">
                                <h3 className="text-xl font-bold mb-8 text-gray-800">Chia sẻ ý kiến của bạn</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                    <input
                                        type="text"
                                        placeholder="Họ và tên"
                                        required
                                        value={commentData.name}
                                        onChange={(e) => setCommentData({ ...commentData, name: e.target.value })}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-4 focus:ring-2 focus:ring-green-500 transition-all font-medium"
                                    />
                                    <input
                                        type="tel"
                                        placeholder="Số điện thoại (bảo mật)"
                                        required
                                        value={commentData.phone}
                                        onChange={(e) => setCommentData({ ...commentData, phone: e.target.value })}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-4 focus:ring-2 focus:ring-green-500 transition-all font-medium"
                                    />
                                </div>
                                <div className="mb-6">
                                    <div className="flex items-center gap-3 mb-3">
                                        <span className="text-sm font-bold text-gray-500">Đánh giá chung:</span>
                                        <div className="flex gap-2">
                                            {[1, 2, 3, 4, 5].map(star => (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    onClick={() => setCommentData({ ...commentData, rating: star })}
                                                    className={`transition-all ${commentData.rating >= star ? 'text-yellow-400 scale-110' : 'text-gray-200'}`}
                                                >
                                                    <FaStar size={24} />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <textarea
                                        placeholder="Cảm nhận của bạn về chiều sâu nội dung..."
                                        rows={4}
                                        required
                                        value={commentData.text}
                                        onChange={(e) => setCommentData({ ...commentData, text: e.target.value })}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-4 focus:ring-2 focus:ring-green-500 transition-all font-medium resize-none"
                                    ></textarea>
                                </div>
                                <button
                                    disabled={submitting}
                                    className="w-full bg-gray-900 text-white font-black py-5 rounded-2xl hover:bg-green-700 transition-all shadow-lg active:scale-95 disabled:opacity-50"
                                >
                                    {submitting ? "Đang gửi..." : "Gửi đánh giá cộng đồng"}
                                </button>
                                {submitSuccess && (
                                    <p className="mt-4 text-green-600 font-bold text-center animate-bounce">Cảm ơn bạn! Đánh giá đã được ghi nhận.</p>
                                )}
                            </form>

                            {/* Comments List */}
                            <div className="space-y-10">
                                {article.comments?.length > 0 ? (
                                    article.comments.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((c: any, i: number) => (
                                        <div key={i} className="flex gap-6 group">
                                            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center font-black text-gray-400 shadow-sm shrink-0 uppercase border border-gray-100 group-hover:bg-green-600 group-hover:text-white transition-all">
                                                {c.name.charAt(0)}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <p className="font-black text-gray-900 group-hover:text-green-700 transition-colors">{c.name}</p>
                                                    <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">{new Date(c.createdAt).toLocaleDateString('vi-VN')}</span>
                                                </div>
                                                <div className="flex gap-1 text-yellow-400 text-xs mb-3">
                                                    {[...Array(c.rating)].map((_, i) => <FaStar key={i} />)}
                                                </div>
                                                <p className="text-gray-600 leading-relaxed font-medium">{c.text}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-center text-gray-400 font-bold italic py-10">Hãy là người đầu tiên để lại bình luận và đánh giá!</p>
                                )}
                            </div>
                        </section>
                    </div>
                </div>

                {/* Related Articles Strip */}
                {relatedArticles.length > 0 && (
                    <div className="mt-40 pt-20 border-t border-gray-100">
                        <div className="flex items-center justify-between mb-16">
                            <h2 className="text-4xl font-black text-gray-900 tracking-tight">Tiếp tục hành trình sức khỏe</h2>
                            <Link href="/health-guide" className="text-green-700 font-black text-sm uppercase tracking-widest hover:mr-2 transition-all">Xem tất cả <FaChevronRight className="inline ml-1" /></Link>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                            {relatedArticles.map((ra: any) => (
                                <Link key={ra._id} href={`/health-guide/${ra._id}`} className="group block">
                                    <div className="aspect-[16/10] rounded-[2rem] overflow-hidden mb-8 shadow-2xl group-hover:shadow-green-100 transition-all border border-gray-50">
                                        <img
                                            src={ra.image}
                                            alt={ra.title}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                        />
                                    </div>
                                    <p className="text-green-700 text-[10px] font-black uppercase tracking-[0.2em] mb-4 bg-green-50 w-fit px-3 py-1 rounded-full">{ra.category}</p>
                                    <h4 className="text-2xl font-black text-gray-900 group-hover:text-green-700 leading-snug transition-colors">
                                        {ra.title}
                                    </h4>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </article>

            {/* Scroll to Top Button */}
            <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`fixed bottom-8 right-8 w-14 h-14 bg-green-600 text-white rounded-2xl shadow-2xl items-center justify-center transition-all duration-500 z-50 hover:bg-green-700 active:scale-90 ${showScrollTop ? 'flex opacity-100 translate-y-0' : 'hidden opacity-0 translate-y-10'}`}
            >
                <FaChevronLeft className="rotate-90" />
            </button>
        </div>
    );
}
