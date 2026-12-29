/**
 * Represents a single parameterized SQL statement to execute inside a batch/transaction.
 */
export interface SqlStatement {
  sql: string;
  params: unknown[];
}

/**
 * Swappable database adapter interface implemented for Cloudflare D1 and local PostgreSQL.
 */
export interface DbAdapter {
  /**
   * Executes a parameterized SELECT query and returns all matching rows.
   *
   * @param sql Parameterized SQL query using `?` placeholders
   * @param params Ordered parameter values
   * @returns Array of typed result rows
   */
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;

  /**
   * Executes a parameterized SELECT query and returns the first row or `null`.
   *
   * @param sql Parameterized SQL query using `?` placeholders
   * @param params Ordered parameter values
   * @returns First matching row or `null`
   */
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;

  /**
   * Executes a single parameterized INSERT, UPDATE, or DELETE statement.
   *
   * @param sql Parameterized SQL statement using `?` placeholders
   * @param params Ordered parameter values
   * @returns Number of affected rows
   */
  execute(sql: string, params?: unknown[]): Promise<{ changes: number }>;

  /**
   * Executes multiple SQL statements atomically in a single batch or transaction.
   *
   * @param statements Ordered list of parameterized SQL statements
   */
  batch(statements: SqlStatement[]): Promise<void>;
}
