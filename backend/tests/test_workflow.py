"""Repeatable integration checks against an isolated temporary SQLite database.
Run from backend: python -m unittest discover -s tests -v
"""
import os
import tempfile
import unittest
from pathlib import Path

_temp = tempfile.TemporaryDirectory()
os.environ['DATABASE_PATH'] = str(Path(_temp.name) / 'test.db')
os.environ['DEMO_ADMIN_EMAIL'] = 'admin@demo.ac.in'
os.environ['DEMO_ADMIN_PASSWORD'] = 'Admin@123'
os.environ['DEMO_CITIZEN_EMAIL'] = 'citizen@demo.ac.in'
os.environ['DEMO_CITIZEN_PASSWORD'] = 'Citizen@123'
os.environ['SECRET_KEY'] = 'integration-tests-only-not-a-deployment-secret'
from fastapi.testclient import TestClient
from app.main import app

class Workflow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.client.__enter__()
        cls.admin = cls.login('admin@demo.ac.in','Admin@123')
        cls.citizen = cls.login('citizen@demo.ac.in','Citizen@123')

    @classmethod
    def tearDownClass(cls):
        cls.client.__exit__(None,None,None)
        from app.database import engine
        engine.dispose()
        _temp.cleanup()

    @classmethod
    def login(cls, identifier, password):
        r=cls.client.post('/api/auth/login',json={'identifier':identifier,'password':password})
        assert r.status_code == 200, r.text
        return {'Authorization':'Bearer '+r.json()['token']}

    def test_calculation(self):
        base={'area':1200,'zone':'A','usage_type':'Residential','previous_dues':0}
        r=self.client.post('/api/tax/calculate',json={**base,'overdue_months':3,'early_payment':False})
        self.assertEqual(r.status_code,200); self.assertEqual(r.json()['total_amount'],3816)
        r=self.client.post('/api/tax/calculate',json={**base,'overdue_months':0,'early_payment':True,'previous_dues':100})
        self.assertEqual(r.json()['total_amount'],3520)
        r=self.client.post('/api/tax/calculate',json={**base,'overdue_months':60,'early_payment':False})
        self.assertEqual(r.json()['penalty'],1728)

    def test_access_and_invalid_login(self):
        self.assertEqual(self.client.get('/api/admin/overview').status_code,401)
        self.assertEqual(self.client.get('/api/admin/overview',headers=self.citizen).status_code,403)
        self.assertEqual(self.client.post('/api/auth/login',json={'identifier':'citizen@demo.ac.in','password':'wrong'}).status_code,401)

    def test_register_property_and_payment(self):
        c=self.client
        form={'name':'Synthetic Test','mobile':'9876509876','email':'test-user@example.com','password':'Password@123','confirm_password':'Password@123'}
        r=c.post('/api/auth/register',json=form);self.assertEqual(r.status_code,200,r.text)
        self.assertEqual(c.post('/api/auth/register',json=form).status_code,409)
        user={'Authorization':'Bearer '+r.json()['token']}
        prop={'address':'123 Test Street','city':'Bengaluru','zone':'A','area':1200,'property_type':'Individual House','usage_type':'Residential'}
        r=c.post('/api/properties',json=prop,headers=user);self.assertEqual(r.status_code,201,r.text)
        p=r.json()['property']; pid=p['id']; public_id=p['property_id']
        self.assertEqual(c.get(f'/api/properties/{pid}',headers=self.citizen).status_code,403)
        r=c.put(f'/api/properties/{pid}',json={**prop,'area':1300},headers=user);self.assertEqual(r.status_code,200,r.text)
        r=c.post(f'/api/admin/tax-records/generate/{public_id}',headers=self.admin);self.assertEqual(r.status_code,200,r.text)
        self.assertEqual(c.post(f'/api/admin/tax-records/generate/{public_id}',headers=self.admin).status_code,409)
        dues=c.get('/api/tax/dues',headers=user).json()['dues']; self.assertEqual(len(dues),1)
        record=dues[0]['record_id'];amount=dues[0]['payable_now']
        self.assertEqual(c.post('/api/payments/pay',headers=user,json={'tax_record_id':record,'payment_mode':'invalid'}).status_code,400)
        r=c.post('/api/payments/pay',headers=user,json={'tax_record_id':record,'payment_mode':'UPI'});self.assertEqual(r.status_code,200,r.text)
        self.assertEqual(r.json()['payment']['amount'],amount)
        receipt=r.json()['payment']['receipt_number']
        self.assertEqual(c.post('/api/payments/pay',headers=user,json={'tax_record_id':record,'payment_mode':'UPI'}).status_code,409)
        self.assertEqual(c.get(f'/api/receipts/{receipt}/pdf',headers=user).content[:4],b'%PDF')
        self.assertEqual(c.get(f'/api/receipts/{receipt}',headers=self.citizen).status_code,403)
        self.assertEqual(c.put(f'/api/admin/tax-records/{record}',headers=self.admin,json={'previous_dues':99}).status_code,409)

    def test_ai_and_charts(self):
        c=self.client
        self.assertEqual(c.post('/api/ml/ask',headers=self.citizen,json={'question':'What is property tax?'}).status_code,200)
        self.assertEqual(c.get('/api/ml/risk/predictions',headers=self.admin).status_code,200)
        self.assertEqual(c.get('/api/ml/model-metrics',headers=self.admin).status_code,200)
        for endpoint in ['monthly-collections','paid-vs-pending','ontime-vs-late','property-types','zone-collection','monthly-trends']:
            self.assertEqual(c.get('/api/admin/charts/'+endpoint,headers=self.admin).status_code,200)
