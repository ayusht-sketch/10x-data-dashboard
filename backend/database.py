import re
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "dashboard.db"


def _connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        "CREATE TABLE IF NOT EXISTS _meta_tables ("
        "name TEXT PRIMARY KEY, "
        "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)"
    )
    return conn


def _sanitize(name):
    cleaned = re.sub(r"\W+", "_", name.strip()).strip("_")
    if not cleaned:
        cleaned = "col"
    if cleaned[0].isdigit():
        cleaned = f"c_{cleaned}"
    return cleaned.lower()


def _sanitize_columns(headers):
    seen = {}
    result = []
    for h in headers:
        base = _sanitize(h)
        if base in seen:
            seen[base] += 1
            result.append(f"{base}_{seen[base]}")
        else:
            seen[base] = 0
            result.append(base)
    return result


def create_table(table_name, headers):
    """Create a table from CSV column headers. Drops existing table with the same name."""
    table = _sanitize(table_name)
    columns = _sanitize_columns(headers)
    col_defs = ", ".join(f'"{c}" TEXT' for c in columns)

    with _connect() as conn:
        conn.execute(f'DROP TABLE IF EXISTS "{table}"')
        conn.execute(f'CREATE TABLE "{table}" ({col_defs})')
        conn.execute(
            "INSERT INTO _meta_tables (name, created_at) VALUES (?, CURRENT_TIMESTAMP) "
            "ON CONFLICT(name) DO UPDATE SET created_at=CURRENT_TIMESTAMP",
            (table,),
        )
        conn.commit()
    return table, columns


def insert_rows(table_name, headers, rows):
    """Insert a list of rows (each a list/tuple of values) into the table."""
    table = _sanitize(table_name)
    columns = _sanitize_columns(headers)
    col_list = ", ".join(f'"{c}"' for c in columns)
    placeholders = ", ".join("?" for _ in columns)
    sql = f'INSERT INTO "{table}" ({col_list}) VALUES ({placeholders})'

    normalized = [tuple(row) + (None,) * (len(columns) - len(row)) if len(row) < len(columns)
                  else tuple(row)[:len(columns)] for row in rows]

    with _connect() as conn:
        conn.executemany(sql, normalized)
        conn.commit()
    return len(normalized)


def read_all(table_name):
    """Return all rows from the table as a list of dicts."""
    table = _sanitize(table_name)
    with _connect() as conn:
        cursor = conn.execute(f'SELECT * FROM "{table}"')
        return [dict(row) for row in cursor.fetchall()]


def get_columns(table_name):
    """Return the list of column names for a table."""
    table = _sanitize(table_name)
    with _connect() as conn:
        cursor = conn.execute(f'PRAGMA table_info("{table}")')
        return [row["name"] for row in cursor.fetchall()]


def list_tables():
    """Return all user tables, newest first."""
    with _connect() as conn:
        cursor = conn.execute(
            "SELECT name FROM sqlite_master "
            "WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\'"
        )
        tables = {row["name"] for row in cursor.fetchall()}
        cursor = conn.execute(
            "SELECT name FROM _meta_tables ORDER BY created_at DESC, name ASC"
        )
        ordered = [row["name"] for row in cursor.fetchall() if row["name"] in tables]
        leftover = sorted(tables - set(ordered))
        return ordered + leftover


def get_latest_table():
    """Return the name of the most recently created table, or None."""
    tables = list_tables()
    return tables[0] if tables else None


def table_exists(table_name):
    table = _sanitize(table_name)
    with _connect() as conn:
        cursor = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (table,)
        )
        return cursor.fetchone() is not None


if __name__ == "__main__":
    headers = ["First Name", "Last Name", "Age", "Email Address"]
    rows = [
        ["Ada", "Lovelace", 36, "ada@example.com"],
        ["Alan", "Turing", 41, "alan@example.com"],
    ]
    table, cols = create_table("people", headers)
    inserted = insert_rows("people", headers, rows)
    print(f"Table: {table}")
    print(f"Columns: {get_columns('people')}")
    print(f"Inserted {inserted} rows")
    print(f"Data: {read_all('people')}")
