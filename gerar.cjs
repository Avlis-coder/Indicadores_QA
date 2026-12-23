'use strict';
// Gera somente os campos necessários para os indicadores públicos.
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process');
const {UNITS,headerRow,guessMap,normalizeSheet}=require('./normalizacao.cjs');
const configPath=path.resolve(process.argv[2]||'config.json');
if(!fs.existsSync(configPath))throw Error('Informe o caminho do arquivo config.json.');
const config=JSON.parse(fs.readFileSync(configPath,'utf8').replace(/^\uFEFF/,''));
const all=[], totals={};
for(const unit of UNITS){
  const item=config[unit];
  if(!item)continue;
  const file=path.resolve(path.dirname(configPath),item.arquivo);
  const result=cp.spawnSync(process.env.PYTHON||'python',[path.join(__dirname,'ler_xlsx.py'),file],{encoding:'utf8',maxBuffer:100*1024*1024});
  if(result.status!==0)throw Error('Falha ao ler '+file+'\n'+(result.stderr||result.error||''));
  const sheets=JSON.parse(result.stdout);
  const sheet=item.aba?sheets.find(s=>s.nome===item.aba):sheets[0];
  if(!sheet)throw Error('Aba não encontrada para '+unit);
  const matrix=sheet.linhas, hi=headerRow(matrix,unit), map=guessMap(matrix[hi],unit);
  if(item.mapeamento)Object.assign(map,item.mapeamento);
  if(map.date==null||map.date<0)throw Error('Data não mapeada em '+unit);
  const {records,validation}=normalizeSheet(matrix,hi,map,unit,unit,sheet.nome);
  totals[unit]={inspecoes:records.length,nc:validation.nc};
  all.push(...records);
}
// Identificadores de pessoas e entidades são substituídos por rótulos locais.
function aliases(key,prefix){
  const values=[...new Set(all.map(r=>r[key]).filter(v=>v&&v!=='NÃO INFORMADO'))].sort();
  return new Map(values.map((v,i)=>[v,prefix+' '+String(i+1).padStart(3,'0')]));
}
const parties=aliases('party','Entidade'), staff=aliases('staff','Conferente');
const oddProducts=new Map(),oddAddresses=new Map();
function safeIdentifier(value,pattern,map,prefix){
  if(!value||pattern.test(value))return value||'';
  if(!map.has(value))map.set(value,prefix+' '+String(map.size+1).padStart(3,'0'));
  return map.get(value);
}
const records=all.map((r,i)=>({
  id:'inspecao-'+(i+1),unit:r.unit,source:r.unit,
  date:r.date,month:r.month,year:r.year,week:r.week,weekday:r.weekday,hour:r.hour,
  party:parties.get(r.party)||'NÃO INFORMADO',staff:staff.get(r.staff)||'NÃO INFORMADO',
  product:['Pulmão','Picking'].includes(r.unit)?safeIdentifier(r.product,/^\d+$/,oddProducts,'Produto para revisão'):'',
  address:['Pulmão','Picking'].includes(r.unit)?safeIdentifier(r.address,/^\d{2}(?:\.\d{2}){1,4}$/,oddAddresses,'Endereço para revisão'):'',
  zone:r.zone,status:r.status,cat:r.cat,
  answers:r.answers.map(v=>['SIM','NAO'].includes(v)?v:''),multi:r.multi,payment:r.payment==='NÃO INFORMADO'?'NÃO INFORMADO':'Informado'
}));
const output=path.resolve(__dirname,'../github-pages/dados.js');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,'// Base publicada. Gerada por gerar.cjs.\nwindow.QA_DATA='+JSON.stringify({generatedAt:new Date().toISOString(),records})+';\n','utf8');
console.log(JSON.stringify(totals,null,2));
console.log('Base gerada em '+output);
