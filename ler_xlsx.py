"""Leitura local de planilhas XLSX usando a biblioteca padrão."""
import json
import sys
import re
import zipfile
import xml.etree.ElementTree as E

N = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
     'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}

def col_index(ref):
    n = 0
    for c in re.match(r'[A-Z]+', ref).group():
        n = n * 26 + ord(c) - 64
    return n - 1

def read(path):
    with zipfile.ZipFile(path) as z:
        def xml(name):
            return E.fromstring(z.read(name))
        shared = []
        if 'xl/sharedStrings.xml' in z.namelist():
            shared = [''.join(t.text or '' for t in si.findall('.//m:t', N))
                      for si in xml('xl/sharedStrings.xml').findall('m:si', N)]
        rel = {x.attrib['Id']: x.attrib['Target'] for x in xml('xl/_rels/workbook.xml.rels')}
        result = []
        for sh in xml('xl/workbook.xml').findall('m:sheets/m:sheet', N):
            target = rel[sh.attrib['{' + N['r'] + '}id']]
            target = target.lstrip('/') if target.startswith('/') else 'xl/' + target
            rows = []
            for row in xml(target).findall('m:sheetData/m:row', N):
                values = []
                for cell in row.findall('m:c', N):
                    i = col_index(cell.get('r'))
                    while len(values) <= i:
                        values.append(None)
                    v = cell.find('m:v', N)
                    value = v.text if v is not None else None
                    typ = cell.get('t')
                    if typ == 's' and value is not None:
                        value = shared[int(value)]
                    elif typ == 'inlineStr':
                        value = ''.join(t.text or '' for t in cell.findall('.//m:t', N))
                    elif typ not in ('str', 'e', 'b') and value is not None:
                        try:
                            value = float(value) if '.' in value else int(value)
                        except ValueError:
                            pass
                    values[i] = value
                if any(v is not None for v in values):
                    rows.append(values)
            result.append({'nome': sh.get('name'), 'linhas': rows})
        return result

if __name__ == '__main__':
    print(json.dumps(read(sys.argv[1]), ensure_ascii=True))
