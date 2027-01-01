"""Reconcile the synthetic procurement exercise against the service desk snapshot."""
from pathlib import Path
import sqlite3
import csv
import json
import sys

ROOT = Path(__file__).resolve().parent
LAB = ROOT / 'site' / 'enterprise'


def records(path):
    with path.open(encoding='utf-8', newline='') as handle:
        return list(csv.DictReader(handle))


def reconcile(orders, tickets):
    db = sqlite3.connect(':memory:')
    db.row_factory = sqlite3.Row
    try:
        db.executescript("""
        PRAGMA foreign_keys = ON;
        CREATE TABLE tickets(TicketID INTEGER PRIMARY KEY, Queue TEXT NOT NULL, Priority TEXT NOT NULL);
        CREATE TABLE orders(
            order_id INTEGER PRIMARY KEY, supplier TEXT NOT NULL, product TEXT NOT NULL,
            ordered INTEGER CHECK(ordered > 0), received INTEGER CHECK(received >= 0),
            billed INTEGER CHECK(billed > 0), unit_usd INTEGER CHECK(unit_usd > 0),
            ticket_id INTEGER REFERENCES tickets
        ) STRICT;
        """)
        db.executemany('INSERT INTO tickets VALUES(:TicketID,:Queue,:Priority)', tickets)
        db.executemany('INSERT INTO orders VALUES(:order_id,:supplier,:product,:ordered,:received,:billed,:unit_usd,NULLIF(:ticket_id,\'\'))', orders)
        db.executescript((LAB / 'match.sql').read_text(encoding='utf-8'))
        return [dict(r) for r in db.execute('SELECT * FROM reconciliation ORDER BY order_id')]
    finally:
        db.close()


def build():
    rows = reconcile(records(LAB / 'orders.csv'), records(ROOT / 'tickets.csv'))
    return 'const ledger = ' + json.dumps(rows, indent=2) + ';\n'


if __name__ == '__main__':
    target = LAB / 'ledger.js'
    if '--check' in sys.argv:
        if target.read_text(encoding='utf-8') != build():
            sys.exit('Run python enterprise.py to refresh the ledger')
    else:
        target.write_text(build(), encoding='utf-8')
