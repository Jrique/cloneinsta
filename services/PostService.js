import database from '../database/Database';

class PostService {
  constructor() {
  
    this.getPostComments = this.getPostComments.bind(this);
    this.formatComment   = this.formatComment.bind(this);
  }

  
  async createPost(postData) {
    try {
      console.log("PostService: createPost - Starting with postData:", postData);
      const { userId, username, userAvatar, image, caption } = postData;

      console.log("PostService: createPost - Extracted values:", {
        userId, username, userAvatar, image, caption
      });

      const result = await database.runAsync(
        `INSERT INTO posts (user_id, username, user_avatar, image, caption) 
         VALUES (?, ?, ?, ?, ?)`,
        [userId, username, userAvatar, image, caption]
      );

      console.log("PostService: createPost - Database insert result:", result);

      
      const newPost = await database.getFirstAsync(
        'SELECT * FROM posts WHERE id = ?',
        [result.lastInsertRowId]
      );

      console.log("PostService: createPost - New post retrieved:", newPost);

      const formattedPost = this.formatPost(newPost);
      console.log("PostService: createPost - Formatted post:", formattedPost);

      return {
        success: true,
        post: formattedPost
      };
    } catch (error) {
      console.error('PostService: createPost - Error creating post:', error);
      return {
        success: false,
        error: 'Erro ao criar post'
      };
    }
  }

  
  async getPosts(userId = null, limit = 50) {
    try {
      console.log("PostService: getPosts - Starting with userId:", userId, "limit:", limit);
      const query = `
        SELECT p.*,
               u.avatar as user_avatar,
               COUNT(l.id) as likes_count,
               CASE WHEN ul.user_id IS NOT NULL THEN 1 ELSE 0 END as is_liked
        FROM posts p
        LEFT JOIN users u ON p.user_id = u.id
        LEFT JOIN likes l ON p.id = l.post_id
        LEFT JOIN likes ul ON p.id = ul.post_id AND ul.user_id = ?
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT ?
      `;

      const posts = await database.getAllAsync(query, [userId, limit]);
      console.log("PostService: getPosts - Raw posts from database:", posts);

      const formattedPosts = posts.map(post => this.formatPost(post));
      console.log("PostService: getPosts - Formatted posts:", formattedPosts);

      return {
        success: true,
        posts: formattedPosts
      };
    } catch (error) {
      console.error('PostService: getPosts - Error getting posts:', error);
      return {
        success: false,
        error: 'Erro ao carregar posts'
      };
    }
  }

  
  async getUserPosts(targetUserId, currentUserId = null) {
    try {
      const query = `
        SELECT p.*,
               u.avatar as user_avatar,
               COUNT(l.id) as likes_count,
               CASE WHEN ul.user_id IS NOT NULL THEN 1 ELSE 0 END as is_liked
        FROM posts p
        LEFT JOIN users u ON p.user_id = u.id
        LEFT JOIN likes l ON p.id = l.post_id
        LEFT JOIN likes ul ON p.id = ul.post_id AND ul.user_id = ?
        WHERE p.user_id = ?
        GROUP BY p.id
        ORDER BY p.created_at DESC
      `;

      const posts = await database.getAllAsync(query, [currentUserId, targetUserId]);
      const formattedPosts = posts.map(post => this.formatPost(post));

      return {
        success: true,
        posts: formattedPosts
      };
    } catch (error) {
      console.error('Error getting user posts:', error);
      return {
        success: false,
        error: 'Erro ao carregar posts do usuário'
      };
    }
  }


  async toggleLike(postId, userId) {
    try {
      const existingLike = await database.getFirstAsync(
        'SELECT id FROM likes WHERE post_id = ? AND user_id = ?',
        [postId, userId]
      );

      if (existingLike) {
        await database.runAsync(
          'DELETE FROM likes WHERE post_id = ? AND user_id = ?',
          [postId, userId]
        );
      } else {
        await database.runAsync(
          'INSERT INTO likes (post_id, user_id) VALUES (?, ?)',
          [postId, userId]
        );
      }

  
      const likesCountRow = await database.getFirstAsync(
        'SELECT COUNT(*) as count FROM likes WHERE post_id = ?',
        [postId]
      );
      await database.runAsync(
        'UPDATE posts SET likes_count = ? WHERE id = ?',
        [likesCountRow.count, postId]
      );

      const updatedPost = await database.getFirstAsync(
        `SELECT p.*,
                COUNT(l.id) as likes_count,
                CASE WHEN ul.user_id IS NOT NULL THEN 1 ELSE 0 END as is_liked
         FROM posts p
         LEFT JOIN likes l ON p.id = l.post_id
         LEFT JOIN likes ul ON p.id = ul.post_id AND ul.user_id = ?
         WHERE p.id = ?
         GROUP BY p.id`,
        [userId, postId]
      );

      return {
        success: true,
        post: this.formatPost(updatedPost),
        isLiked: !existingLike
      };
    } catch (error) {
      console.error('Error toggling like:', error);
      return {
        success: false,
        error: 'Erro ao curtir post'
      };
    }
  }

