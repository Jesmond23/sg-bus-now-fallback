// FavoriteContext.js
import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const FavoriteContext = createContext();

export const FavoriteProvider = ({ children }) => {
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const loadFavorites = async () => {
      const stored = JSON.parse(await AsyncStorage.getItem('favorites')) || [];
      setFavorites(stored);
    };
    loadFavorites();
  }, []);
const toggleFavorite = (code) => {
  setFavorites(prev => {
    let updated;
    if (prev.includes(code)) {
      updated = prev.filter(item => item !== code);
    } else {
      updated = [...prev, code];
    }
    AsyncStorage.setItem('favorites', JSON.stringify(updated)); // fire-and-forget
    return updated;
  });
};
const removeFavorite = (code) => {
  setFavorites(prev => {
    const updated = prev.filter(item => item !== code);
    AsyncStorage.setItem('favorites', JSON.stringify(updated));
    return updated;
  });
};

  return (
    <FavoriteContext.Provider value={{ favorites, toggleFavorite, removeFavorite }}>
      {children}
    </FavoriteContext.Provider>
  );
};

