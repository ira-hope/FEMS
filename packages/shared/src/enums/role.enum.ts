// Application user roles for authorization.

// Used in JWT, guards, and @Roles().
export enum UserRole {
  ADMIN = 'admin',
  INSPECTOR = 'inspector',
  /** Standard end-user account. */
  USER = 'user',
}
