export type AppRoute = 'landing' | 'chat' | 'login' | 'register' | 'account';

export interface UserSession {
  uid?: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  provider?: 'google' | 'password';
}

export interface StoredUser extends UserSession {
  password: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  time: string;
  isDefaultRichWelcome?: boolean;
}
