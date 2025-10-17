import database from '../database/Database';

class StoryService {

  async createStory(storyData) {
    try {
      console.log("StoryService.createStory called with:", storyData);
      
      const { userId, username, userAvatar, uri, type, duration, text } = storyData;
      
      if (!userId || !username || !uri || !type) {
        console.error("Missing required fields:", { userId, username, uri, type });
        return { 
          success: false, 
          error: "Dados obrigatórios não fornecidos" 
        };
      }
      
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      console.log("Inserting story into database...");
      
      const result = await database.runAsync(
        `INSERT INTO stories (user_id, username, user_avatar, image, type, duration, text, expires_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, username, userAvatar || null, uri, type, duration || null, text || null, expiresAt.toISOString()]
      );

      console.log("Story inserted with ID:", result.lastInsertRowId);

      const newStory = await database.getFirstAsync(
        "SELECT * FROM stories WHERE id = ?",
        [result.lastInsertRowId]
      );

      console.log("Retrieved new story:", newStory);

      if (!newStory) {
        console.error("Failed to retrieve created story");
        return { 
          success: false, 
          error: "Erro ao recuperar story criado" 
        };
      }

      const formattedStory = await this.formatStory(newStory);
      console.log("Formatted story:", formattedStory);

      return { 
        success: true, 
        story: formattedStory 
      };
    } catch (error) {
      console.error("Error creating story:", error);
      return { 
        success: false, 
        error: `Erro ao criar story: ${error.message}` 
      };
    }
  }

  async getStories(currentUserId = null) {
    try {

      await this.cleanExpiredStories();

      const query = `
        SELECT s.*, 
               COUNT(sv.id) as views_count,
               CASE WHEN usv.user_id IS NOT NULL THEN 1 ELSE 0 END as has_viewed
        FROM stories s
        LEFT JOIN story_views sv ON s.id = sv.story_id
        LEFT JOIN story_views usv ON s.id = usv.story_id AND usv.user_id = ?
        WHERE s.expires_at > datetime('now')
        GROUP BY s.id
        ORDER BY s.created_at ASC
      `;

      const stories = await database.getAllAsync(query, [currentUserId]);

      const groupedStories = this.groupStoriesByUser(stories, currentUserId);

      return { 
        success: true, 
        stories: groupedStories 
      };
    } catch (error) {
      console.error('Error getting stories:', error);
      return { 
        success: false, 
        error: 'Erro ao carregar stories' 
      };
    }
  }

  async getUserStories(userId, currentUserId = null) {
    try {
      await this.cleanExpiredStories();

      const query = `
        SELECT s.*, 
               COUNT(sv.id) as views_count,
               CASE WHEN usv.user_id IS NOT NULL THEN 1 ELSE 0 END as has_viewed
        FROM stories s
        LEFT JOIN story_views sv ON s.id = sv.story_id
        LEFT JOIN story_views usv ON s.id = usv.story_id AND usv.user_id = ?
        WHERE s.user_id = ? AND s.expires_at > datetime('now')
        GROUP BY s.id
        ORDER BY s.created_at ASC
      `;

      const stories = await database.getAllAsync(query, [currentUserId, userId]);

      const formattedStories = await Promise.all(
        stories.map(story => this.formatStory(story))
      );

      return { 
        success: true, 
        stories: formattedStories 
      };
    } catch (error) {
      console.error('Error getting user stories:', error);
      return { 
        success: false, 
        error: 'Erro ao carregar stories do usuário' 
      };
    }
  }

  async viewStory(storyId, userId) {
    try {
      const existingView = await database.getFirstAsync(
        'SELECT id FROM story_views WHERE story_id = ? AND user_id = ?',
        [storyId, userId]
      );

      if (!existingView) {
        await database.runAsync(
          'INSERT INTO story_views (story_id, user_id) VALUES (?, ?)',
          [storyId, userId]
        );

        const viewsCount = await database.getFirstAsync(
          'SELECT COUNT(*) as count FROM story_views WHERE story_id = ?',
          [storyId]
        );

        await database.runAsync(
          'UPDATE stories SET views_count = ? WHERE id = ?',
          [viewsCount.count, storyId]
        );
      }

      const updatedStory = await database.getFirstAsync(
        `SELECT s.*, 
                COUNT(sv.id) as views_count,
                CASE WHEN usv.user_id IS NOT NULL THEN 1 ELSE 0 END as has_viewed
         FROM stories s
         LEFT JOIN story_views sv ON s.id = sv.story_id
         LEFT JOIN story_views usv ON s.id = usv.story_id AND usv.user_id = ?
         WHERE s.id = ?
         GROUP BY s.id`,
        [userId, storyId]
      );

      return { 
        success: true, 
        story: await this.formatStory(updatedStory) 
      };
    } catch (error) {
      console.error('Error viewing story:', error);
      return { 
        success: false, 
        error: 'Erro ao visualizar story' 
      };
    }
  }

  async deleteStory(storyId, userId) {
    try {

      const story = await database.getFirstAsync(
        'SELECT user_id FROM stories WHERE id = ?',
        [storyId]
      );

      if (!story || story.user_id !== userId) {
        return { 
          success: false, 
          error: 'Você não tem permissão para deletar este story' 
        };
      }

      await database.runAsync('DELETE FROM story_views WHERE story_id = ?', [storyId]);
      
      await database.runAsync('DELETE FROM stories WHERE id = ?', [storyId]);

      return { success: true };
    } catch (error) {
      console.error('Error deleting story:', error);
      return { 
        success: false, 
        error: 'Erro ao deletar story' 
      };
    }
  }

  async getStoryViewers(storyId, userId) {
    try {
      const story = await database.getFirstAsync(
        'SELECT user_id FROM stories WHERE id = ?',
        [storyId]
      );

      if (!story || story.user_id !== userId) {
        return { 
          success: false, 
          error: 'Você não tem permissão para ver os visualizadores' 
        };
      }

      const viewers = await database.getAllAsync(
        `SELECT u.id, u.username, u.name, u.avatar, sv.viewed_at
         FROM story_views sv
         JOIN users u ON sv.user_id = u.id
         WHERE sv.story_id = ?
         ORDER BY sv.viewed_at DESC`,
        [storyId]
      );

      return { 
        success: true, 
        viewers: viewers.map(viewer => ({
          id: viewer.id,
          username: viewer.username,
          name: viewer.name,
          avatar: viewer.avatar,
          viewedAt: viewer.viewed_at,
        }))
      };
    } catch (error) {
      console.error('Error getting story viewers:', error);
      return { 
        success: false, 
        error: 'Erro ao carregar visualizadores' 
      };
    }
  }

  async cleanExpiredStories() {
    try {
      const now = new Date().toISOString();
      await database.runAsync('DELETE FROM stories WHERE expires_at < ?', [now]);
    } catch (error) {
      console.error('Error cleaning expired stories:', error);
    }
  }

  groupStoriesByUser(stories, currentUserId) {
    const grouped = {};
    
    stories.forEach(story => {
      if (!grouped[story.user_id]) {
        grouped[story.user_id] = {
          userId: story.user_id,
          username: story.username,
          userAvatar: story.user_avatar,
          stories: [],
          hasUnviewed: false,
        };
      }
      
      grouped[story.user_id].stories.push(story);
      
      if (!story.has_viewed && story.user_id !== currentUserId) {
        grouped[story.user_id].hasUnviewed = true;
      }

      if (story.user_id === currentUserId && !story.has_viewed) {
        grouped[story.user_id].hasUnviewed = true;
      }
    });


    Object.values(grouped).forEach(userGroup => {
      userGroup.stories.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateA.getTime() - dateB.getTime();
      });
    });

    return Object.values(grouped).sort((a, b) => {
      if (a.hasUnviewed && !b.hasUnviewed) return -1;
      if (!a.hasUnviewed && b.hasUnviewed) return 1;
      

      const aOldest = new Date(a.stories[0].created_at);
      const bOldest = new Date(b.stories[0].created_at);
      return aOldest - bOldest;
    });
  }

  getStoryStats(story) {
    const now = new Date();
    const expiresAt = new Date(story.expiresAt);
    const hoursRemaining = Math.max(0, Math.floor((expiresAt - now) / (1000 * 60 * 60)));
    
    return {
      viewsCount: story.viewsCount || 0,
      hoursRemaining,
      isExpired: hoursRemaining === 0,
    };
  }

  async formatStory(story) {
    if (!story) return null;

    return {
      id: story.id,
      userId: story.user_id,
      username: story.username,
      userAvatar: story.user_avatar,
      uri: story.image,
      type: story.type,
      duration: story.duration,
      text: story.text,
      viewsCount: story.views_count || 0,
      hasViewed: Boolean(story.has_viewed),
      createdAt: story.created_at,
      expiresAt: story.expires_at,
    };
  }
}

export default new StoryService();

