import database from '../database/Database';

const AsyncStorage = {
  _data: {},
  setItem: async (key, value) => {
    return new Promise((resolve) => {
      AsyncStorage._data[key] = value;
      resolve(null);
    });
  },
  getItem: async (key) => {
    return new Promise((resolve) => {
      resolve(AsyncStorage._data[key] || null);
    });
  },
  removeItem: async (key) => {
    return new Promise((resolve) => {
      delete AsyncStorage._data[key];
      resolve(null);
    });
  },
};

const USER_STORAGE_KEY = 'currentUser';

class AuthService {
  constructor() {
    this.currentUser = null;
    console.log("AuthService: Constructor - currentUser initialized to null.");
    this.loadCurrentUserFromStorage();
  }

  async loadCurrentUserFromStorage() {
    try {
      const userJson = await AsyncStorage.getItem(USER_STORAGE_KEY);
      if (userJson) {
        this.currentUser = JSON.parse(userJson);
        console.log("AuthService: User loaded from storage:", this.currentUser);
      }
    } catch (error) {
      console.error("AuthService: Error loading user from storage:", error);
    }
  }

  async saveCurrentUserToStorage(user) {
    try {
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      console.log("AuthService: User saved to storage:", user);
    } catch (error) {
      console.error("AuthService: Error saving user to storage:", error);
    }
  }

  async removeCurrentUserFromStorage() {
    try {
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
      console.log("AuthService: User removed from storage.");
    } catch (error) {
      console.error("AuthService: Error removing user from storage:", error);
    }
  }

