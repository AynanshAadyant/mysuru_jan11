import type { DbAdapter, SqlStatement } from './DbAdapter.js';

/**
 * Cloudflare D1 implementation of `DbAdapter`.
 */
export class D1Adapter implements DbAdapter {
  private readonly db: D1Database;

  /**
   * Creates a D1 adapter wrapping a Cloudflare D1Database binding.
   *
   * @param db Cloudflare D1Database binding
   */
  constructor(db: D1Database) {
    this.db = db;
  }

  /**
   * Executes a parameterized SELECT query against D1 and returns all rows.
   *
   * @param sql SQL query with `?` placeholders
   * @param params Bound parameter values
   * @returns Array of matching rows
   */
  public async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    const result = await this.db
      .prepare(sql)
      .bind(...params)
      .all<T>();
    return result.results ?? [];
  }

  /**
   * Executes a parameterized SELECT query against D1 and returns the first row or `null`.
   *
   * @param sql SQL query with `?` placeholders
   * @param params Bound parameter values
   * @returns First matching row or `null`
   */
  public async queryOne<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | null> {
    const row = await this.db
      .prepare(sql)
      .bind(...params)
      .first<T>();
    return row ?? null;
  }

  /**
   * Executes a single parameterized write statement against D1.
   *
   * @param sql SQL statement with `?` placeholders
   * @param params Bound parameter values
   * @returns Affected row count
   */
  public async execute(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
    const result = await this.db
      .prepare(sql)
      .bind(...params)
      .run();
    return { changes: result.meta?.changes ?? 0 };
  }

  /**
   * Executes multiple statements atomically using D1's `db.batch()`.
   *
   * @param statements Ordered SQL statements to run in a single batch
   */
  public async batch(statements: SqlStatement[]): Promise<void> {
    if (statements.length === 0) return;
    const prepared = statements.map((stmt) => this.db.prepare(stmt.sql).bind(...stmt.params));
    await this.db.batch(prepared);
  }
}
