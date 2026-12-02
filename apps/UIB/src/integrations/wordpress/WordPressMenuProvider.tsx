import React, { createContext, useContext, ReactNode } from 'react';

interface MenuItem {
    id: string;
    label: string;
    href: string;
    children?: MenuItem[];
}

interface MenuContextType {
    menuItems: MenuItem[];
    loading: boolean;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider = ({ children, menu_id }: { children: ReactNode; menu_id: string }) => {
    // Mock data
    const menuItems: MenuItem[] = [
        { id: '1', label: 'Accueil', href: '/' },
        { id: '2', label: 'Formations', href: '/formations' },
        { id: '3', label: 'Campus', href: '/campus' },
        { id: '4', label: 'Actualités', href: '/actualites' },
    ];

    return (
        <MenuContext.Provider value={{ menuItems, loading: false }}>
            {children}
        </MenuContext.Provider>
    );
};

export const useMenu = () => {
    const context = useContext(MenuContext);
    if (context === undefined) {
        throw new Error('useMenu must be used within a MenuProvider');
    }
    return context;
};
