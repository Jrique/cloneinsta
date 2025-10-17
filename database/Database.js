import * as SQLite from 'expo-sqlite';

class Database {
  constructor() {
    this.db = null;
    this.isInitialized = false;
  }

  async init() {
    if (this.isInitialized) return;

    try {
      this.db = await SQLite.openDatabaseAsync('instagram_clone.db');
      await this.createTables();
      this.isInitialized = true;
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  async createTables() {
    try {
      // Tabela de usuários
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          avatar TEXT,
          cep TEXT,
          address TEXT,
          complement TEXT,
          number TEXT,
          city TEXT,
          state TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Tabela de posts
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS posts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          username TEXT NOT NULL,
          user_avatar TEXT,
          image TEXT NOT NULL,
          caption TEXT,
          likes_count INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        );
      `);

      // Tabela de curtidas
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS likes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (post_id) REFERENCES posts (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(post_id, user_id)
        );
      `);

      // Tabela de comentários
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          username TEXT NOT NULL,
          text TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (post_id) REFERENCES posts (id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        );
      `);

      // Tabela de stories
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS stories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          username TEXT NOT NULL,
          user_avatar TEXT,
          image TEXT NOT NULL,
          type TEXT NOT NULL DEFAULT 'image',
          duration INTEGER,
          text TEXT,
          views_count INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          expires_at DATETIME NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users (id)
        );
      `);

      // Tabela de visualizações de stories
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS story_views (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          story_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (story_id) REFERENCES stories (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          UNIQUE(story_id, user_id)
        );
      `);

      console.log('All tables created successfully');
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  async getDatabase() {
    if (!this.isInitialized) {
      await this.init();
    }
    return this.db;
  }


  async runAsync(sql, params = []) {
    const db = await this.getDatabase();
    return await this._executeWithRetry(() => db.runAsync(sql, params));
  }

  async getFirstAsync(sql, params = []) {
    const db = await this.getDatabase();
    return await this._executeWithRetry(() => db.getFirstAsync(sql, params));
  }

  async getAllAsync(sql, params = []) {
    const db = await this.getDatabase();
    return await this._executeWithRetry(() => db.getAllAsync(sql, params));
  }

  async _executeWithRetry(operation, retries = 5, delay = 100) {
    for (let i = 0; i < retries; i++) {
      try {
        return await operation();
      } catch (error) {
        if (error.message.includes("database is locked") && i < retries - 1) {
          console.warn(`Database is locked, retrying in ${delay}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
        } else {
          throw error;
        }
      }
    }
  }

  async cleanExpiredStories() {
    const db = await this.getDatabase();
    return await this._executeWithRetry(() => db.runAsync("DELETE FROM stories WHERE expires_at < ?", [new Date().toISOString()]));
  }

  async resetDatabase() {
    const db = await this.getDatabase();
    return await this._executeWithRetry(async () => {
      await db.execAsync(`
        DROP TABLE IF EXISTS story_views;
        DROP TABLE IF EXISTS stories;
        DROP TABLE IF EXISTS comments;
        DROP TABLE IF EXISTS likes;
        DROP TABLE IF EXISTS posts;
        DROP TABLE IF EXISTS users;
      `);
      await this.createTables();
      console.log("Database reset successfully");
    });
  }
}

const database = new Database();

export default database;

