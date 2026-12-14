"""Consistent SQLite backup. Run: python scripts/backup.py [destination]."""
import sqlite3, sys
from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = root / 'backend/instance/tax_platform.db'
dst = Path(sys.argv[1]) if len(sys.argv)>1 else root / 'backend/instance/tax_platform_backup.db'
if not src.exists(): raise SystemExit(f'Database does not exist: {src}')
if src.resolve() == dst.resolve(): raise SystemExit('Destination must differ from source')
with sqlite3.connect(src) as a, sqlite3.connect(dst) as b: a.backup(b)
print(f'Backup written to {dst}')