  async register(userData) {
    try {
      const { username, email, password, name, avatar, cep, address, complement, number, city, state } = userData;
      const finalAvatar = avatar || 'https://cdn-icons-png.flaticon.com/512/12225/12225881.png';


      const existingUser = await database.getFirstAsync(
        'SELECT id FROM users WHERE username = ? OR email = ?',
        [username, email]
      );

      if (existingUser) {
        console.log("AuthService: Register - User or email already exists.");
        return { 
          success: false, 
          error: 'Usuário ou email já existe' 
        };
      }

      const result = await database.runAsync(
        `INSERT INTO users (username, email, password, name, avatar, cep, address, complement, number, city, state) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [username, email, password, name, finalAvatar, cep, address, complement, number, city, state]
      );

      const newUser = await database.getFirstAsync(
        'SELECT * FROM users WHERE id = ?',
        [result.lastInsertRowId]
      );

      this.currentUser = this.formatUser(newUser);
      await this.saveCurrentUserToStorage(this.currentUser);
      console.log("AuthService: Register - New user registered and set as currentUser:", this.currentUser);

      return { 
        success: true, 
        user: this.currentUser 
      };
    } catch (error) {
      console.error('AuthService: Error registering user:', error);
      return { 
        success: false, 
        error: 'Erro ao registrar usuário' 
      };
    }
  }

  async login(identifier, password) {
    try {
      const user = await database.getFirstAsync(
        'SELECT * FROM users WHERE (username = ? OR email = ?) AND password = ?',
        [identifier, identifier, password]
      );

      if (!user) {
        console.log("AuthService: Login - Invalid credentials.");
        return { 
          success: false, 
          error: 'Credenciais inválidas' 
        };
      }

      this.currentUser = this.formatUser(user);
      await this.saveCurrentUserToStorage(this.currentUser);
      console.log("AuthService: Login - User logged in and set as currentUser:", this.currentUser);

      return { 
        success: true, 
        user: this.currentUser 
      };
    } catch (error) {
      console.error('AuthService: Error logging in:', error);
      return { 
        success: false, 
        error: 'Erro ao fazer login' 
      };
    }
  }

  async logout() {
    console.log("AuthService: Logout - Clearing currentUser.");
    this.currentUser = null;
    await this.removeCurrentUserFromStorage();
    return { success: true };
  }

  async getCurrentUser() {
    if (this.currentUser === null) {
      await this.loadCurrentUserFromStorage();
    }
    console.log("AuthService: getCurrentUser - Returning currentUser:", this.currentUser);
    return this.currentUser;
  }

  isLoggedIn() {
    console.log("AuthService: isLoggedIn - currentUser is:", this.currentUser !== null);
    return this.currentUser !== null;
  }

  async updateProfile(userId, updateData) {
    try {
      const { name, avatar, cep, address, complement, number, city, state } = updateData;

      await database.runAsync(
        `UPDATE users SET name = ?, avatar = ?, cep = ?, address = ?, complement = ?, number = ?, city = ?, state = ? 
         WHERE id = ?`,
        [name, avatar, cep, address, complement, number, city, state, userId]
      );

      const updatedUser = await database.getFirstAsync(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );

      if (this.currentUser && this.currentUser.id === userId) {
        this.currentUser = this.formatUser(updatedUser);
        await this.saveCurrentUserToStorage(this.currentUser);
        console.log("AuthService: UpdateProfile - currentUser updated:", this.currentUser);
      }

      return { 
        success: true, 
        user: this.formatUser(updatedUser) 
      };
    } catch (error) {
      console.error('AuthService: Error updating profile:', error);
      return { 
        success: false, 
        error: 'Erro ao atualizar perfil' 
      };
    }
  }

  async getUserById(userId) {
    try {
      const user = await database.getFirstAsync(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );

      if (!user) {
        console.log("AuthService: getUserById - User not found for ID:", userId);
        return { 
          success: false, 
          error: 'Usuário não encontrado' 
        };
      }
      console.log("AuthService: getUserById - User found for ID:", userId, this.formatUser(user));
      return { 
        success: true, 
        user: this.formatUser(user) 
      };
    } catch (error) {
      console.error('AuthService: Error getting user by ID:', error);
      return { 
        success: false, 
        error: 'Erro ao buscar usuário' 
      };
    }
  }

  async searchUsers(searchTerm) {
    try {
      const users = await database.getAllAsync(
        'SELECT * FROM users WHERE username LIKE ? OR name LIKE ? LIMIT 20',
        [`%${searchTerm}%`, `%${searchTerm}%`]
      );
      console.log("AuthService: searchUsers - Found users:", users.map(user => user.username));
      return { 
        success: true, 
        users: users.map(user => this.formatUser(user)) 
      };
    } catch (error) {
      console.error('AuthService: Error searching users:', error);
      return { 
        success: false, 
        error: 'Erro ao buscar usuários' 
      };
    }
  }

  async checkUsernameAvailability(username) {
    try {
      const user = await database.getFirstAsync(
        'SELECT id FROM users WHERE username = ?',
        [username]
      );
      console.log("AuthService: checkUsernameAvailability - Username '" + username + "' available:", !user);
      return { 
        success: true, 
        available: !user 
      };
    } catch (error) {
      console.error('AuthService: Error checking username availability:', error);
      return { 
        success: false, 
        error: 'Erro ao verificar disponibilidade' 
      };
    }
  }

  async checkEmailAvailability(email) {
    try {
      const user = await database.getFirstAsync(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );
      console.log("AuthService: checkEmailAvailability - Email '" + email + "' available:", !user);
      return { 
        success: true, 
        available: !user 
      };
    } catch (error) {
      console.error('AuthService: Error checking email availability:', error);
      return { 
        success: false, 
        error: 'Erro ao verificar disponibilidade' 
      };
    }
  }

  formatUser(user) {
    if (!user) {
      console.log("AuthService: formatUser - Input user is null.");
      return null;
    }
    console.log("AuthService: formatUser - Formatting user:", user.id, user.username);
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      cep: user.cep,
      address: user.address,
      complement: user.complement,
      number: user.number,
      city: user.city,
      state: user.state,
      createdAt: user.created_at,
    };
  }

  async resetPassword(email, newPassword) {
    try {
      const user = await database.getFirstAsync(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (!user) {
        return { success: false, error: 'Usuário não encontrado para o e-mail fornecido.' };
      }

      await database.runAsync(
        'UPDATE users SET password = ? WHERE id = ?',
        [newPassword, user.id]
      );

      return { success: true, message: 'Senha redefinida com sucesso.' };
    } catch (error) {
      console.error('AuthService: Error resetting password:', error);
      return { success: false, error: 'Erro ao redefinir senha.' };
    }
  }


  async forgotPassword(email) {
    try {
      const user = await database.getFirstAsync(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (!user) {
        return { success: false, error: 'E-mail não encontrado.' };
      }

      return { success: true, message: 'E-mail verificado com sucesso.' };
    } catch (error) {
      console.error('AuthService: Error in forgotPassword:', error);
      return { success: false, error: 'Erro ao verificar e-mail.' };
    }
  }
}

export default new AuthService();

