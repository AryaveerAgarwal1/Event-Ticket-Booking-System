export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

/** Internal representation that includes the password hash; never sent to clients. */
export interface UserWithPassword extends User {
  passwordHash: string;
}

/** The authenticated principal attached to a request. */
export interface AuthUser {
  id: number;
  role: Role;
}

export const toPublicUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});
