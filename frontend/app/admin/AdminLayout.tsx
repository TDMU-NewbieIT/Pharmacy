"use client";
import React, { useState } from 'react';
import Header from './compoments/Header'; 
import Sidebar from './compoments/Sidebar'; 
import ProductTable from './compoments/ProductTable';
import Customers from './compoments/Customer';
import SettingsProfile from './Settings/settings';
import AdminManagement from './admin-management/AdminManagement';

export default function AdminLayout() {
    const [activeMenu, setActiveMenu] = useState<string>("products"); 
    const [isSettingOpen, setIsSettingOpen] = useState<boolean>(false); 

    const renderMainContent = () => {
        switch (activeMenu) {
            case "products":
                return <ProductTable />;
            case "support":
                return <div className="p-4 text-2xl font-semibold">Nội dung Quản lí tư vấn</div>;
            case "orders":
                return <div className="p-4 text-2xl font-semibold">Nội dung Quản lí đơn hàng</div>;
            case "customers":
                return <Customers totalPages={0} currentPage={1} totalCount={0} />;

            case "user_profile_settings": 
                return <SettingsProfile />;
            case "admin_management": 
                return <AdminManagement />;
                
            default:
                return (
                    <div className="p-4 text-gray-500">
                        Chào mừng đến với trang Quản trị viên. Hãy chọn một mục từ menu.
                    </div>
                );
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            <Header 
                setActiveMenu={setActiveMenu} 
                isSettingOpen={isSettingOpen}
                setIsSettingOpen={setIsSettingOpen}
            />

            <Sidebar 
                activeMenu={activeMenu}
                setActiveMenu={setActiveMenu}
                isSettingOpen={isSettingOpen}
                setIsSettingOpen={setIsSettingOpen}
            />
            
            <main className="ml-64 pt-16 p-5 flex-1 w-full overflow-y-auto">
                {renderMainContent()}
            </main>
        </div>
    );
}