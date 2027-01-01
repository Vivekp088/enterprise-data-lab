import sqlite3
import unittest
from enterprise import LAB, ROOT, records, reconcile, build


class EnterpriseTest(unittest.TestCase):
    def setUp(self):
        self.orders = records(LAB / 'orders.csv')
        self.tickets = records(ROOT / 'tickets.csv')

    def test_reconcile(self):
        rows = reconcile(self.orders, self.tickets)
        self.assertEqual([r['unsupported_usd'] for r in rows], [3500,0,2400,0,800,0])
        self.assertEqual([r['next_review'] for r in rows],
                         ['Receiving','Matched','Receiving','Matched','Purchasing','Matched'])
        self.assertEqual(rows[0]['queue'], 'Devices')
        self.assertEqual(sum(r['unsupported_usd'] for r in rows), 6700)

    def test_foreign_key(self):
        self.orders[0]['ticket_id'] = '999999'
        with self.assertRaises(sqlite3.IntegrityError):
            reconcile(self.orders, self.tickets)

    def test_duplicate(self):
        with self.assertRaises(sqlite3.IntegrityError):
            reconcile(self.orders + self.orders[:1], self.tickets)

    def test_artifact(self):
        self.assertEqual((LAB / 'ledger.js').read_text(encoding='utf-8'), build())

    def test_holdout(self):
        from statistics import mean, linear_regression
        rows = [r for r in self.tickets if r['Status'] == 'Resolved']
        train = [r for r in rows if r['OpenedMonth'] < '2026-05']
        test = [r for r in rows if r['OpenedMonth'] >= '2026-05']
        self.assertEqual(len(train) + len(test), 545)
        slope, intercept = linear_regression([int(r['TargetHours']) for r in train],
                                             [int(r['Hours']) for r in train])
        average = mean(int(r['Hours']) for r in train)

        def group(t):
            return mean(int(r['Hours']) for r in train
                        if (r['Queue'], r['Priority']) == (t['Queue'], t['Priority']))

        methods = [lambda t: average, group, lambda t: intercept + slope * int(t['TargetHours'])]
        scores = [mean(abs(int(t['Hours']) - predict(t)) for t in test) for predict in methods]
        self.assertEqual([round(s, 2) for s in scores], [6.39, 5.76, 5.65])
