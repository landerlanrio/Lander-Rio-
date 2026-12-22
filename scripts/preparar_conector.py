"""Valida a origem e gera um pacote limpo. Sem rede ou publicação."""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from hashlib import sha256
import json
import package_organic as pack
import publicar as p

def main():
    args=ArgumentParser(description=__doc__)
    args.add_argument('--ativo',required=True,help='ID do deploy de produção atual, conferido na Netlify')
    args.add_argument('--manifesto-ativo',required=True,help='SHA-256 do manifesto publicado, obtido do domínio')
    args.add_argument('destino',type=Path,help='Pasta nova fora do repositório')
    c=args.parse_args()
    destino=c.destino.resolve()
    if c.ativo != p.BASE:
        raise SystemExit('A base mudou. Conferir a versão publicada e atualizar a candidata antes de continuar.')
    if c.manifesto_ativo != '362c277a5451365b58109b1327527566decb93d0b8e0bc91ad17000d0cab566a':
        raise SystemExit('Manifesto remoto divergente. Conciliar a base.')
    if destino.exists() or destino.is_relative_to(p.ROOT):
        raise SystemExit('Use uma pasta nova fora do repositório.')
    if p.local()==c.manifesto_ativo:
        raise SystemExit('Versão já publicada.')
    p.verificar_dependencias()
    with TemporaryDirectory() as tmp:
        pack.build(Path(tmp))
        arquivo=Path(tmp)/pack.NAME
        with ZipFile(arquivo) as z:
            for member in z.namelist():
                item=Path(member)
                if item.is_absolute() or '..' in item.parts or any(part.startswith('.') and part!='.nvmrc' for part in item.parts):
                    raise SystemExit('Item inesperado no arquivo.')
            destino.mkdir(mode=0o700,parents=True,exist_ok=False)
            z.extractall(destino)
        print(json.dumps({'site':p.ID,'base':p.BASE,'revisao':p.REVISION,
          'pacote_sha256':sha256(arquivo.read_bytes()).hexdigest(),'diretorio':str(destino)},ensure_ascii=False))
    print('Somente preparação. A autorização de publicação deve ser conferida separadamente.')
if __name__=='__main__': main()
