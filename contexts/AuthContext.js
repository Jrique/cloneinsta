import React, { createContext, useContext, useState, useEffect } from 'react';
import AuthService from '../services/AuthService';
import database from '../database/Database';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setLoading(true);
      
      await database.init();
      
      const currentUser = await AuthService.getCurrentUser();
      
      if (currentUser) {
        setUser(currentUser);
        setIsInitialized(true);
      } else {
        setIsInitialized(true);
      }
    } catch (error) {
      setIsInitialized(true);
    } finally {
      setLoading(false);
    }
  };

  const login = async (identifier, password) => {
    try {
      setLoading(true);
      const result = await AuthService.login(identifier, password);
      
      if (result.success) {
        setUser(result.user);
      }
      
      return result;
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      const result = await AuthService.register(userData);
      
      if (result.success) {
        setUser(result.user);
      }
      
      return result;
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      const result = await AuthService.logout();
      if (result.success) {
        setUser(null);
      }
      return result;
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const updateProfile = async (updateData) => {
    try {
      if (!user) {
        return { success: false, error: 'Usuário não logado' };
      }

      setLoading(true);
      const result = await AuthService.updateProfile(user.id, updateData);
      
      if (result.success) {
        setUser(result.user);
      }
      
      return result;
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (email) => {
    try {
      return await AuthService.forgotPassword(email);
    } catch (error) {
      return { success: false, error: "Erro inesperado" };
    }
  };

  const resetPassword = async (email, newPassword) => {
    try {
      return await AuthService.resetPassword(email, newPassword);
    } catch (error) {
      return { success: false, error: "Erro inesperado" };
    }
  };

  const checkUsernameAvailability = async (username) => {
    try {
      return await AuthService.checkUsernameAvailability(username);
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const checkEmailAvailability = async (email) => {
    try {
      return await AuthService.checkEmailAvailability(email);
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const searchUsers = async (searchTerm) => {
    try {
      return await AuthService.searchUsers(searchTerm);
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const getUserById = async (userId) => {
    try {
      return await AuthService.getUserById(userId);
    } catch (error) {
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const value = {
    user,
    loading,
    isInitialized,
    login,
    register,
    logout,
    updateProfile,
    forgotPassword,
    resetPassword,
    checkUsernameAvailability,
    checkEmailAvailability,
    searchUsers,
    getUserById,
    isLoggedIn: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};


