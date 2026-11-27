"""
StagniSafe Database Migration Script
Safely adds missing columns to the SQLite database without destroying existing data.
Run from the backend/ directory: python migrate_db.py
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "stagni_safe.db")

def get_existing_columns(cursor, table):
    cursor.execute(f"PRAGMA table_info({table})")
    return {row[1] for row in cursor.fetchall()}

def add_column_if_missing(cursor, table, column, col_type, default=None):
    existing = get_existing_columns(cursor, table)
    if column not in existing:
        if default is not None:
            sql = f"ALTER TABLE {table} ADD COLUMN {column} {col_type} DEFAULT {default}"
        else:
            sql = f"ALTER TABLE {table} ADD COLUMN {column} {col_type}"
        cursor.execute(sql)
        print(f"  ✅ Added column: {table}.{column}")
        return True
    else:
        print(f"  ✔  Exists:       {table}.{column}")
        return False

def run_migration():
    print(f"\n🔧 StagniSafe DB Migration")
    print(f"   Database: {DB_PATH}")

    if not os.path.exists(DB_PATH):
        print("❌ Database not found! Start the backend server first to create it.")
        return False

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    print("\n📋 reports table:")
    # Columns in the SQLAlchemy Report model that may be missing from older DBs
    migrations_reports = [
        ("population_density",         "TEXT",    None),
        ("near_sensitive_location",    "INTEGER", "0"),
        ("estimated_water_depth",      "TEXT",    None),
        ("standing_duration_days",     "INTEGER", "1"),
        ("state",                      "TEXT",    "'Andhra Pradesh'"),
        ("district",                   "TEXT",    "'Krishna'"),
        ("municipality",               "TEXT",    "'Vijayawada Municipal Corporation'"),
        ("duplicate_of_id",            "TEXT",    None),
        ("rejection_reason",           "TEXT",    None),
        ("sla_due_date",               "DATETIME",None),
        ("resolution_timestamp",       "DATETIME",None),
        ("resolution_notes",           "TEXT",    None),
        ("assigned_officer_name",      "TEXT",    None),
    ]
    added = 0
    for col, ctype, default in migrations_reports:
        if add_column_if_missing(cur, "reports", col, ctype, default):
            added += 1

    print("\n📋 users table:")
    migrations_users = [
        ("assigned_ward",         "TEXT", None),
        ("assigned_municipality", "TEXT", None),
        ("assigned_district",     "TEXT", None),
        ("account_status",        "TEXT", "'active'"),
        ("preferred_language",    "TEXT", "'en'"),
    ]
    for col, ctype, default in migrations_users:
        if add_column_if_missing(cur, "users", col, ctype, default):
            added += 1

    print("\n📋 integration_configs table:")
    # Create if not exists (may not exist in older DBs)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS integration_configs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            provider_name TEXT NOT NULL,
            integration_type TEXT NOT NULL,
            enabled INTEGER DEFAULT 0,
            status_label TEXT DEFAULT 'pending_configuration',
            endpoint_url TEXT,
            config_metadata TEXT,
            last_sync_at DATETIME,
            last_error TEXT,
            delivery_logs TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    print("  ✔  integration_configs table ensured")

    conn.commit()
    conn.close()

    print(f"\n✅ Migration complete — {added} new column(s) added.")
    print("   Restart the backend server to apply changes.\n")
    return True

if __name__ == "__main__":
    run_migration()
