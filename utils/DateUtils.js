export const DateUtils = {
  formatTimestamp(timestamp) {
    if (!timestamp) return '';

    const now = new Date();
    const date = new Date(timestamp);
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) {
      return 'agora';
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours}h`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
      return `${diffInDays}d`;
    }

    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) {
      return `${diffInWeeks}sem`;
    }

    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  },

  formatFullDate(timestamp) {
    if (!timestamp) return '';

    const date = new Date(timestamp);
    return date.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },

  isToday(timestamp) {
    if (!timestamp) return false;

    const today = new Date();
    const date = new Date(timestamp);

    return today.toDateString() === date.toDateString();
  },

  isYesterday(timestamp) {
    if (!timestamp) return false;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const date = new Date(timestamp);

    return yesterday.toDateString() === date.toDateString();
  },

  isThisWeek(timestamp) {
    if (!timestamp) return false;

    const now = new Date();
    const date = new Date(timestamp);
    const diffInDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    return diffInDays < 7;
  },

  getTimeUntilExpiration(expirationTimestamp) {
    if (!expirationTimestamp) return null;

    const now = new Date();
    const expiration = new Date(expirationTimestamp);
    const diffInMs = expiration - now;

    if (diffInMs <= 0) {
      return {
        expired: true,
        hours: 0,
        minutes: 0
      };
    }

    const hours = Math.floor(diffInMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffInMs % (1000 * 60 * 60)) / (1000 * 60));

    return {
      expired: false,
      hours,
      minutes,
      totalMinutes: Math.floor(diffInMs / (1000 * 60))
    };
  },

  createExpirationTimestamp() {
    const expiration = new Date();
    expiration.setHours(expiration.getHours() + 24);
    return expiration.toISOString();
  },

  isExpired(timestamp) {
    if (!timestamp) return true;

    const now = new Date();
    const date = new Date(timestamp);

    return now > date;
  },

  formatDuration(seconds) {
    if (seconds < 60) {
      return `${seconds}s`;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes < 60) {
      return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  },

  getGreeting() {
    const hour = new Date().getHours();

    if (hour < 12) {
      return 'Bom dia';
    } else if (hour < 18) {
      return 'Boa tarde';
    } else {
      return 'Boa noite';
    }
  },

  toISOString(date = new Date()) {
    return date.toISOString();
  },

  fromString(dateString) {
    return new Date(dateString);
  }
};

