import { ChatMessage, StoredUser, UserSession } from '../types';

const SESSION_KEY = 'catbot_session';
const USER_KEY = 'catbot_user';
const USERS_KEY = 'catbot_users';
const MESSAGES_KEY = 'catbot_messages';

export function getSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as UserSession) : null;
  } catch {
    return null;
  }
}

export function setSession(session: UserSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getUsers(): StoredUser[] {
  try {
    const rawList = localStorage.getItem(USERS_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed)) return parsed as StoredUser[];
    }
    const rawSingle = localStorage.getItem(USER_KEY);
    if (rawSingle) {
      const single = JSON.parse(rawSingle) as StoredUser;
      if (single && single.email) return [single];
    }
    return [];
  } catch {
    return [];
  }
}

export function findUserByEmail(email: string): StoredUser | null {
  const users = getUsers();
  const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (matched) return matched;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (raw) {
      const single = JSON.parse(raw) as StoredUser;
      if (single && single.email?.toLowerCase() === email.toLowerCase()) {
        return single;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveUser(user: StoredUser, previousEmail?: string): void {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    const users = getUsers();
    const targetEmail = (previousEmail || user.email).toLowerCase();
    const idx = users.findIndex((u) => u.email.toLowerCase() === targetEmail);
    if (idx >= 0) {
      users[idx] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

export function deleteAccountData(email?: string): void {
  try {
    if (email) {
      const users = getUsers().filter((u) => u.email.toLowerCase() !== email.toLowerCase());
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } else {
      localStorage.removeItem(USERS_KEY);
    }
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(MESSAGES_KEY);
  } catch {
    // ignore
  }
}

export function getSavedMessages(): ChatMessage[] | null {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as ChatMessage[];
    }
    return null;
  } catch {
    return null;
  }
}

export function saveMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
  } catch {
    // ignore
  }
}

export function clearSavedMessages(): void {
  try {
    localStorage.removeItem(MESSAGES_KEY);
  } catch {
    // ignore
  }
}

export function getTimeLabel(): string {
  const now = new Date();
  const h = now.getHours();
  const m = String(now.getMinutes()).padStart(2, '0');
  const period = h < 12 ? '오전' : '오후';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${hour12}:${m}`;
}
