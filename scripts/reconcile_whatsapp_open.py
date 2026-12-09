"""Offline: compare consented WhatsApp-open events with verified inbound receipts.

Input JSON: {'clicks':[{'event','ref','at'}],
 'conversations':null | [{'kind','confirmed','id','ref','at'}]}
Only import minimal data from an authorized, verified inbound export.
Do not import message bodies, customer contact information, sales or outbound events.
"""
from datetime import datetime, timedelta
import json
import re
import sys

REF = re.compile(r'LR-[A-Z0-9]{12}\Z')
WINDOW = timedelta(hours=24)

def ref_of(row):
    ref = row.get('ref')
    return ref if isinstance(ref, str) and REF.fullmatch(ref) else None

def time_of(row):
    parsed = datetime.fromisoformat(row['at'])
    if parsed.utcoffset() is None:
        raise ValueError('timestamps devem incluir fuso')
    return parsed

def reconcile(clicks, conversations):
    index = {}
    n_clicks = 0
    for row in clicks:
        if row.get('event') != 'whatsapp_open_click':
            continue
        at = time_of(row)
        n_clicks += 1
        ref = ref_of(row)
        if ref:
            index.setdefault(ref, []).append(at)

    out = dict(cliques=n_clicks, referencias_distintas=len(index),
               conversas_recebidas=None, conversas_com_referencia_correspondente=None,
               conversas_sem_correspondencia=None, referencias_que_geraram_conversa=None)
    if conversations is None:
        return out

    verified = {}
    for row in conversations:
        if row.get('kind') != 'inbound_conversation_start' or row.get('confirmed') is not True:
            continue
        id_ = row.get('id')
        if not isinstance(id_, str) or not id_:
            raise ValueError('falta identificador opaco de conversa confirmada')
        candidate = (ref_of(row), time_of(row))
        if id_ in verified and verified[id_] != candidate:
            raise ValueError('comprovantes conflitantes para a mesma conversa')
        verified[id_] = candidate
    matches = [ref for ref, at in verified.values()
               if any(t <= at <= t + WINDOW for t in index.get(ref, []))]
    out.update(conversas_recebidas=len(verified),
               conversas_com_referencia_correspondente=len(matches),
               conversas_sem_correspondencia=len(verified)-len(matches),
               referencias_que_geraram_conversa=len(set(matches)))
    return out

if __name__ == '__main__':
    inputs = json.load(sys.stdin)
    print(json.dumps(reconcile(inputs['clicks'], inputs['conversations']), ensure_ascii=False))
