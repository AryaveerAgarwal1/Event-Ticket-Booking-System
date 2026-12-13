import type { DB } from '../db/database';
import type { Role, UserWithPassword } from '../domain/user';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

const toUser = (row: UserRow): UserWithPassword => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
});

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

/** Persistence for users. Knows SQL; knows nothing about HTTP or hashing. */
export class UserRepository {
  constructor(private readonly db: DB) {}

  create(user: NewUser): UserWithPassword {
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (@name, @email, @passwordHash, @role, @createdAt)`,
      )
      .run(user);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): UserWithPassword | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row ? toUser(row) : undefined;
  }

  findByEmail(email: string): UserWithPassword | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    return row ? toUser(row) : undefined;
  }
}
