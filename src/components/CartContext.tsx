import React, {createContext, useContext, useState, ReactNode} from 'react';
import {CartItem, Produk} from '../types';

interface CartContextType {
  cart: CartItem[];
  addToCart: (produk: Produk) => void;
  removeFromCart: (produkId: string) => void;
  updateQty: (produkId: string, qty: number) => void;
  clearCart: () => void;
  replaceCart: (items: CartItem[]) => void;
  getTotal: () => number;
  getSubtotal: () => number;
  getPPN: () => number;
  getItemCount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({children}: {children: ReactNode}) => {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = (produk: Produk) => {
    setCart(prev => {
      const existing = prev.find(item => item.produk.id === produk.id);
      if (existing) {
        return prev.map(item =>
          item.produk.id === produk.id
            ? {...item, qty: item.qty + 1}
            : item,
        );
      }
      return [...prev, {produk, qty: 1}];
    });
  };

  const removeFromCart = (produkId: string) => {
    setCart(prev => prev.filter(item => item.produk.id !== produkId));
  };

  const updateQty = (produkId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(produkId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.produk.id === produkId ? {...item, qty} : item,
      ),
    );
  };

  const clearCart = () => setCart([]);

  const replaceCart = (items: CartItem[]) => setCart(items);

  const getSubtotal = () =>
    cart.reduce((sum, item) => sum + item.produk.harga * item.qty, 0);

  const getPPN = () => getSubtotal() * 0.11;

  const getTotal = () => getSubtotal() + getPPN();

  const getItemCount = () =>
    cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQty,
        clearCart,
        replaceCart,
        getTotal,
        getSubtotal,
        getPPN,
        getItemCount,
      }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};
