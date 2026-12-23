'use strict';
// Conversão de datas seriais do Excel para a geração local.
const XLSX={SSF:{parse_date_code(v){
  const d=new Date(Date.UTC(1899,11,30)+Math.round(v*86400)*1000);
  return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),H:d.getUTCHours(),M:d.getUTCMinutes(),S:d.getUTCSeconds()};
}}};
const UNITS=['Expedição','Transferência','Pulmão','Picking','Recebimento'];
const OWNERS={'Expedição':'Lazaro','Transferência':'Luciane','Recebimento':'Luciane','Picking':'Rafael','Pulmão':'Vandelson'};
const QA=['Separação','Quantidade','Avaria','Itens corretos','Embalagem','Identificação'];
const norm=v=>String(v??'').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const clean=v=>v==null||String(v).trim()===''?'Não informado':String(v).trim().replace(/\s+/g,' ');
const canon=v=>norm(v)||'NÃO INFORMADO';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
const num=v=>nf.format(v);
const pct=v=>v==null?'—':num(v*100)+'%';
const ratio=(a,b)=>b?a/b:null;
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dateObj=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
function parseDate(v){
  let d;
  if(typeof v==='number' && v>0 && v<2958466){
    const p=XLSX.SSF.parse_date_code(v);
    if(p) d=new Date(p.y,p.m-1,p.d,p.H,p.M,Math.floor(p.S));
  }else if(v instanceof Date) d=v;
  else if(typeof v==='string'){
    const s=v.trim(), b=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    const a=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if(b){d=new Date(+b[3],+b[2]-1,+b[1],+(b[4]||0),+(b[5]||0),+(b[6]||0));if(d.getDate()!=+b[1]||d.getMonth()!=+b[2]-1)return null}
    else if(a){d=new Date(+a[1],+a[2]-1,+a[3],+(a[4]||0),+(a[5]||0),+(a[6]||0));if(d.getDate()!=+a[3]||d.getMonth()!=+a[2]-1)return null}
  }
  return d&&!isNaN(d)&&d.getFullYear()>=1900&&d.getFullYear()<=9999?d:null;
}
function isoWeek(d){
  const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));
  const y=t.getUTCFullYear(), w=Math.ceil((((t-Date.UTC(y,0,1))/86400000)+1)/7);
  return y+'-S'+pad(w);
}
const equiv={
  party:{'QUALITEC':'QUALITECH','QUALITECH':'QUALITECH','SAAM':'SAAM TOWAGE','SAAM TOWAGE':'SAAM TOWAGE','SANTA IZABEL':'SANTA IZABEL ALIMENTOS LTDA','SANTA IZABEL ALIMENTOS LTDA':'SANTA IZABEL ALIMENTOS LTDA'},
  staff:{'MAGNO IGUAIBA':'MAGNO','MAGNO':'MAGNO'}
};
function canonical(v,kind){const k=canon(v);return equiv[kind]?.[k]||k}
const expRules=[
 ['Erro de conferência',/CONFERENCIA/],
 ['Falha/adequação de embalagem',/EMBALAGEM|SACOLA|LACRAD|VOLUMES/],
 ['Erro documental',/DOCUMENTAL|\bNF\b/],
 ['Divergência de item/produto',/NAO CONDIZ|ITEM QUE NAO CONSTAVA|SOBRA DE MATERIAL/]
];
const pulRules=[
 ['PEPS não realizado',/PEPS/],['Picking não realizado',/PICKING/],
 ['Endereço incorreto',/ENDERECO/],['Material misturado',/MISTURAD/],
 ['Material não localizado',/NAO LOCALIZAD|NAO ENCONTRAD/]
];
function category(v,unit){
  const s=norm(v);
  if(!s)return 'Não informado';
  if(unit==='Expedição')return expRules.find(([,r])=>r.test(s))?.[0]||'Outros';
  if(unit==='Pulmão')return pulRules.find(([,r])=>r.test(s))?.[0]||'Outros';
  if(unit==='Picking'){
    const known=pulRules.find(([,r])=>r.test(s));if(known)return known[0];
    if(/AVARIA|AVARIAD|DANIFIC/.test(s))return 'Avaria';
    if(/VENC|VALIDADE/.test(s))return 'Produto vencido';
    if(/QUANTIDADE/.test(s))return 'Quantidade incorreta';
    return 'Outros';
  }
  if(/FALT|FALTOU|FALTANDO/.test(s))return 'Falta de produto';
  if(/SOBRA|SOBROU/.test(s))return 'Sobra de produto';
  if(/AVARIA|AVARIAD|DANIFIC/.test(s))return 'Avaria';
  if(/VENC|VALIDADE/.test(s))return 'Validade';
  if(/CODIGO|ETIQUETA|IDENTIFIC/.test(s))return 'Identificação';
  if(/NF|NOTA|DOCUMENT/.test(s))return 'Erro documental';
  if(/INCORRETO|DIVERG|DIFERENTE/.test(s))return 'Divergência de item/produto';
  return 'Outros';
}
const specs={
  common:[['date','Data/hora',/CARIMBO|DATA.*HORA|DATA.*INSPE|^DATA$/]],
  'Expedição':[
    ['nf','Nota fiscal',/NOTA FISCAL|^NF$/],['party','Cliente/destino',/CLIENTE|DESTINO/],['staff','Conferente',/CONFERENTE|RESPONSAVEL/],
    ['q0','Separação',/SEPARADOS|SEPARACAO/],['q1','Quantidade',/QUANTIDADE/],['q2','Avaria',/SEM AVARIAS|AVARIA/],
    ['q3','Itens corretos',/CORRESPONDEM|EXATAMENTE/],['q4','Embalagem',/EMBALAGEM|LACRAD/],['q5','Identificação',/IDENTIFICADOS|IDENTIFICACAO/],
    ['status','Declaração de NC',/IDENTIFICADAS.*NAO CONFORM|FORAM.*NAO CONFORM/],['reason','Tipo de NC',/TIPOS? DE NAO CONFORM/],['payment','Forma de pagamento',/PAGAMENTO/]],
  'Transferência':[
    ['nf','Nota fiscal',/NOTA FISCAL|^NF$/],['staff','Conferente',/CONFERENTE|RESPONSAVEL/],['party','Loja de destino',/LOJA.*DESTINO/],
    ['q1','Quantidade',/QUANTIDADE/],['q2','Avaria',/BOAS CONDICOES|AVARIA/],['q4','Embalagem',/EMBALAGEM|EMBALADOS/],['q5','Identificação',/IDENTIFICACAO/],
    ['status','Declaração de divergência',/FORAM.*DIVERGENC|HOUVE.*DIVERGENC/],['reason','Tipo de divergência',/TIPO.*DIVERGENC/]],
  'Pulmão':[
    ['product','Código do produto',/^CODIGO (DO )?PRODUTO$|CODIGO DE BARRAS|^EAN$/],['address','Endereço inspecionado',/^ENDERECO( INSPECIONADO)?$/],
    ['correctAddress','Endereço correto',/ENDERECO CORRETO/],['foundProduct','Código encontrado',/CODIGO.*PRODUTO ENCONTRADO/],
    ['incorrectQty','Quantidade incorreta',/QUANTIDADE INCORRETA/],['expectedQty','Quantidade esperada',/QUANTIDADE ESPERADA/],
    ['damage','Tipos de avaria',/TIPOS?.*AVARIAS?/],['detail','Detalhe adicional',/REGISTRAR CADA|DESCREVA|OBSERVAC/],
    ['status','Situação',/SITUACAO|CONFORMIDADE DO PRODUTO/],['multi','Mais de uma NC',/MAIS DE UMA/],['reason','Não conformidade',/^NAO CONFORMIDADE$|TIPO.*CONFORM|MOTIVO/]],
  'Recebimento':[
    ['party','Fornecedor',/FORNECEDOR/],['nf','Nota fiscal',/NOTA FISCAL|^NF$/],['product','Código do produto',/CODIGO.*PRODUTO|EAN/],
    ['staff','Conferente',/CONFERENTE|RESPONSAVEL/],['status','Situação / houve divergência',/HOUVE.*DIVERG|HOUVE.*DIRG|SITUACAO|STATUS|CONFORMIDADE|PRODUTO CONFORME/],
    ['reason','Tipo de NC',/O PRODUTO ESTA|TIPO.*DIVERG|MOTIVO|TIPO.*CONFORM/],['detail','Descrição',/DESCREVA|DESCRICAO|OBSERVAC/],['payment','Forma de pagamento',/PAGAMENTO/],
    ...QA.map((q,i)=>['q'+i,q,new RegExp(['SEPARA','QUANTIDADE','AVARIA|BOAS CONDICOES','ITENS CORRETOS|CORRESPONDEM','EMBALAGEM','IDENTIFICACAO'][i])])]
};
specs.Picking=specs.Pulmão;
const fields=u=>[...specs.common,...specs[u]];
function guessMap(headers,u){
  const used=new Set(), m={};
  for(const [key,,re] of fields(u)){
    const i=headers.findIndex((h,j)=>!used.has(j)&&re.test(norm(h)));
    m[key]=i; if(i>=0)used.add(i);
  }
  // Posição conhecida apenas para o esquema de formulário correspondente.
  if(u==='Pulmão'&&headers.length>=6&&norm(headers[1]).includes('CODIGO')&&norm(headers[2]).includes('ENDERECO')){
    for(const [k,i] of Object.entries({date:0,product:1,address:2,status:3,multi:4,reason:5}))if(m[k]<0)m[k]=i;
  }
  if(u==='Recebimento'&&Object.values(m).every(i=>i<0)&&headers.length>=5){
    for(const [i,k] of receiptOrder.entries())if(i<headers.length)m[k]=i;
  }
  return m;
}
const receiptOrder=['date','party','nf','staff','q0','q1','q2','q3','q4','q5','reason','payment'];
function headerRow(matrix,u){
  let best=0,score=-1;
  matrix.slice(0,25).forEach((r,i)=>{
    const m=guessMap(r,u), n=Object.values(m).filter(x=>x>=0).length+(m.date>=0?3:0);
    if(n>score){score=n;best=i}
  });
  return best;
}
function unitGuess(name){
  const s=norm(name);
  return /TRANSFERENCIA/.test(s)?'Transferência':/PULMAO|ALOCACAO/.test(s)?'Pulmão':/PICKING/.test(s)?'Picking':/RECEBIMENTO/.test(s)?'Recebimento':'Expedição';
}
const storageUnit=u=>u==='Pulmão'||u==='Picking';
const addressPattern=/^\d{2}\.\d{2}/;
function identifier(v){return v==null?'':typeof v==='number'&&Number.isInteger(v)?String(v):String(v).trim().replace(/^(\d+)\.0+$/,'$1')}
function receiptStatus(v,answers,positiveQuestion=false){
  const s=norm(v);
  if(positiveQuestion&&['SIM','NAO'].includes(s))return s==='SIM'?'Conforme':'Não Conforme';
  if(['NAO','CORRETO','CONFORME','EM PERFEITO ESTADO','PERFEITO ESTADO','SIM CONFORME'].includes(s))return 'Conforme';
  if(['SIM','DIVERGENCIA','AVARIADO OU DIVERGENCIA','NAO CONFORME','AVARIADO'].includes(s))return 'Não Conforme';
  if(answers.includes('NAO'))return 'Não Conforme';
  if(answers.includes('SIM'))return 'Conforme';
  return 'Não informado';
}
function normalizeRow(row,map,unit,source,sheet,rowNo,positiveStatus=false){
  const get=k=>map[k]>=0?row[map[k]]:null;
  const flags=[], corrections=[];
  let product=identifier(get('product')), address=identifier(get('address'));
  if(storageUnit(unit)&&addressPattern.test(product)&&/^\d+(?:\.0+)?$/.test(address)){
    [product,address]=[address,product];flags.push('Colunas invertidas');corrections.push('Código e endereço trocados');
  }
  if(storageUnit(unit)&&(/^\d{14,}$/.test(product)||!/^\d+$/.test(product)))flags.push('Código anômalo');
  if(storageUnit(unit)&&address&&(!/^\d{2}(\.\d{2}){4}$/.test(address)||address==='01.08.30.06.02'))flags.push('Endereço para revisão');
  const d=parseDate(get('date'));if(!d)flags.push('Data inválida');
  const answers=QA.map((_,i)=>norm(get('q'+i)));
  let status='Não informado';
  if(unit==='Expedição'||unit==='Transferência'){
    const k=norm(get('status')), fail=answers.includes('NAO');
    status=fail||k==='SIM'?'Não Conforme':answers.includes('SIM')||k==='NAO'?'Conforme':'Não informado';
    if((k==='NAO'&&fail)||(k==='SIM'&&!fail))flags.push(unit==='Expedição'?'Inconsistência K × E–J':'Inconsistência declaração × checklist');
  }else if(storageUnit(unit)){
    const s=norm(get('status'));status=s==='CONFORME'?'Conforme':s==='NAO CONFORME'?'Não Conforme':'Não informado';
  }else status=receiptStatus(get('status'),answers,positiveStatus);
  if(status==='Não informado')flags.push('Situação não informada');
  const reason=String(get('reason')??'').trim(), detail=String(get('detail')??'').trim(),damage=String(get('damage')??'').trim();
  const text=[reason,damage,detail].filter(Boolean).join(' · ');
  const cat=status==='Não Conforme'?category(reason||damage||detail,unit):'Não se aplica';
  return {id:unit+'|'+source+'|'+sheet+'|'+rowNo,unit,sourceUnit:unit,source,sheet,rowNo,date:d?iso(d):'',month:d?iso(d).slice(0,7):'',year:d?d.getFullYear():'',week:d?isoWeek(d):'',weekday:d?((d.getDay()+6)%7):null,hour:d?d.getHours():null,
    party:canonical(get('party'),'party'),staff:canonical(get('staff'),'staff'),nf:identifier(get('nf')),product,address,zone:address.match(/^\d{2}\.\d{2}/)?.[0]||'Não informado',
    status,cat,detail:text,answers,multi:norm(get('multi'))==='SIM',payment:canon(get('payment')),flags,corrections,
    correctAddress:identifier(get('correctAddress')),foundProduct:identifier(get('foundProduct')),
    incorrectQty:identifier(get('incorrectQty')),expectedQty:identifier(get('expectedQty')),
    timestamp:d?iso(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()):'',
    originalProduct:identifier(get('product')),originalAddress:identifier(get('address')),originalStatus:clean(get('status')),
    originalParty:clean(get('party')),originalStaff:clean(get('staff')),originalAnswers:QA.map((_,i)=>clean(get('q'+i)))};
}
// A contagem de origem é calculada diretamente sobre as células mapeadas para conciliação.
function sourceNC(row,map,u,positiveStatus=false){
  const g=k=>norm(map[k]>=0?row[map[k]]:'');
  if(u==='Expedição'||u==='Transferência')return QA.some((_,i)=>g('q'+i)==='NAO')||g('status')==='SIM';
  if(storageUnit(u))return g('status')==='NAO CONFORME';
  return receiptStatus(g('status'),QA.map((_,i)=>g('q'+i)),positiveStatus)==='Não Conforme';
}
function normalizeSheet(matrix,hi,map,u,source,sheet){
  const records=[], rows=matrix.slice(hi+1);let expected=0;
  const statusHeader=norm(matrix[hi]?.[map.status]);
  const positiveStatus=u==='Recebimento'&&/CONFORMIDADE|PRODUTO CONFORME/.test(statusHeader)&&!/NAO CONFORM|DIVERG|HOUVE/.test(statusHeader);
  rows.forEach((r,i)=>{
    if(!r.some(v=>v!=null&&String(v).trim()!==''))return;
    if(sourceNC(r,map,u,positiveStatus))expected++;
    records.push(normalizeRow(r,map,u,source,sheet,hi+i+2,positiveStatus));
  });
  if(storageUnit(u)){
    const counts=new Map();
    const key=r=>r.date&&r.product&&r.address?[r.date,r.product,r.address].join('|'):'';
    records.forEach(r=>{const k=key(r);if(k)counts.set(k,(counts.get(k)||0)+1)});
    records.forEach(r=>{if(counts.get(key(r))>1)r.flags.push('Possível duplicidade')});
  }
  return {records,validation:{source,sheet,rows:records.length,nc:expected}};
}

module.exports={UNITS,headerRow,guessMap,normalizeSheet};
