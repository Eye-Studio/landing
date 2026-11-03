"""Local API and payment-state tests. No bank credentials or external requests."""
import copy
import http.client
import json
import tempfile
import threading
import unittest
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
import server


class BankHandler(BaseHTTPRequestHandler):
    payloads = {}
    registrations = {}
    calls = []

    def log_message(self, *_):
        pass

    def do_POST(self):
        from urllib.parse import parse_qs
        fields = {k: v[0] for k, v in parse_qs(self.rfile.read(int(self.headers['Content-Length'])).decode()).items()}
        type(self).calls.append((self.path, fields))
        if self.path.endswith('/register.do'):
            bank_id = 'bank-' + fields['orderNumber']
            self.registrations[bank_id] = fields
            result = {'orderId': bank_id, 'formUrl': 'https://ecomtest.sberbank.ru/checkout/' + bank_id}
        else:
            bank_id = fields['orderId']
            record = self.registrations[bank_id]
            result = copy.deepcopy(self.payloads.get(bank_id, {'orderNumber': record['orderNumber'], 'orderStatus': 0, 'amount': int(record['amount']), 'currency': '643'}))
        body = json.dumps(result).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class APITest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bank = ThreadingHTTPServer(('127.0.0.1', 0), BankHandler)
        threading.Thread(target=cls.bank.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.bank.shutdown()
        cls.bank.server_close()

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        cfg = server.load_config()
        cfg.update(db_path=str(Path(self.tmp.name) / 'test.db'), app_origin='http://127.0.0.1:5173', cookie_secure=False,
                   payments_enabled=False, payment_mode='disabled', sber_api_url=f'http://127.0.0.1:{self.bank.server_port}',
                   sber_user_name='test-merchant', sber_password='test-secret')
        self.state = server.AppState(cfg)
        self.app = server.EyeServer(('127.0.0.1', 0), self.state)
        threading.Thread(target=self.app.serve_forever, daemon=True).start()
        self.cookie = ''
        BankHandler.payloads = {}
        BankHandler.calls = []
        BankHandler.registrations = {}

    def tearDown(self):
        self.app.shutdown()
        self.app.server_close()
        self.tmp.cleanup()

    def request(self, method, path, data=None, *, cookie=None, origin='http://127.0.0.1:5173', csrf=True):
        headers = {'Content-Type': 'application/json'}
        if origin is not None:
            headers['Origin'] = origin
        if csrf:
            headers[server.CSRF_HEADER] = server.CSRF_HEADER_VALUE
        if cookie is None:
            cookie = self.cookie
        if cookie:
            headers['Cookie'] = cookie
        conn = http.client.HTTPConnection('127.0.0.1', self.app.server_port, timeout=5)
        conn.request(method, path, body=json.dumps(data) if data is not None else None, headers=headers)
        resp = conn.getresponse()
        result = json.loads(resp.read())
        if resp.getheader('Set-Cookie'):
            self.cookie = resp.getheader('Set-Cookie').split(';')[0]
        status = resp.status
        conn.close()
        return status, result

    def register(self, email='test@example.com'):
        status, result = self.request('POST', '/api/auth/register', {'name': 'Test Client', 'email': email, 'password': 'a-strong-test-password', 'phone': '+79991234567', 'company': 'Test LLC'})
        self.assertEqual(status, 201, result)
        return result['user']

    def enable_bank(self):
        self.state.config.update(payments_enabled=True, payment_mode='sber_hosted')

    def create_order(self, plan='fullstack'):
        status, result = self.request('POST', '/api/payments', {'planId': plan, 'amount': 1})
        self.assertEqual(status, 201, result)
        return result['order']

    def paid_payload(self, order):
        row = self.state.db.execute('SELECT * FROM orders WHERE id=?', (order['id'],), fetchone=True)
        return row['bank_order_id'], {'orderNumber': order['id'], 'orderStatus': 2, 'amount': row['amount'], 'currency': '643'}

    def test_auth_persistence_hashing_logout_and_validation(self):
        self.assertEqual(self.request('GET', '/api/account')[0], 401)
        user = self.register('Mixed@Example.COM')
        self.assertEqual(user['email'], 'mixed@example.com')
        self.assertNotIn('password_hash', user)
        saved = self.state.db.execute('SELECT * FROM users', fetchone=True)
        self.assertNotEqual(saved['password_hash'], 'a-strong-test-password')
        self.assertEqual(self.state.db.execute('SELECT * FROM sessions', fetchone=True)['token_hash'], server.hash_token(self.cookie.split('=', 1)[1]))
        cookie = self.cookie
        self.assertEqual(self.request('GET', '/api/account')[1]['orders'], [])
        self.assertEqual(self.request('POST', '/api/auth/logout', {})[0], 200)
        self.assertEqual(self.request('GET', '/api/account', cookie=cookie)[0], 401)
        self.assertEqual(self.request('POST', '/api/auth/login', {'email': 'mixed@example.com', 'password': 'wrong'})[0], 401)
        self.assertEqual(self.request('POST', '/api/auth/login', {'email': 'mixed@example.com', 'password': 'a-strong-test-password'})[0], 200)
        # Reopening the same database retains the customer.
        self.assertEqual(server.Database(self.state.config['db_path']).execute('SELECT COUNT(*) n FROM users', fetchone=True)['n'], 1)
        self.assertEqual(self.request('POST', '/api/auth/register', {'name':'A', 'email':'new@example.com', 'password':'short', 'phone':'+79991234567'})[0], 400)

    def test_csrf_and_disabled_payments(self):
        self.assertEqual(self.request('POST', '/api/auth/register', {}, origin='https://evil.example')[0], 403)
        self.assertEqual(self.request('POST', '/api/auth/register', {}, csrf=False)[0], 403)
        self.assertEqual(self.request('POST', '/api/auth/register', {}, origin=None)[0], 403)
        self.register()
        self.assertFalse(self.request('GET', '/api/config')[1]['paymentsEnabled'])
        self.assertEqual(self.request('POST', '/api/payments', {'planId':'fullstack'})[0], 503)
        self.assertEqual(len(BankHandler.calls), 0)

    def test_price_pending_and_repeated_settlement(self):
        self.register(); self.enable_bank()
        order = self.create_order()
        self.assertEqual(order['amount'], 10_000_000)  # API and bank use kopecks
        bank_id, payload = self.paid_payload(order)
        self.assertEqual(self.request('POST', f"/api/payments/{order['id']}/refresh", {})[1]['subscription'], None)
        status, retry = self.request('POST', '/api/payments', {'planId':'fullstack'})
        self.assertEqual(status, 200)
        self.assertEqual(retry['order']['id'], order['id'])
        BankHandler.payloads[bank_id] = payload
        status, paid = self.request('POST', f"/api/payments/{order['id']}/refresh", {})
        self.assertEqual(status, 200, paid)
        self.assertEqual(paid['order']['status'], 'paid')
        expiry = paid['subscription']['currentPeriodEnd']
        again = self.request('POST', f"/api/payments/{order['id']}/refresh", {})[1]
        self.assertEqual(again['subscription']['currentPeriodEnd'], expiry)
        self.assertEqual(self.request('GET', '/api/account')[1]['subscription']['status'], 'active')
        self.assertEqual(self.request('POST', '/api/payments', {'planId':'studio'})[0], 409)

    def test_amount_currency_and_order_reference_must_match(self):
        self.register(); self.enable_bank(); order = self.create_order()
        bank_id, payload = self.paid_payload(order)
        for field, wrong in [('amount',1), ('currency','840'), ('currency',''), ('orderNumber','wrong')]:
            BankHandler.payloads[bank_id] = {**payload, field:wrong}
            status, body = self.request('POST', f"/api/payments/{order['id']}/refresh", {})
            self.assertEqual(status, 409, (field, body))
            self.assertIsNone(self.request('GET', '/api/account')[1]['subscription'])
        BankHandler.payloads[bank_id] = {**payload, 'orderId':'different-bank-order'}
        self.assertEqual(self.request('POST', f"/api/payments/{order['id']}/refresh", {})[0], 409)

    def test_cross_user_order_isolation(self):
        self.register(); self.enable_bank(); order = self.create_order()
        self.request('POST', '/api/auth/logout', {})
        self.register('other@example.com')
        self.assertEqual(self.request('POST', f"/api/payments/{order['id']}/refresh", {})[0], 403)
        self.assertEqual(self.request('GET', '/api/account')[1]['orders'], [])

    def test_expired_subscription_and_calendar_month(self):
        user = self.register()
        self.state.db.execute("INSERT INTO subscriptions VALUES (?, 'fullstack', 'active', '2020-01-01T00:00:00Z', '2020-01-01T00:00:00Z')", (user['id'],))
        self.assertEqual(self.request('GET', '/api/account')[1]['subscription']['status'], 'expired')
        january = datetime(2028, 1, 31, tzinfo=timezone.utc)
        self.assertEqual(server.add_one_calendar_month(january).day, 29)

    def test_cookie_flags_and_expired_session(self):
        self.state.config['cookie_secure'] = True
        token = server.hash_token('expired')
        user = self.register()
        self.state.db.execute("INSERT INTO sessions VALUES (?, ?, '2000-01-01T00:00:00Z', '1999-01-01T00:00:00Z')", (token,user['id']))
        self.assertEqual(self.request('GET', '/api/account', cookie='eye_session=expired')[0], 401)
        cookie = server.EyeHandler._session_cookie(type('H', (), {'state':self.state})(), 'token')
        for flag in ['HttpOnly', 'SameSite=Lax', 'Secure']:
            self.assertIn(flag, cookie)

    def test_parallel_create_and_settlement_are_single_use(self):
        from concurrent.futures import ThreadPoolExecutor
        self.register(); self.enable_bank()
        with ThreadPoolExecutor(max_workers=4) as pool:
            responses = list(pool.map(lambda _: self.request('POST', '/api/payments', {'planId':'fullstack'}), range(4)))
        self.assertEqual(sum(status == 201 for status, _ in responses), 1, responses)
        self.assertTrue(all(status in (200, 201, 409) for status, _ in responses))
        self.assertEqual(len(BankHandler.registrations), 1)
        row = self.state.db.execute('SELECT * FROM orders', fetchone=True)
        order = server.order_public(row)
        bank_id, payload = self.paid_payload(order)
        BankHandler.payloads[bank_id] = payload
        with ThreadPoolExecutor(max_workers=3) as pool:
            settled = list(pool.map(lambda _: self.request('POST', f"/api/payments/{order['id']}/refresh", {}), range(3)))
        self.assertTrue(all(status == 200 for status, _ in settled), settled)
        self.assertEqual(len({body['subscription']['currentPeriodEnd'] for _, body in settled}), 1)

    def test_failed_registration_retains_intent_and_blocks_duplicate(self):
        self.register(); self.enable_bank()
        with patch.object(self.state.payments, 'register_order', side_effect=server.SberAdapterError('timeout')):
            self.assertEqual(self.request('POST', '/api/payments', {'planId':'fullstack'})[0], 502)
        rows = self.state.db.execute('SELECT * FROM orders', fetchall=True)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['status'], 'registration_unknown')
        self.assertEqual(rows[0]['amount'], 10_000_000)
        self.assertEqual(self.request('POST', '/api/payments', {'planId':'fullstack'})[0], 409)
        self.assertEqual(len(BankHandler.registrations), 0)

    def test_background_reconcile_without_return_redirect(self):
        self.register(); self.enable_bank(); order = self.create_order()
        bank_id, payload = self.paid_payload(order)
        BankHandler.payloads[bank_id] = payload
        server.reconcile_pending_orders(self.state)
        account = self.request('GET', '/api/account')[1]
        self.assertEqual(account['orders'][0]['status'], 'paid')
        expiry = account['subscription']['currentPeriodEnd']
        server.reconcile_pending_orders(self.state)
        self.assertEqual(self.request('GET', '/api/account')[1]['subscription']['currentPeriodEnd'], expiry)

    def test_payment_configuration_requires_explicit_enable(self):
        with patch.dict('os.environ', {'SBER_API_URL':'https://ecomtest.sberbank.ru/ecomm/gw/partner/api/v1', 'SBER_USER_NAME':'merchant','SBER_PASSWORD':'secret','SBER_PAYMENTS_ENABLED':'false'}):
            self.assertFalse(server.load_config()['payments_enabled'])
        with patch.dict('os.environ', {'SBER_API_URL':'https://evil.example', 'SBER_USER_NAME':'merchant','SBER_PASSWORD':'secret','SBER_PAYMENTS_ENABLED':'true'}):
            self.assertFalse(server.load_config()['payments_enabled'])


if __name__ == '__main__':
    unittest.main()
