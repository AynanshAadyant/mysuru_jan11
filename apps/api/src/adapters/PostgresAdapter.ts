import type { Pool } from 'pg';
import type { DbAdapter, SqlStatement } from './DbAdapter.js';

/**
 * Translates SQLite-style `?` positional placeholders into PostgreSQL `$1, $2, ...` placeholders.
 *
 * @param sql SQL string using `?` placeholders
 * @returns SQL string using `$n` placeholders
 */
function toPgPlaceholders(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

/**
 * PostgreSQL implementation of `DbAdapter` for local development and integration testing.
 */
export class PostgresAdapter implements DbAdapter {
  private readonly pool: Pool;

  /**
   * Creates a PostgreSQL adapter wrapping a `pg.Pool` instance.
   *
   * @param pool Configured PostgreSQL connection pool
   */
  constructor(pool: Pool) {
    this.pool = pool;
  }

  /**
   * Executes a parameterized SELECT query against PostgreSQL and returns all rows.
   *
   * @param sql SQL query with `?` placeholders
   * @param params Bound parameter values
   * @returns Array of matching rows
   */
  public async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    const result = await this.pool.query(toPgPlaceholders(sql), params);
    return result.rows as T[];
  }

  /**
   * Executes a parameterized SELECT query against PostgreSQL and returns the first row or `null`.
   *
   * @param sql SQL query with `?` placeholders
   * @param params Bound parameter values
   * @returns First matching row or `null`
   */
  public async queryOne<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | null> {
    const result = await this.pool.query(toPgPlaceholders(sql), params);
    return (result.rows[0] as T | undefined) ?? null;
  }

  /**
   * Executes a single parameterized write statement against PostgreSQL.
   *
   * @param sql SQL statement with `?` placeholders
   * @param params Bound parameter values
   * @returns Affected row count
   */
  public async execute(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
    const result = await this.pool.query(toPgPlaceholders(sql), params);
    return { changes: result.rowCount ?? 0 };
  }

  /**
   * Executes multiple statements atomically inside a PostgreSQL `BEGIN / COMMIT` transaction.
   *
   * @param statements Ordered SQL statements to run in one transaction
   */
  public async batch(statements: SqlStatement[]): Promise<void> {
    if (statements.length === 0) return;
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      for (const stmt of statements) {
        await client.query(toPgPlaceholders(stmt.sql), stmt.params);
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
