import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import StoryService from '../services/StoryService';
import { useAuth } from './AuthContext';

const StoryContext = createContext();

export const useStory = () => {
  const context = useContext(StoryContext);
  if (!context) {
    throw new Error('useStory must be used within a StoryProvider');
  }
  return context;
};

export const StoryProvider = ({ children }) => {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { user, isInitialized } = useAuth();

  const loadStories = useCallback(async () => {
    try {
      setLoading(true);
      const result = await StoryService.getStories(user?.id);
      
      if (result.success) {
        setStories(result.stories);
      } else {
        console.error('Error loading stories:', result.error);
      }
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (isInitialized) {
      loadStories();
      
      const interval = setInterval(() => {
        StoryService.cleanExpiredStories();
        loadStories();
      }, 5 * 60 * 1000);

      return () => clearInterval(interval);
    }
  }, [isInitialized, loadStories]);

  const refreshStories = useCallback(async () => {
    try {
      setRefreshing(true);
      const result = await StoryService.getStories(user?.id);
      
      if (result.success) {
        setStories(result.stories);
      }
    } catch (error) {
      console.error('Error refreshing stories:', error);
    } finally {
      setRefreshing(false);
    }
  }, [user?.id]);

  const createStory = async (storyData) => {
    try {
      if (!user) {
        return { success: false, error: 'Usuário não logado' };
      }

      const result = await StoryService.createStory({
        ...storyData,
        userId: user.id,
        username: user.username,
        userAvatar: user.avatar,
      });

      if (result.success) {
        await loadStories();
      }

      return result;
    } catch (error) {
      console.error('Error creating story:', error);
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const viewStory = async (storyId) => {
    try {
      if (!user) {
        return { success: false, error: 'Usuário não logado' };
      }

      const result = await StoryService.viewStory(storyId, user.id);

      if (result.success) {
        setStories(prevStories =>
          prevStories.map(userStory => ({
            ...userStory,
            stories: userStory.stories.map(story =>
              story.id === storyId ? result.story : story
            ),
            hasUnviewed: userStory.stories.some(story => 
              story.id !== storyId && !story.hasViewed
            )
          }))
        );
      }

      return result;
    } catch (error) {
      console.error('Error viewing story:', error);
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const deleteStory = async (storyId) => {
    try {
      if (!user) {
        return { success: false, error: 'Usuário não logado' };
      }

      const result = await StoryService.deleteStory(storyId, user.id);

      if (result.success) {
        await loadStories();
      }

      return result;
    } catch (error) {
      console.error('Error deleting story:', error);
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const getUserStories = async (userId) => {
    try {
      const result = await StoryService.getUserStories(userId, user?.id);
      return result;
    } catch (error) {
      console.error('Error getting user stories:', error);
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const getStoryViewers = async (storyId) => {
    try {
      if (!user) {
        return { success: false, error: 'Usuário não logado' };
      }

      const result = await StoryService.getStoryViewers(storyId, user.id);
      return result;
    } catch (error) {
      console.error('Error getting story viewers:', error);
      return { success: false, error: 'Erro inesperado' };
    }
  };

  const getStoryStats = (story) => {
    return StoryService.getStoryStats(story);
  };

  const value = {
    stories,
    loading,
    refreshing,
    loadStories,
    refreshStories,
    createStory,
    viewStory,
    deleteStory,
    getUserStories,
    getStoryViewers,
    getStoryStats,
  };

  return (
    <StoryContext.Provider value={value}>
      {children}
    </StoryContext.Provider>
  );
};