  async addComment(postId, userId, username, text) {
    try {
      const result = await database.runAsync(
        'INSERT INTO comments (post_id, user_id, username, text) VALUES (?, ?, ?, ?)',
        [postId, userId, username, text]
      );

      const newComment = await database.getFirstAsync(
        'SELECT * FROM comments WHERE id = ?',
        [result.lastInsertRowId]
      );

      return {
        success: true,
        comment: this.formatComment(newComment)
      };
    } catch (error) {
      console.error('Error adding comment:', error);
      return {
        success: false,
        error: 'Erro ao adicionar comentário'
      };
    }
  }

  
  async getPostComments(postId) {
    try {
      const comments = await database.getAllAsync(
        'SELECT c.*, u.avatar as user_avatar FROM comments c JOIN users u ON c.user_id = u.id WHERE c.post_id = ? ORDER BY c.created_at ASC',
        [postId]
      );

      return {
        success: true,
        comments: comments.map(comment => this.formatComment(comment))
      };
    } catch (error) {
      console.error('Error getting comments:', error);
      return {
        success: false,
        error: 'Erro ao carregar comentários'
      };
    }
  }

  async deletePost(postId, userId) {
    try {
    
      const post = await database.getFirstAsync(
        'SELECT user_id FROM posts WHERE id = ?',
        [postId]
      );

      if (!post || post.user_id !== userId) {
        return {
          success: false,
          error: 'Você não tem permissão para deletar este post'
        };
      }

      await database.runAsync('DELETE FROM comments WHERE post_id = ?', [postId]);
      await database.runAsync('DELETE FROM likes WHERE post_id = ?', [postId]);
      await database.runAsync('DELETE FROM posts WHERE id = ?', [postId]);

      return { success: true };
    } catch (error) {
      console.error('Error deleting post:', error);
      return {
        success: false,
        error: 'Erro ao deletar post'
      };
    }
  }

  async getUserStats(userId) {
    try {
      const postsCount = await database.getFirstAsync(
        'SELECT COUNT(*) as count FROM posts WHERE user_id = ?',
        [userId]
      );

      const totalLikes = await database.getFirstAsync(
        'SELECT COUNT(*) as count FROM likes l JOIN posts p ON l.post_id = p.id WHERE p.user_id = ?',
        [userId]
      );

      const totalComments = await database.getFirstAsync(
        'SELECT COUNT(*) as count FROM comments c JOIN posts p ON c.post_id = p.id WHERE p.user_id = ?',
        [userId]
      );

      return {
        success: true,
        stats: {
          postsCount: postsCount.count,
          totalLikes: totalLikes.count,
          totalComments: totalComments.count,
        }
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        success: false,
        error: 'Erro ao carregar estatísticas'
      };
    }
  }

  formatPost(post) {
    if (!post) return null;
    return {
      id: post.id,
      userId: post.user_id,
      username: post.username,
      userAvatar: post.user_avatar,
      image: post.image,
      caption: post.caption,
      likesCount: post.likes_count || 0,
      isLiked: Boolean(post.is_liked),
      comments: [],
      createdAt: post.created_at,
    };
  }

  formatComment(comment) {
    if (!comment) return null;
    return {
      id: comment.id,
      postId: comment.post_id,
      userId: comment.user_id,
      username: comment.username,
      userAvatar: comment.user_avatar,
      text: comment.text,
      createdAt: comment.created_at,
    };
  }


  async getPostById(postId, currentUserId = null) {
    try {
      const query = `
        SELECT p.*,
               u.avatar as user_avatar,
               COUNT(l.id) as likes_count,
               CASE WHEN ul.user_id IS NOT NULL THEN 1 ELSE 0 END as is_liked
        FROM posts p
        LEFT JOIN users u ON p.user_id = u.id
        LEFT JOIN likes l ON p.id = l.post_id
        LEFT JOIN likes ul ON p.id = ul.post_id AND ul.user_id = ?
        WHERE p.id = ?
        GROUP BY p.id
      `;

      const post = await database.getFirstAsync(query, [currentUserId, postId]);

      if (!post) {
        return { success: false, error: 'Post não encontrado' };
      }

      return {
        success: true,
        post: this.formatPost(post)
      };
    } catch (error) {
      console.error('Error getting post by ID:', error);
      return {
        success: false,
        error: 'Erro ao buscar post'
      };
    }
  }
}

export default new PostService();
