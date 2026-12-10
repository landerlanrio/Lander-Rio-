from reconcile_whatsapp_open import reconcile
import unittest

A = 'LR-TEST00000001'
B = 'LR-TEST00000002'
def click(ref=A,event='whatsapp_open_click',at='2026-12-08T10:00:00-03:00'):
    return dict(ref=ref,event=event,at=at)
def inbound(ref=A,id='opaque-1',at='2026-12-08T14:00:00Z',**kw):
    return dict(dict(ref=ref,id=id,at=at,kind='inbound_conversation_start',confirmed=True),**kw)

class Reconciliation(unittest.TestCase):
    def test_no_source(self):
        self.assertIsNone(reconcile([click()],None)['conversas_recebidas'])
    def test_empty_source(self):
        self.assertEqual(reconcile([click()],[])['conversas_recebidas'],0)
    def test_valid_inbound(self):
        self.assertEqual(reconcile([click()], [inbound()])['conversas_com_referencia_correspondente'],1)
    def test_before_click(self):
        self.assertEqual(reconcile([click()], [inbound(at='2026-12-08T12:59:59Z')])['conversas_sem_correspondencia'],1)
    def test_at_boundary(self):
        self.assertEqual(reconcile([click()], [inbound(at='2026-12-09T13:00:00Z')])['conversas_com_referencia_correspondente'],1)
    def test_after_boundary(self):
        self.assertEqual(reconcile([click()], [inbound(at='2026-12-09T13:00:01Z')])['conversas_sem_correspondencia'],1)
    def test_repeat_clicks(self):
        r=reconcile([click(),click(),click(B)], [inbound()]); self.assertEqual((r['cliques'],r['referencias_distintas'],r['referencias_que_geraram_conversa']),(3,2,1))
    def test_repeat_receipts(self):
        self.assertEqual(reconcile([click()], [inbound(),inbound()])['conversas_recebidas'],1)
    def test_no_double_counted_reference(self):
        r=reconcile([click()], [inbound(),inbound(id='opaque-2')]); self.assertEqual((r['conversas_com_referencia_correspondente'],r['referencias_que_geraram_conversa']),(2,1))
    def test_unknown_or_invalid_ref(self):
        self.assertEqual(reconcile([click(),click('SENSITIVE')],[inbound(B),inbound('SENSITIVE',id='opaque-2')])['conversas_sem_correspondencia'],2)
    def test_outbound_assumed_or_other_events(self):
        r=reconcile([click(event='cta_interaction')],[inbound(kind='outbound'),inbound(confirmed=False)]); self.assertEqual((r['cliques'],r['conversas_recebidas']),(0,0))
    def test_conflict_fails_closed(self):
        with self.assertRaises(ValueError): reconcile([click()],[inbound(),inbound(B)])
    def test_timezone_required(self):
        with self.assertRaises(ValueError): reconcile([click(at='2026-12-08T10:00:00')],None)
