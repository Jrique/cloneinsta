import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import PostService from '../services/PostService';
import { useAuth } from './AuthContext';

const PostContext = createContext();

export const usePost = () => {
  const context = useContext(PostContext);
  if (!context) {
    throw new Error('usePost must be used within a PostProvider');
  }
  return context;
};

export const PostProvider = ({ children }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  const loadPosts = useCallback(async () => {
    console.log("PostContext: Starting loadPosts...");
    setLoading(true);
    try {
      const result = await PostService.getPosts(user?.id);
      console.log("PostContext: loadPosts result", result);
      if (result.success) {
        setPosts(result.posts);
      }
    } catch (error) {
      console.error("PostContext: Error loading posts:", error);
    } finally {
      setLoading(false);
      console.log("PostContext: Finished loadPosts.");
    }
  }, [user]);


  useEffect(() => {
    console.log("PostContext: useEffect - user changed", user);
    if (user) {
      loadPosts();
    } else {
   
      console.log("PostContext: No user, clearing posts and setting loading to false.");
      setPosts([]);
      setLoading(false);
    }
  }, [user, loadPosts]);

  const refreshPosts = useCallback(async () => {
    console.log("PostContext: Starting refreshPosts...");
    setRefreshing(true);
    try {
      const result = await PostService.getPosts(user?.id);
      console.log("PostContext: refreshPosts result", result);
      if (result.success) {
        setPosts(result.posts);
      }
    } catch (error) {
      console.error("PostContext: Error refreshing posts:", error);
    } finally {
      setRefreshing(false);
      console.log("PostContext: Finished refreshPosts.");
    }
  }, [user]);

  const likePost = async (postId) => {
    try {
      const result = await PostService.toggleLike(postId, user?.id);
      if (result.success) {
      
        setPosts((prevPosts) =>
          prevPosts.map((post) =>
            post.id === postId ? { ...post, isLiked: result.isLiked, likesCount: result.post.likesCount } : post
          )
        );
      }
      return result;
    } catch (error) {
      console.error('Error liking post:', error);
      return { success: false, error: 'Erro ao curtir post' };
    }
  };

  const addComment = async (postId, commentText) => {
    console.log("PostContext: addComment called with postId:", postId, "commentText:", commentText);
    console.log("PostContext: Current user state:", user);
    
    if (!user || !user.id || !user.username) {
      console.error("PostContext: addComment - User is not logged in or user data is incomplete.", user);
      return { success: false, error: 'Você precisa estar logado para adicionar um comentário.' };
    }
    
    console.log("PostContext: User verified, proceeding with addComment. User ID:", user.id, "Username:", user.username);
    
    try {
      const result = await PostService.addComment(postId, user.id, user.username, commentText);
      console.log("PostContext: addComment result from PostService:", result);
      
      if (result.success) {
      
        setPosts((prevPosts) =>
          prevPosts.map((post) =>
            post.id === postId ? { ...post, comments: [...post.comments, result.comment] } : post
          )
        );
        console.log("PostContext: Comment added to local state successfully.");
      }
      return result;
    } catch (error) {
      console.error("PostContext: Error adding comment:", error);
      return { success: false, error: 'Erro ao adicionar comentário' };
    }
  };

  const getUserPosts = async (userId) => {
    try {
      return await PostService.getUserPosts(userId, user?.id);
    } catch (error) {
      console.error('Error getting user posts:', error);
      return { success: false, error: 'Erro ao buscar posts do usuário' };
    }
  };

  const getPostById = async (postId) => {
    try {
      return await PostService.getPostById(postId, user?.id);
    } catch (error) {
      console.error('Error getting post by ID:', error);
      return { success: false, error: 'Erro ao buscar post' };
    }
  };

  const getUserStats = async (userId) => {
    try {
      return await PostService.getUserStats(userId);
    } catch (error) {
      console.error('Error getting user stats:', error);
      return { success: false, error: 'Erro ao buscar estatísticas do usuário' };
    }
  };

  const createPost = async (postData) => {
    try {
      console.log("PostContext: createPost - Starting post creation with data:", postData);
      const result = await PostService.createPost(postData);
      console.log("PostContext: createPost - PostService result:", result);
      if (result.success) {
        setPosts((prevPosts) => [result.post, ...prevPosts]);
        console.log("PostContext: createPost - Post added to state successfully.");
      }
      return result;
    } catch (error) {
      console.error("PostContext: createPost - Error creating post:", error);
      return { success: false, error: 'Erro ao criar post' };
    }
  };

  const value = {
    posts,
    loading,
    refreshing,
    refreshPosts,
    likePost,
    addComment,
    getUserPosts,
    getPostById,
    getUserStats,
    createPost,
    getPostComments: PostService.getPostComments,
  };

  return (
    <PostContext.Provider value={value}>
      {children}
    </PostContext.Provider>
  );
};


