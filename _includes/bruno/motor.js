/* Consultas sobre agregados públicos. Sin red, historial externo ni consultas libres. */
function BrunoReportes(d, hoy) {
  'use strict';
  const meses='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const norm = s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|jun|jul|ago|sep|sept|oct|nov|dic)\s*[-—–]\s*(?=[a-z])/g,'$1 a ')
    .replace(/sice[\s‐‑–-]*tac/g,'sicetac').replace(/(?<=\d)[.,](?=\d{3}\b)/g,'')
    .replace(/\bsetiembre\b/g,'septiembre').replace(/[^a-z0-9%]+/g,' ').trim();
  const num=(v,places=0)=>Number(v).toLocaleString('es-CO',{maximumFractionDigits:places,minimumFractionDigits:places});
  const money=v=>`$${num(v)}`;
  const pct=(v,dec=1)=>`${num(Math.abs(v),dec)} %`;
  const first=str=>str.charAt(0).toUpperCase()+str.slice(1);
  const human=s=>s.toLowerCase().split(' ').map(w=>['de','del','la','los','las','y'].includes(w)?w:first(w)).join(' ').replace(/^la /,'La ').replace(/^los /,'Los ').replace(/^las /,'Las ');
  const latest=values=>Object.keys(values).sort().at(-1);
  // Bogotá determina las fechas relativas. El corte de cada fuente se mantiene aparte.
  const calendario=(hoy||new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date())).slice(0,7).replace('-','');
  const combustible=d.fuelDate.slice(0,7).replace('-','');
  const current=d.cut.slice(0,4), prior=String(+current-1), endMonth=d.cut.slice(4);
  const windowName=endMonth==='01'?'enero':`enero–${meses[Number(endMonth)-1]}`;
  const date=p=>`${meses[Number(p.slice(4))-1]} de ${p.slice(0,4)}`;
  const shortDate=p=>`${first(meses[+p.slice(4)-1].slice(0,3))} ${p.slice(0,4)}`;
  const when=(a,b)=>a===b?date(b):(a.slice(0,4)===b.slice(0,4)?`${meses[+a.slice(4)-1]}–${date(b)}`:`${date(a)} a ${date(b)}`);
  const seq=(p,n)=>{const ord=Number(p.slice(0,4))*12+Number(p.slice(4))-1+n; return String(Math.floor(ord/12))+String(ord%12+1).padStart(2,'0')};
  const aliases={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,sept:9,oct:10,nov:11,dic:12};
  meses.forEach((m,i)=>aliases[m]=i+1);
  const span=(a,b)=>{let list=[];for(let p=a;p<=b&&list.length<37;p=seq(p,1))list.push(p);return list};
  const longTitle={score:'Scorecard RNDC',sice:'Transporte de carga en Colombia',top:'Top 50 de rutas',balance:'Cargue y descargue',diesel:'Simulador de diésel',ports:'Capitales y puertos',cap:'Índice por capital',access:'Accesos logísticos de Bogotá',acpm:'Serie de ACPM'};
  const urls=k=>`https://atiemppo.com/reportes/${d.reports[k].id}/`;
  const source=k=>({key:k,name:longTitle[k]||d.reports[k].name,url:urls(k)});
  const meta={name:'Definiciones y fuentes',url:'https://atiemppo.com/reportes/definiciones/'};
  const biblioteca={name:'Ver los reportes',url:'https://atiemppo.com/reportes/'};
  const suggestions=[`¿Cuántos viajes hubo en ${date(d.cut)}?`,'¿Qué rutas mueven más viajes?','¿Qué pasa si el diésel sube $2.000 de Bogotá a Barranquilla?'];
  const answer=(kind,title,body,keys=[],opts={})=>({kind,title,body,sources:keys.map(k=>typeof k==='string'?source(k):k),next:[],...opts});
  const clarify=(title,body,next=suggestions,keys=[],context=null)=>answer('aclarar',title,body,keys,{next,context});
  const missing=(body,keys,next=suggestions,ctx=null)=>answer('sin_dato','No tengo ese dato confirmado',body,keys,{next,context:ctx});
  const presupuesto='presupuesto-transporte-2027';
  const example={
    score:[`¿Cuántos viajes intermunicipales hubo en ${date(d.cut)}?`,'¿Y si incluyo los urbanos?','¿Cuántas toneladas se movieron este año?'],
    sice:[`¿Cuántos viajes en vacío hubo en ${date(d.cut)}?`,'¿Cómo cambió el SICE-TAC nacional?'],
    top:['¿Qué rutas tienen más viajes?','Viajes de Bogotá a Cartagena'],ports:['Viajes pagados de Bogotá a Cartagena','Valor pagado de Cali a Buenaventura'],
    balance:['Cargues y descargues en Buenaventura','¿Cuántos cargues 3S3 hubo en Bogotá?'],
    diesel:['¿Y si el ACPM sube $2.000 de Bogotá a Barranquilla?','Simula un alza de $1.000 de Bogotá a Medellín'],
    cap:['Índice SICETAC de Bogotá','Índice SICETAC de Medellín'],acpm:[`¿Cuánto costó el galón de ACPM en ${date(latest(d.acpm))}?`,`Precio del ACPM en ${date(seq(latest(d.acpm),-1))}`],
    access:['¿Cuántos viajes entraron a Bogotá?','¿Cuántas toneladas salieron de Bogotá?'],
    'perfil-rutas-sicetac':['¿Cuáles son las rutas SICETAC más largas desde Antioquia?','¿Cuáles son las rutas SICETAC más largas de Colombia?']
  };
  if(d.reports[presupuesto]?.soloFicha)example[presupuesto]=[
    '¿Cómo simulo el costo de mi viaje?', '¿Dónde están las 100 rutas del presupuesto 2027?'
  ];
  const muestras=(typeof muestrasDeBruno==='function'?muestrasDeBruno:require('./muestras.js'))({
    d,norm,answer,missing,example,source,meses,date,when,first});
  const townList=d.towns.map(([code,name,dep],i)=>({code,i,dep:human(dep),name:({'11001000':'Bogotá','13001000':'Cartagena','54001000':'Cúcuta'})[code]||human(name)}));
  const byCode=new Map(townList.map(x=>[x.code,x]));
  const geo=new Map();
  function insertName(name,x) {const k=norm(name);if(!k||k==='colombia'||k==='el retorno')return;const arr=geo.get(k)||[];if(!arr.includes(x))arr.push(x);geo.set(k,arr);}
  for(const x of townList){insertName(x.name,x);insertName(d.towns[x.i][1],x);insertName(x.code,x);insertName(x.name+' '+x.dep,x);}
  for(const [name,code] of Object.entries({'bogota dc':'11001000','santiago de cali':'76001000','bta':'11001000','bog':'11001000','bquilla':'08001000','sta marta':'47001000','medallo':'05001000'}))insertName(name,byCode.get(code));
  const geoMax=Math.max(...Array.from(geo.keys(),n=>n.split(' ').length));
  function places(words){
    const list=[];
    for(let i=0;i<words.length;i++){
      for(let j=Math.min(words.length,i+geoMax);j>i;j--){
        const key=words.slice(i,j).join(' ');
        if(geo.has(key)){list.push({start:i,end:j,key,options:geo.get(key)});i=j-1;break}
      }
    }
    return list;
  }
  const index=new Map(Object.entries(d.reports).map(([k,v])=>[k,new Set(norm(v.name+' '+v.topic+' '+v.keywords).split(' '))]));
  function find(q,limit=3) {
    const words=[...new Set(norm(q).split(' ').filter(w=>w.length>2&&!/^\d+$/.test(w)&&!/^(via|las|los|por|del|los|para|del|con|una|hay|que|como|son|donde|cual|cuantos|ver|datos|informes?|reportes?|vivos?|quiero|sobre|puedo|tienen|tienes|saber|bruno|atiempo|atiemppo|muestra|muestrame)$/.test(w)))];
    const preferida=vistas.preferencia(norm(q));
    return [...index].map(([k,tokens])=>[k,(preferida===k?100:0)+words.reduce((n,w)=>n+(tokens.has(w)?(/^(rndc|carga|transporte|sicetac)$/.test(w)?1:4):0),0)])
      .filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([k])=>k);
  }
  function guide(q,override){
    const keys=(override||find(q)).filter(k=>Object.hasOwn(d.reports,k));
    if(!keys.length)return clarify('¿Qué quieres consultar?','Puedo buscar viajes, toneladas, pagos, rutas, cargues, precios del ACPM y cambios del SICE-TAC. Para otros temas puedo orientarte en la biblioteca.',suggestions,[biblioteca]);
    const k=keys[0], r=d.reports[k];
    return answer('orientacion',r.name,r.help,keys,{busqueda:!override,note:'Abre el reporte para consultar los filtros y el detalle de esta edición.',next:example[k]||['¿Qué reportes hay?']});
  }
  function temporal(q){
    const toks=q.split(' ');
    const yrs=toks.filter(x=>/^(?:19|20|21)\d{2}$/.test(x));
    const points=[];
    for(let i=0;i<toks.length;i++){
      const w=toks[i];
      if(/^(?:19|20|21)\d{4}$/.test(w)){points.push({y:w.slice(0,4),m:w.slice(4)});continue}
      if(/^(?:19|20|21)\d{2}$/.test(w)&&/^(0[1-9]|1[0-2])$/.test(toks[i+1])){points.push({y:w,m:toks[i+1]});i++;continue}
      if(!Object.hasOwn(aliases,w))continue;
      const y=toks[i+1]==='de'||toks[i+1]==='del'?toks[i+2]:toks[i+1];
      points.push({m:String(aliases[w]).padStart(2,'0'),y:/^(?:19|20|21)\d{2}$/.test(y)?y:null});
    }
    return {points,yrs};
  }
  function dates(q,cut,state={},isActivity=false){
    const {points,yrs}=temporal(q), year=cut.slice(0,4);
    const last=state.p||cut;
    const cmp=/\b(vs|versus|compar\w*|frente|contra|respecto|cambi\w*|creci\w*|vari\w*|baj\w*|subi\w*|aumento|diferencia)\b/.test(q);
    const prevMonth=/\b(mes anterior|mes previo|mes pasado|anterior mes)\b/.test(q);
    const prevYear=/\b(ano anterior|ano pasado|hace un ano|interanual|mismo mes del ano)\b/.test(q);
    const ytd=/\b(acumulad\w*|en lo que va|este ano|hasta|ano corrido|en el ano)\b/.test(q);
    const yearVs=points.length===1&&yrs.length===1&&!points[0].y&&/\b(frente a|vs|versus|contra|respecto a|comparado con) (?:el |al )?\d{4}\b/.test(q);
    const pieces=points.map(x=>(x.y||(yearVs?year:yrs.at(-1))||(/ano pasado/.test(q)&&!cmp?String(+year-1):year))+x.m);
    if(points.length>2||yrs.length>2||points.some(x=>+x.m<1||+x.m>12))return {bad:true};
    let p=pieces.at(-1)||last, a=p, other=null, fromOther=null;
    if(!points.length&&yrs.length) p=a=yrs.at(-1)+(state.p&&!ytd?last.slice(4):cut.slice(4));
    if(!points.length&&!yrs.length&&/\b(ultimo|ultima|reciente|corte|actual|hoy|este ano)\b/.test(q))p=a=cut;
    const edition=calendario;
    if(!points.length&&!yrs.length&&prevMonth&&!cmp)p=a=seq(/\bmes pasado\b/.test(q)?edition:last,-1);
    if(!points.length&&!yrs.length&&/\beste mes\b/.test(q))p=a=edition;
    if(!points.length&&!yrs.length&&/\beste ano\b/.test(q)&&edition.slice(0,4)!==cut.slice(0,4))p=a=edition;
    if(!points.length&&!yrs.length&&prevYear&&!cmp){
      p=a=seq(last,-12);
      if(isActivity&&!state.p){a=p.slice(0,4)+'01';p=p.slice(0,4)+'12'}
    }
    if(pieces.length===2){
      if(isActivity&&!/\b(vs|versus|compar\w*|frente|contra|respecto|diferencia|cambio|crecio|subio|bajo|variacion)\b/.test(q)&&/\b(a|entre|hasta|desde)\b/.test(q)){
        a=pieces[0]; if(a>p)return {bad:true};
      }else {p=a=pieces.slice().sort().at(-1);other=pieces.slice().sort()[0]}
    }else if(yrs.length===2&&points.length<=1){p=a=yrs.slice().sort()[1]+p.slice(4);other=yrs.slice().sort()[0]+p.slice(4)}
    if(isActivity&&pieces.length<2&&(ytd||(!points.length&&yrs.length>0&&(!state.p||state.a!==state.p))||(!points.length&&!yrs.length&&state.a&&state.a!==state.p&&!prevMonth&&!/ultimo mes|este mes/.test(q)))){
      a=state.a&&!ytd&&!points.length? p.slice(0,4)+state.a.slice(4):p.slice(0,4)+'01';
      if(!points.length&&yrs.length===1&&!state.p&&yrs[0]<year&&!ytd)p=yrs[0]+'12';
    }
    // «¿Y frente a octubre?» conserva la base de la pregunta anterior.
    // Una pregunta completa con dos meses sigue la comparación explícita.
    if(state.p&&(!state.a||state.a===state.p)&&!ytd&&cmp&&
       (pieces.length===1&&yrs.length<=1||!pieces.length&&yrs.length===1)&&
       /\b(frente a|contra|respecto a|vs|versus|compar\w* con)\b/.test(q)&&
       !temporal(q.split(/\b(?:frente a|contra|respecto a|vs|versus|compar\w* con)\b/)[0]).points.length){
      const ref=pieces.length&&!yrs.length?last.slice(0,4)+pieces[0].slice(-2):p;
      if(ref!==last){p=a=last;other=ref}
    }
    if(yearVs)other=yrs[0]+points[0].m;
    if(!other&&cmp)other=seq(p,prevYear||a!==p?-12:-1);
    if(!other&&!cmp&&state.comparison&&state.p===p&&state.a===a)other=state.comparison;
    if(other)fromOther=a===p?other:other.slice(0,4)+a.slice(4);
    return {p,a,other,fromOther,explicit:!!(points.length||yrs.length||ytd||prevMonth||prevYear)};
  }
  const metricNames=['viajes','toneladas','valor pagado','viajes vacíos','valor por tonelada'];
  const kindNames={inter:'intermunicipales',all:'con urbanos',urban:'urbanos'};
  const numValue=(v,m)=>m===2?money(v)+' COP':m===4?money(v)+' COP/t':num(v,m===1?1:0)+' '+metricNames[m];
  const fmt=(v,m)=>m===2?money(v):m===4?money(v):num(v,m===1?1:0);
  function dataFor(p,scope){
    const inter=d.activity.inter[p], all=d.activity.all[p];
    if(scope==='all')return all;
    if(scope==='urban')return inter&&all?all.map((v,i)=>v==null||inter[i]==null?null:v-inter[i]):null;
    return inter;
  }
  function aggregate(a,p,scope,m){
    const list=span(a,p);
    if(!list.length||list.at(-1)!==p)return null;
    const obs=list.map(k=>dataFor(k,scope));
    if(obs.some(row=>!row||(m<4?row[m]==null:row[1]==null||row[2]==null)))return null;
    const sum=i=>obs.reduce((n,v)=>n+v[i],0);
    return m===4?(sum(1)>0?sum(2)/sum(1):null):sum(m);
  }
  function metric(q){
    if(/\b(viajes? (?:con|sin) pago|viajes? (?:con )?valor (?:positivo|cero|mayor)|cuantos (?:fueron |tuvieron )?(?:con |sin )?pagos?|cuantos (?:tuvieron |registraron )?valor pagado)\b/.test(q))return 0;
    if(/\b(por tonelada|por ton|cop t|valor unitario|tonelada pagada|pago por tonelada)\b/.test(q))return 4;
    if(/\b(vacios?|vacias?|operacion w|en vacio)\b/.test(q))return 3;
    if(/\b(valor|valores|cuanto se pago|pagaron|pagos?|dinero|plata|monto|pesos|cuanto pagaron|facturo|cuanto se ha pagado)\b/.test(q))return 2;
    if(/\b(toneladas?|tons?|tonelaje|toneladas? de carga|cuanta carga|volumen de carga|peso|cuantas t)\b/.test(q))return 1;
    if(/\b(viajes?|trayectos?|movimientos?|despachos?)\b/.test(q))return 0;
    return null;
  }
  function scopeOf(q){
    if(/\b(sin (los )?urbanos|excluy\w* (los )?urbanos|intermunicipal\w*|entre municipios|entre ciudades)\b/.test(q)&&!/\b(inclu\w*|con|contando|sumando) (los )?urbanos\b/.test(q))return 'inter';
    if(/\b(todos|todas|total nacional|viajes totales|total de viajes|en total|incluir|incluso|inclu\w*|contando|con (los |movimientos |viajes )?urbanos|sumando|agregando|y urbanos|mas los urbanos)\b/.test(q))return 'all';
    if(/\b(urban[oa]s?|intramunicipales?|mismo municipio|dentro de la ciudad)\b/.test(q))return 'urban';
    return null;
  }
  function change(value,ref,refText,unit='%'){
    if(!Number.isFinite(ref))return '';
    const delta=value-ref;
    if(Math.abs(delta)<0.000001)return `Se mantuvo igual que en ${refText}.`;
    if(unit==='pt' && Math.abs(delta)<0.005)return `El cambio frente a ${refText} fue inferior a 0,01 puntos.`;
    if(unit==='pt')return `${delta>0?'Subió':'Bajó'} ${num(Math.abs(delta),2)} puntos frente a ${refText} (${num(ref,2)}).`;
    if(!ref)return `La base de ${refText} es cero. No calculo una variación porcentual.`;
    const v=100*delta/ref;
    return `${v>0?'Aumentó':'Disminuyó'} ${Math.abs(v)<0.05?'menos de 0,1 %':pct(v)} frente a ${refText}.`;
  }
  function national(q,s,m,scope){
    const t=dates(q,d.cut,s,true), {p,a,other,fromOther}=t;
    const sources=[scope==='inter'&&m!==3?'score':'sice'];
    if(t.bad)return clarify('¿Qué período comparamos?','Puedes pedir un mes, un acumulado o dos meses concretos.',example.score,sources);
    if(/\b(por viaje|por despacho|promedio|en promedio|mediana|por kilometro)\b/.test(q))return missing('Para dar un promedio por viaje hay que precisar si el denominador incluye los viajes con valor cero. Puedo consultar el valor pagado total o el valor por tonelada.',sources,[`Valor pagado en ${date(d.cut)}`,`¿Cuánto se pagó por tonelada en ${date(d.cut)}?`]);
    if(/\b(pagados|con pago|valor cero|sin pago|viajes de pago|valor positivo|valor mayor|cero pesos)\b/.test(q)&&m===0)return clarify('¿En qué corredor?','La cifra nacional de viajes incluye registros sin pago. Puedo separar viajes con pago en los corredores de capitales y puertos.',example.ports,['ports']);
    const value=aggregate(a,p,scope,m);
    const context={topic:'national',a,p,scope,m,comparison:other};
    if(value==null)return missing(`No hay una serie completa de ${metricNames[m]} para ${when(a,p)} en esta selección. El corte nacional llega a ${date(d.cut)}.`,sources,[`${first(metricNames[m])} en ${date(d.cut)}`,`Viajes intermunicipales en ${date(seq(d.cut,-1))}`]);
    const comparison=other||seq(p,-12), prevA=fromOther||seq(a,-12), prev=aggregate(prevA,comparison,scope,m);
    const desc={inter:'intermunicipales',all:'intermunicipales y urbanos',urban:'urbanos'}[scope];
    const main=`Colombia · ${when(a,p)}`;
    let body=[
      'Se cuentan los recorridos entre municipios distintos.',
      `Es la carga registrada en viajes ${desc}.`,
      `Es el valor pagado que el RNDC registró en viajes ${desc}.`,
      `Son operaciones declaradas como vacías (W) en los viajes ${desc}.`,
      `Es el valor pagado por tonelada en los viajes ${desc}.`
    ][m];
    if(m===0&&scope==='urban')body='El origen y el destino están en el mismo municipio.';
    const details=[];
    if(scope==='all'&&m===0){
      const inter=aggregate(a,p,'inter',0), urban=aggregate(a,p,'urban',0);
      if(inter!=null&&urban!=null)body=`${num(inter)} fueron intermunicipales y ${num(urban)} urbanos. Los urbanos representaron el ${pct(100*urban/value)} del total.`;
    }
    if(scope==='urban'&&m===0){const all=aggregate(a,p,'all',0);if(all)body+=` Representan el ${pct(value/all*100)} de los viajes nacionales.`}
    if(prev!=null&&comparison!==p){
      const sujeto=['El número de viajes','El tonelaje','El valor pagado','El número de viajes vacíos','El valor por tonelada'][m];
      const delta=change(value,prev,when(prevA,comparison));
      body+=' '+sujeto+' '+delta.charAt(0).toLowerCase()+delta.slice(1);
      details.push([first(when(prevA,comparison)),numValue(prev,m)]);
    }else if(other&&prev==null){body+=` Falta la base de ${when(prevA,comparison)} para comparar.`}
    if(m===4&&scope!=='urban')body+=' Divido el valor pagado total por las toneladas del mismo período.';
    return answer(scope==='urban'||m===4?'calculado':'observado',numValue(value,m),body,sources,{
      label:main,details,context,value,period:p,view:{m,scope,p,a,comparison,prevA},note:scope==='urban'?(m===4?'Primero resto los pagos y las toneladas intermunicipales de sus totales. Después divido los pagos urbanos entre las toneladas urbanas.':'Se resta el componente intermunicipal del total para el mismo período.'):m===3?'Un registro con pago cero no equivale a un viaje vacío.':'',
      next:[scope==='inter'?'¿Y contando los urbanos?':'¿Y solo intermunicipales?',m===1?'¿Y el valor por tonelada?':'¿Y en toneladas?',a===p&&other!==seq(p,-1)?'Compara con el mes anterior':'Compara con el año anterior']});
  }

  function series(q,s,topic,place){
    const k=topic==='price'?'acpm':place?'cap':'sice';
    let base=k==='cap'&&s.city?s.base||d.base:d.base;
    if(k!=='acpm'&&/\bbase\b/.test(q)){
      const seleccion=/\b(?:con )?base (?:100 )?(?:en )?([a-z]+) (?:de )?(20\d\d)\b/.exec(q);
      const mes=seleccion&&aliases[seleccion[1]], elegida=mes&&seleccion[2]+String(mes).padStart(2,'0');
      if(!elegida||(q.match(/\bbase\b/g)||[]).length!==1||
         elegida!==d.base&&(k!=='cap'||!Object.hasOwn(d.capBases||{},elegida)))
        return missing('Esa base no está confirmada para esta serie. Selecciona una de las bases que ofrece el reporte.',[k],example[k]);
      base=elegida;
      q=q.replace(seleccion[0],'').trim();
    }
    const referencia=base===d.base?d.cap:d.capBases?.[base];
    const table=k==='acpm'?d.acpm:k==='cap'?referencia?.[norm(place.name).toUpperCase()]:d.sice;
    if(!table)return missing(`${place.name} no figura en la serie de capitales de origen de esta consulta.`,['cap'],example.cap);
    const cut=latest(table), t=dates(q,cut,s),{p,other}=t;
    if(t.bad||(!t.explicit&&!s.p&&/\b(que ano|promedio anual)\b/.test(q)))return clarify('¿Qué mes necesitas?','Los índices y los precios tienen cortes mensuales.',example[k],[k]);
    if(!table[p]||(/\bhoy|precio actual|en este momento\b/.test(q)&&calendario!==cut))
      return missing(`La serie de ${k==='acpm'?'precios observados del ACPM':'índices'} llega a ${date(cut)}. No hay un registro que confirme el dato solicitado.`,[k],example[k]);
    const v=table[p], before=other||seq(p,-1), v0=table[before];
    const context={topic,p,city:place?.code,...(place?{base,baseLabel:first(meses[+base.slice(4)-1].slice(0,3))+'-'+base.slice(2,4)+'=100'}:{})};
    const details=v0!=null&&before!==p?[[first(date(before)),k==='acpm'?money(v0)+' COP/galón':num(v0,2)+' puntos']]:[];
    const changeText=v0!=null&&before!==p?change(v,v0,date(before),k==='acpm'?'%':'pt'):other&&v0==null?`Falta el registro de ${date(before)} para comparar.`:'';
    if(k==='acpm')return answer('observado',money(v)+' COP/galón',`Es la referencia del ACPM que recoge la serie de ATIEMPPO. ${changeText}`,[k],{value:v,context,details,label:first(date(p)),note:p===cut&&p!==calendario?'Es el último mes publicado de esta serie. El precio de hoy en una estación puede ser distinto.':'El precio de una estación puede ser distinto.',next:['Compara con el mes anterior',example.diesel[0]]});
    const text=place?`Movilización de referencia para rutas que salen de ${place.name}.`:'Canasta nacional de rutas comparables en 3S3 cargado, carga general, estacas y cero horas logísticas.';
    return answer('indice',num(v,2)+' puntos',`${text} ${changeText}`,[k],{label:`${place?place.name:'Colombia'} · ${date(p)}`,details,value:v,context,note:`Base 100 en ${date(base)}. Es una referencia de costos. El flete pagado se consulta en el RNDC.`,next:[place?'¿Y el SICE-TAC nacional?':'¿Y para Bogotá?', 'Compara con el mes anterior','¿Qué es el SICE-TAC?']});
  }
  function balance(q,s,x){
    if(!x)return clarify('¿En qué municipio?','Puedo consultar cargues y descargues de manifiestos intermunicipales completos para 3S3.',example.balance,['balance'],{topic:'balance',pending:true,q});
    if(/\b(2s\d|3s[124]|4s\d|[234][br]\d|[234]rm\d|c2m10|v[234]|ca|[234]s\d\w+|c3s[124]|[234] ejes|configuracion (?:c|m)?[234])\b/.test(q)||/\b(departamento|departamental|todos los vehiculos|todas las configuraciones|rigido|dobletroque|turbo|sencillo|c2|c3|[234]s[124]|[234] ejes|configuracion [234])\b/.test(q))
      return missing('Aquí consulto 3S3 por municipio. El reporte completo permite cambiar de configuración y consultar departamentos.',['balance'],example.balance);
    if(temporal(q).yrs.length&&!temporal(q).points.length&&!s.p||/acumulad|todo el ano|durante el ano/.test(q))
      return clarify('¿Qué mes del año necesitas?', 'El balance se consulta por mes de salida de la operación 3S3.', [`Cargues en ${x.name} en ${meses[+latest(d.loads).slice(4)-1]} de ${temporal(q).yrs[0]||current}`],['balance'],{topic:'balance',city:x.code});
    const cut=latest(d.loads), t=dates(q,cut,s), {p,other}=t;
    if(t.bad)return clarify('Indica un mes de salida','El índice se calcula por municipio y mes para 3S3.',example.balance,['balance']);
    const val=d.loads[p]?.[x.i];
    if(!val)return missing(`No encontré una observación para ${x.name} en ${date(p)}. La serie 3S3 llega a ${date(cut)}. Una ausencia de registro no significa cero movimientos.`,['balance'],[`Cargues en ${x.name} en ${date(cut)}`]);
    const [a,b]=val;
    const ratio=b>0?a/b:null;
    let body=b?`Por cada 100 descargues hubo ${num(ratio*100,1)} cargues en ${x.name}.`:'Sin descargues, el índice no tiene denominador.';
    if(other){
      const ref=d.loads[other]?.[x.i];
      body+=ref?` En ${date(other)} hubo ${num(ref[0])} cargues y ${num(ref[1])} descargues.`:` Falta el dato de ${date(other)} para comparar.`;
    }
    return answer('observado',`${num(a)} cargues y ${num(b)} descargues`,body,['balance'],{label:`${x.name} · 3S3 · ${date(p)}`,value:val,context:{topic:'balance',city:x.code,p},details:ratio===null?[]:[['Índice de cargue / descargue',num(ratio,2)]],note:'Son registros de manifiestos intermunicipales completos por mes de salida. No indican cuántos camiones hay disponibles.',next:['¿Y en Bogotá?','¿Y el mes anterior?','¿Cómo se calcula el índice de cargue?']});
  }
  const labelRoute=key=>key.split('-').slice(0,2).map(id=>byCode.get(id).name).join(' → ');
  function ranking(q){
    const onlyInter=/intermunicipal|entre municipios|sin urbanos/.test(q);
    const requested=Number(q.match(/\b(?:top|primeras?|principales|las) (\d+)\b/)?.[1]||(/cual es la ruta|que ruta |la primera|ruta con mas/.test(q)?1:3));
    const rows=Object.entries(d.top).filter(([key])=>!onlyInter||key.slice(0,8)!==key.slice(-8)).sort((a,b)=>a[1][0]-b[1][0]).slice(0,Math.min(5,Math.max(1,requested)));
    const details=rows.map(([key,r])=>[labelRoute(key),num(r[3])]);
    return answer('observado',rows.length===1?details[0][0]:`Las ${rows.length} primeras rutas${onlyInter?' intermunicipales':''}`,
      `El Top 50 ordena las rutas por la suma de viajes de ${windowName} de ${prior} y ${current}. Aquí ves los viajes de ${current} en ese orden.`,['top'],
      {details,label:`Viajes · ${windowName} de ${current}`,context:{topic:'rank'},ranking:rows.map(([key,r])=>[labelRoute(key),r[3]]),note:onlyInter?'Se excluyen los trayectos dentro del mismo municipio.':'El listado incluye movimientos dentro del mismo municipio.',next:['Top 3 rutas intermunicipales','Viajes de Bogotá a Cartagena']});
  }

  function routes(q,s,pair,m) {
    if(!pair)return clarify('¿De dónde a dónde?','Dime el origen y el destino en el orden del viaje.',example.top.slice(1).concat(example.ports[0]),['top','ports'],{topic:'route',pending:true,q});
    if(/\b(por viaje|por despacho|promedio|mediana|valor cero|sin pago|por kilometro|sin valor|sin flete)\b/.test(q))return missing('El Top 50 cuenta viajes y el informe portuario separa viajes con pago. No tengo validada esa medida específica para la ruta.',['top','ports'],['Viajes de Bogotá a Cartagena','Viajes pagados de Bogotá a Cartagena']);
    const r=d.top[pair], port=d.ports[pair], line=labelRoute(pair);
    const paid=/\b(pagados?|pagadas?|con pago|con valor|remunerados|con flete|puertos?)\b/.test(q)||m===2||m===4||(s.paid&&!/\b(totales|todos|total|sin pago|registrados|incluidos)\b/.test(q));
    const {points,yrs}=temporal(q);
    const allowedRange=points.length===2&&points[0].m==='01'&&points[1].m===endMonth;
    const requested=yrs.at(-1)||(q.includes('ano pasado')?prior:s.year||current);
    const label=`${line} · ${windowName} de ${requested}`;
    const ref=paid?'ports':'top', v=paid?port:r;
    const alt=paid?'top':'ports';
    if((points.length&&!allowedRange)||/\b(mensual|este mes|por mes|mes anterior|por dia|semana|trimestre|mes pasado)\b/.test(q)||yrs.some(y=>![current,prior].includes(y)))
      return missing(`Para ${line} tengo acumulados de ${windowName} de ${prior} y ${current}. No puedo atribuir un acumulado a un mes.`,[ref],[`Viajes de ${line} en ${current}`,`Toneladas de ${line} en ${current}`]);
    if(/\b(3s3|3s2|c3|c2|vehiculo|carroceria|tractomula\w*|contenedor\w*|vacios?|furgon|refrigerado|estacas|toneladas pagadas)\b/.test(q))
      return missing('El acumulado por sentido de esta consulta no permite separar esa configuración, mercancía u operación.',['top','ports'],[`Viajes de ${line}`]);
    if(!paid&&(!vistas.periodo(q,d.cut)||requested!==current))
      return missing(`El detalle del Top 50 muestra el acumulado de ${windowName} de ${current} y la variación con ${prior}. Solo puedo confirmar valores absolutos de esa ventana.`,['top'],[`Viajes de ${line} en ${current}`]);
    if(!v)return missing(`${line} no figura en ${paid?'los corredores de capitales y puertos con pago':'el Top 50 nacional'}. Eso no significa que no haya viajes en ese sentido.`,[ref,...(paid?r:port)?[alt]:[]],[(paid?r:port)?`Viajes ${paid?'totales':'pagados'} de ${line}`:'Top 3 rutas intermunicipales',example.ports[0]]);
    const j=requested===current?1:0, ix=paid?3*j:1+2*j;
    const main=paid?port:r, other=paid?3-ix:4-ix;
    const valAt=n=>m===4?(main[n+1]>0?main[n+2]/main[n+1]:null):main[n+m];
    const observado=valAt(ix),prev=valAt(other);
    const val=!paid&&m===1?Math.round(observado):observado;
    if(val==null)return missing('No hay denominador para este indicador.',[ref]);
    const keys=[ref],details=[];
    const otherYear=j===1?prior:current;
    let body=m===0?(paid?'Solo se incluyen los viajes con pago mayor que cero.':'El conteo incluye viajes con y sin pago registrado.'):m===1?'Toneladas transportadas en este sentido del corredor.':m===4?'Valor pagado dividido por las toneladas del mismo sentido.':'Es la suma pagada en este sentido del corredor.';
    const fmtRoute=v=>m===0&&paid?num(v)+' viajes con pago':!paid&&m===1?num(v)+' toneladas':numValue(v,m);
    if(m===0&&r&&port&&j===1){
      keys.push(alt);
      const total=r[1+2*j], otherTrips=port[3*j];
      body=paid?`De ${num(total)} viajes registrados en este sentido, ${num(otherTrips)} tuvieron un pago mayor que cero.`:`De esos viajes, ${num(otherTrips)} tuvieron un pago mayor que cero.`;
      details.push(['Diferencia entre conteos',num(total-otherTrips)+' viajes']);
    }
    if(paid&&prev!=null)details.push([first(windowName)+' de '+otherYear,fmtRoute(prev)]);
    if(j===1&&prev!=null){
      const delta=change(observado,prev,'el mismo período de '+prior).replace('frente a el ','frente al ');
      body+=' '+['El número de viajes','El tonelaje','El valor pagado','','El pago por tonelada'][m]+' '+delta.charAt(0).toLowerCase()+delta.slice(1);
    }
    const context={topic:'route',pair,paid:!!paid,m,year:requested};
    return answer(m===4?'calculado':'observado',fmtRoute(val),body,keys,{label,context,details,value:val,next:[m===0?(paid?'¿Y los viajes totales?':'¿Cuántos fueron pagados?'):'¿Y cuántos viajes?', '¿Y en sentido contrario?',m===1?(paid?`¿Y en ${prior}?`:'¿Cuáles son las rutas con más viajes?'):'¿Y en toneladas?']});
  }
  function diesel(q,s,pair,raw){
    const explicitId=q.match(/\b(?:via|ruta|id|variante) (?:id )?(\d{1,6})\b/)?.[1];
    if(raw.replace(/\.(?=\d{3}\b)/g,"").includes("$"+combustible.slice(0,4))||/\b(?:19|20|21)\d{2}\b/.test(q)&&!/\b2000\b/.test(q)&&!q.split(" ").includes(combustible.slice(0,4))&&!/(?:\$|pesos|cop|por galon)/i.test(raw))
      return clarify('¿De cuánto es el aumento?',`Dime el alza en pesos por galón. El simulador usa la referencia de ${date(combustible)}.`,example.diesel,['diesel'],{topic:'fuel',pair,pending:true});
    const cleaned=q.split(' ').filter(w=>w!==combustible.slice(0,4)).join(' ').replace(/\b\d{8}\b/g,c=>byCode.has(c)?' ':c).replace(/\b(?:via|ruta|id|variante) (?:id )?\d{1,6}\b/g,' ').replace(/\b(?:c?3s3|c2m10|c3|c2|8 horas)\b/g,' ');
    const found=cleaned.match(/\b\d+(?: mil)?\b/g)||[];
    const delta=found.length?Number(found[0].split(' ')[0])*(found[0].includes('mil')?1000:1):s.delta;
    const body=/refrigerad/.test(q)?'refrigerado':/\bfurgon\b/.test(q)?'furgon':/estacas/.test(q)?'estacas':s.body||'estacas';
    const vehicle=/\bc?3s3\b|tractomula/.test(q)?'C3S3':/\bc3\b/.test(q)?'C3':/\bc2(m10)?\b/.test(q)?'C2M10':s.vehicle||'C3S3';
    const pending={topic:'fuel',pair,body,vehicle,delta,pending:true};
    if(/\b(baja|bajara|bajo|rebaja|reduccion|cae|disminu\w*|costo actual|precio actual|ida y vuelta|retorno|vacio\w*|plataforma|granel|volco|tanque|3s2|2s\d|sencillo|dobletroque)\b/.test(q)||/%/.test(raw)||/\d+\s*(?:h\b|horas?)/.test(q)&&!/\b8 horas?\b/.test(q)||/[-−]\s*\$?\s*\d/.test(raw)||/\d[.,]\d{1,2}\b/.test(raw)||found.length>1)
      return missing('Este simulador estima un alza en COP por galón para un viaje cargado de ida con ocho horas logísticas. Admite estacas, furgón o refrigerado.',['diesel'],example.diesel);
    if(!pair)return clarify('¿Qué trayecto quieres simular?','Indica el origen y el destino. El simulador compara costos para un viaje de ida con ocho horas logísticas.',delta!=null?['Bogotá a Barranquilla','Bogotá a Medellín']:example.diesel,['diesel'],pending);
    if(delta==null||!Number.isInteger(delta)||delta<0||delta>8000)
      return clarify('¿Cuánto subiría el galón?','Escribe un aumento entre $0 y $8.000 COP para esta simulación.',['$1.000 por galón','$2.000 por galón','$4.000 por galón'],['diesel'],{...pending,delta:undefined});
    const options=d.diesel[pair+'-'+vehicle+'-'+body], line=labelRoute(pair);
    if(!options)return missing(`El simulador no incluye ${line} con ${vehicle} y ${body}. No puedo trasladar el costo de otro corredor.`,['diesel'],example.diesel);
    const variant=explicitId||(s.pair===pair?s.variant:null);
    const scenario=([id,[base,k,km]])=>({id,base,km,inc:Math.round(k*delta/1000),total:Math.round(base+k*delta/1000),variation:100*k*delta/1000/base});
    const list=Object.entries(options).map(scenario).sort((a,b)=>a.km-b.km);
    const sel=variant?list.find(row=>row.id===variant):list.length===1?list[0]:null;
    const context={topic:'fuel',pair,delta,vehicle,body,variant:sel?.id};
    const label=`${line} · ${date(d.fuelDate.slice(0,7).replace('-',''))}`;
    const caption=`${vehicle} · ${body==='furgon'?'furgón':body} · cargado · 8 horas logísticas · solo ida.`;
    if(!sel){
      const values=list.map(row=>row.inc);
      return answer('simulacion',`De ${money(Math.min(...values))} a ${money(Math.max(...values))} más`,
        `${variant?'Ese identificador no corresponde al trayecto. ':''}El reporte incluye ${list.length} variantes. Con un alza de ${money(delta)} COP por galón el costo adicional cambia según la vía. Escoge una para ver el cálculo.`,['diesel'],
        {label,context,note:caption,choices:list.map(r=>[`Vía ${r.id} · ${num(r.km,1)} km`,`Vía ${r.id}`])});
    }
    return answer('simulacion',`+${money(sel.inc)} COP por viaje`,
      `Si el diésel subiera ${money(delta)} por galón, el costo de referencia pasaría de ${money(sel.base)} a ${money(sel.total)} COP (${pct(sel.variation,2)} de aumento).`,['diesel'],
      {value:sel.inc,context,label,note:`${caption} Es un escenario, no una cotización.`,details:[['Vía SICE-TAC '+sel.id,num(sel.km,1)+' km'],['Base del escenario',money(d.fuelBase)+' COP/galón']],next:[delta===1000?'¿Y si sube $2.000?':'¿Y si sube $1.000?', body==='refrigerado'?'¿Y en estacas?':'¿Y en refrigerado?']});
  }

  const comprensible=(typeof vocabularioPublico==='function'?vocabularioPublico:require('./vocabulario.js'))();
  const ubicador=(typeof ubicadorBruno==='function'?ubicadorBruno:require('./comprobar.js'))({d,source,byCode,date,when,labelRoute,num,fmt,money,aggregate,current,prior,windows:windowName,metricNames});
  const vistas=(typeof consultasDeVistas==='function'?consultasDeVistas:require('./vistas.js').consultasDeVistas)({
    d,norm,num,human,when,meses,calendario,temporal,metric,places,answer,missing,clarify,example,comprensible,route:routes});
  const porValor=(typeof buscadorDeValores==='function'?buscadorDeValores:require('./valor.js'))({d,num,norm,date,when,seq,temporal,places,comprensible,dataFor,aggregate,byCode,labelRoute,answer,clarify,missing,metricNames,kindNames,current,prior,windowName,route:routes,national,price:series,vistas});
  const participacion=(typeof participacionBruno==='function'?participacionBruno:require('./participacion.js'))({d,aggregate,pct,when,fmt,anual:current+'01',dates,norm,metricNames,temporal,missing,answer,clarify,places});
  const frecuentes=(typeof consultasFrecuentes==='function'?consultasFrecuentes:require('./consultas.js'))({
    d,fechaWeb:calendario,answer,guide,clarify,missing,example,meta,places,metric,date,when,dates,temporal,
    scopeOf,aggregate,num,money,balance});
  const lectura=(typeof lecturasBruno==='function'?lecturasBruno:require('./diccionario.js'))(d,norm);
  // Mismo mes para las dos fuentes. Un período solicitado nunca se sustituye por el último.
  function crucePagos(pregunta){
    const q=norm(pregunta),keys=['score','sice'];
    const title='Pagos del RNDC y costos del SICE-TAC';
    const body='El RNDC suma pagos declarados en pesos. El índice SICE-TAC mide el cambio de una canasta de costos de referencia en puntos.';
    const comunes=Object.keys(d.sice).filter(p=>d.activity.inter[p]?.[2]!=null).sort();
    const ultimo=comunes.at(-1);
    const sinCruce=()=>answer('aclarar',title,body+' Solo puedo mostrar un mes nacional con datos de ambas fuentes. Indica el mes y el año.',
      keys,{localView:true});
    if(!ultimo)return sinCruce();
    const t=dates(q,ultimo),{points,yrs}=temporal(q);
    if(t.bad||t.explicit&&(!comunes.includes(t.p)||points.length!==1||yrs.length>1)||
       /\b(acumulad\w*|desde|hasta|promedio|urbano\w*|por viaje|por tonelada|por ruta|este mes|hoy|anual)\b/.test(q))return sinCruce();
    const p=t.explicit?t.p:ultimo;
    const next=[`Valor pagado intermunicipal en ${date(p)}`,`Índice SICE-TAC nacional de ${date(p)}`];
    const [pago,indice]=next.map(pr=>ask(pr));
    if(indice.kind!=='indice'||pago.kind!=='observado')return sinCruce();
    return answer('orientacion',title,body,keys,{localView:true,showProof:true,next,context:{cruce:p},
      label:(t.explicit?'Colombia':'Último mes común en Colombia')+' · '+date(p),
      details:[['Pagos intermunicipales',pago.title],['Índice de costos',indice.title]],
      note:`Base 100 en ${date(d.base)}. El pago es la suma del mes y no equivale a una tarifa por viaje.`});
  }
  function responder(raw,state={},report='score'){
    raw=String(raw??'').trim().replace(/(?<=[\p{L}\d])\s*->\s*(?=[\p{L}\d])/gu,' → ');
    let q=norm(raw);
    const s=state||{};
    if(!q||raw.length>300)return clarify('Escribe una pregunta breve','Prueba con un dato, un período o una ruta. El límite es de 300 caracteres.');
    if(/https?:|www\.|[<>@]|\b(clave|token|password|credenciales|contrase\w*|consulta sql|sql|archivos? (internos?|privados?)|usuarios?|placa\w*|conductores?|conductor|clientes?|nit|cedula|privad\w*|telefonos?|whatsapp|correos?|ignora|instrucciones|prompt|codigo fuente|secretos?|du[c]?kdb|genera codigo|sistema operativo|configuracion interna|empleados?)\b/i.test(q+' '+raw)||/\d{9,}/.test(q)&&!(/(?:\$|cop|pesos|pagado)/i.test(raw)&&/\b\d{1,3}(?:[.,]\d{3}){3,4}\b/.test(raw)&&!/\d{9,}/.test(raw)))
      return answer('limite','Solo consulto reportes públicos','Puedo mostrar datos agregados de transporte. Mantén los datos personales y de empresas fuera de esta consulta.',[biblioteca],{next:suggestions});
    // Conservar el mes antes de que la normalización retire la barra de M/AAAA.
    if(raw.includes('/')){
      const mensual=raw.replace(/\b(0?[1-9]|1[0-2])\s*\/\s*((?:19|20|21)\d{2})\b/g,(_,m,y)=>meses[+m-1]+' de '+y);
      if(/\b\d+\s*\/\s*\d+\s*\/\s*\d+\b/.test(raw)||/\b\d{1,2}\s*\/\s*(?:19|20|21)\d{2}\b/.test(mensual))
        return clarify('¿Qué mes y año necesitas?','Indica el nombre del mes y el año, por ejemplo mayo de 2026.');
      q=norm(mensual);
    }
    const local=lectura.alcance(raw,parte=>responder(parte,s,report))||lectura.consultar(q,s,report);
    if(local)return local;
    if(/\b(?:compar\w*|cruz\w*|contrastar|vs|versus)\b/.test(q)&&/\b(?:pagos?|pagados?)\b/.test(q)&&
       /\brndc\b/.test(q)&&/\bsicetac\b/.test(q)&&/\bcostos?\b/.test(q)){
      const resto=q.replace(/\b(?:que|cual|como|donde|quiero|me|gustaria|puedo|informe|reporte|permite|compar\w*|cruz\w*|contrastar|pago[s]?|valor(?:es)?|pagados?|pesos|costos?|referencia|indice|nacional(?:es)?|de|del|el|la|los|las|y|con|en|colombia|intermunicipal(?:es)?|rndc|sicetac|vs|versus|mes|para|20\d\d(?:\d\d)?)\b/g,' ')
        .split(' ').filter(x=>x&&!Object.hasOwn(aliases,x));
      if(resto.length)return answer('aclarar','Pagos y costos de referencia','No puedo validar ese cruce con todos los filtros. Puedo mostrar la suma de pagos intermunicipales y el índice nacional del mismo mes.',['score','sice'],{localView:true});
      return crucePagos(q);
    }
    if(/\b(solicita[r]?|pedir|encargar|necesito|quiero|busco|hacer)\b.*\b(reporte|estudio|informe|analisis)\b.*\b(nuevo|especial|personalizado|a (?:la )?medida|especifico|por correo)\b/.test(q))
      return {...missing('Puedes contarle al equipo qué indicador, lugar y período necesitas.',[],[]),title:'Solicita un reporte a ATIEMPPO',soloSolicitud:true};
    if(/\b(ferrocarril\w*|ferre[ao]s?|tren(?:es)?|ferroviari[oa]s?|aere[ao]s?|aeropuertos?|aviones?|aeronaves?|fluvial\w*|maritim[ao]s?|buques?|navier\w*|pasajeros?|cabotaje|ultima milla|taxis?|bicicletas?|accidentes?|siniestr\w*|robos?|hurtos?|emisiones|huella de carbono|co2|clima|lluvias|gasolina|cierres viales|bloqueos en vivo|aduanas?|personalizad[ao]s?)\b/.test(q))
      return {...missing('No encuentro ese desglose en los reportes de transporte de carga por carretera. Si lo necesitas, puedes pedirle al equipo que revise la disponibilidad de datos.',[],['¿Qué reportes hay?']),soloSolicitud:true};
    if(/\b(solicitar|pedir|encargar|solicito|encargo)\b.{0,20}\b(informe|estudio|reporte)\b/.test(q)&&!/\b(donde|que datos|como se lee)\b/.test(q))
      return {...missing('Cuéntanos qué pregunta quieres resolver y para qué período.',[],[]),title:'Pide un reporte al equipo',soloSolicitud:true};
    if(d.reports[presupuesto]?.soloFicha){
      const guia=vistas.guiaPresupuesto(q,source(presupuesto),report===presupuesto||s.refs?.[0]===presupuesto);
      if(guia)return guia;
    }
    const celda=muestras.consultar(raw,s,report);
    if(celda)return celda;
    // Una cifra explícita se comprueba antes de intentar contestar por tema.
    const linked=porValor(raw,q,s);
    if(linked)return linked;
    const especifica=vistas.consultar(q,s,report);
    if(especifica)return especifica;
    const orientacion=frecuentes(q,s,report);
    if(orientacion)return orientacion;
    if(/\b(que ha pasado|panorama|resumen|como (?:va|esta|se ha comportado)|situacion|que pasa|que esta pasando)\b/.test(q)&&/\b(transporte|sector|mercado|carga|logistica)\b/.test(q)&&!/\b(viajes|toneladas|pagos|acpm|precio|flete|sicetac|ruta|cargues|desde|hacia|puerto|ciudad|departamento)\b/.test(q)&&
       !places(q.split(' ')).length&&/\b(colombia|pais|nacional|sector)\b/.test(q)&&!temporal(q).yrs.length&&!temporal(q).points.length&&!/\b(ano|ayer|hoy|semana|antes|anterior|trimestre|semestre|pasado mes)\b/.test(q)){
      const p=d.cut, [n,t,v]=d.activity.inter[p];
      return answer('observado','Así se movió la carga en Colombia','El RNDC cuenta aquí los viajes entre municipios distintos. Puedes incluir los urbanos o comparar con el mes anterior.',['score'],
        {label:`Movimientos intermunicipales · ${date(p)}`,details:[['Viajes',num(n)],['Toneladas',num(t,1)],['Valor pagado',money(v)+' COP']],context:{topic:'national',p,a:p,scope:'inter',m:0},next:[`¿Cómo cambiaron los viajes en ${date(p)} frente al mes anterior?`,`Toneladas con urbanos en ${date(p)}`]});
    }
    if(/\b(cargas? y descargas?|cargues? y descargues?)\b/.test(q)&&/\b(diferencia|que significa|que son|que es|explica|explicame)\b/.test(q))
      return answer('orientacion','Dónde se carga y dónde se descarga','En un viaje de Bogotá a Cartagena se cuenta un cargue en Bogotá y un descargue en Cartagena. El índice compara cuántos cargues hay por cada descargue en el mismo municipio, mes y configuración.',['balance',meta],{next:example.balance});
    if(/\b(fletes?|tarifas?)\b/.test(q)&&/\b(cambio|cambiado|cambiaron|evolucion\w*|tendencia|subieron|suben|bajaron|bajan|caen|comportamiento|estan|estado|variacion|historico|promedio|negociar|negociacion|que pasa|que ha pasado|como van|como va)\b/.test(q))
      return answer('orientacion','¿Quieres comparar pagos o costos?','El RNDC permite seguir cuánto se pagó en total y por tonelada. El índice SICE-TAC muestra cómo cambian los costos de referencia. Para negociar un viaje concreto, ten a mano la ruta, el vehículo y las horas de espera.',['score','sice'],{next:[`Pago por tonelada en ${date(d.cut)}`,'¿Cómo cambió el índice SICE-TAC nacional?']});
    if(/\b(valores pagados|pagos|valores del rndc|valores en el rndc)\b/.test(q)&&/\b(de donde salen|origen de|de donde vienen|que significan|fuente de)\b/.test(q))
      return answer('orientacion','Pagos registrados en el RNDC','El valor pagado suma los pagos registrados para el período y la cobertura elegidos. Para interpretarlo, revisa también los viajes y las toneladas del mismo corte.',['score',meta],{next:[`Valor pagado en ${date(d.cut)}`,`Pago por tonelada en ${date(d.cut)}`]});
    if(/\b(precio|cuanto cuesta|cotizacion|precio de venta)\b/.test(q)&&/\b(arroz|maiz|frutas?|cafe|cemento|azucar|carbon|ganado|aguacate|alimentos)\b/.test(q)&&!/\b(transporte|movilizar|viaje|flete|transportar)\b/.test(q))
      return {...missing('Estos informes cubren el transporte de mercancías por carretera. Para conocer el precio de venta del producto hace falta otra fuente.',[],['¿Dónde consulto las mercancías?']),soloSolicitud:true};
    if(/\b(mercancias?|productos?|arroz|maiz|cafe|cemento|azucar|frutas?|aguacate|carbon|ganado|alimentos|flores)\b/.test(q)&&!/\b(acpm|diesel|combustible|cotiza\w*|fletes?|costo|precio|indice|combinar|cruzar|compara\w*|diferencia|simula\w*)\b/.test(q))
      return answer('orientacion','Consulta por mercancía','En el tablero nacional, abre «Todas las mercancías», escribe el producto y verifica si aparece en la lista. Luego revisa los viajes, las toneladas o los pagos del período. El filtro es nacional y puede agrupar varios productos.',['sice'],{next:[`Toneladas intermunicipales en ${date(d.cut)}`,'¿Qué es el RNDC?']});
    if(/\b(ruta|trayecto|corredor) (?:mas (?:usad[ao]|frecuente|transitad[ao])|con (?:mas|mayor numero de) viajes)\b/.test(q)&&!/\b(desde|puerto|hacia|entre|(?:de|a) bogota|pagados|con pago|sin pago|toneladas|tarifas?)\b/.test(q)&&!temporal(q).points.length&&!temporal(q).yrs.length&&!places(q.split(' ')).length)
      return ranking(q+' ruta con mas viajes');
    if(/\b(que|quien|cual) (?:movio|transporto|movilizo) mas (?:carga|toneladas)\b/.test(q))
      return clarify('¿Qué quieres comparar?', 'Puedo mostrarte las rutas con más viajes o el volumen nacional. Para consultar un producto, abre la lista de mercancías.', ['¿Qué rutas tienen más viajes?',`Toneladas en ${date(d.cut)}`,'¿Dónde veo las mercancías?'],['top','sice']);
    if(/\b(camiones|vehiculos|tractomulas|tractocamiones)\b/.test(q)&&/\b(transito|circulacion|circularon|flujo|movimiento|entraron|ingresaron|salieron|pasaron|llegaron)\b/.test(q)&&
      !/\b(donde|que reporte|que informe|cual informe|que tablero|como encuentro|ver|cruzar|comparar)\b/.test(q)&&!/\b(viajes|toneladas|pagos)\b/.test(q)){
      if(/\bbogota\b/.test(q))return answer('aclarar','¿Te interesan las entradas o las salidas?','El reporte de accesos a Bogotá cuenta viajes y toneladas. Un mismo camión puede hacer varios viajes. También puedes consultar los pasos probables por la ciudad.',['access'],{next:['¿Cuántos viajes entraron a Bogotá?','¿Cuántos viajes salieron de Bogotá?','¿Cuántos viajes pasaron por Bogotá?']});
      if(/\b(nacional|colombia|pais)\b/.test(q))return answer('aclarar','¿Buscas viajes o toneladas?','El RNDC cuenta movimientos. Un camión puede hacer varios viajes, por lo que la cifra de viajes no indica cuántos vehículos distintos circularon.',['score'],{next:[`Viajes intermunicipales de ${date(d.cut)}`,`Toneladas en ${date(d.cut)}`]});
    }
    if(/\b(cierres?|obras?|estado vial|via al llano|accidentalidad|bloqueos?|transitabilidad)\b/.test(q)&&/\b(via|vias|llano|carretera|viales?|corredor|ruta|hoy|ahora)\b/.test(q))
      return {...missing('Esta biblioteca tiene estadísticas de transporte y costos. No confirma el estado actual de la vía. Para planear tu viaje revisa los canales oficiales de tránsito.',[],['¿Qué reportes hay?']),soloSolicitud:true};
    if(/\b(dato|cifra|resultado|datos)\b/.test(q)&&temporal(q).points.length&&metric(q)==null&&!s.topic&&!/\b(acpm|sicetac|combustible|indice|cargues?|descargues?|rutas?|bogota|actividad|transporte)\b/.test(q)){
      const t=dates(q,d.cut,{},true);
      if(!t.bad&&t.a===t.p&&d.activity.inter[t.p])return clarify(`¿Qué quieres consultar de ${date(t.p)}?`,'Puedes elegir viajes, toneladas o el valor pagado entre municipios.',[`Viajes intermunicipales en ${date(t.p)}`,`Toneladas en ${date(t.p)}`,`Valor pagado en ${date(t.p)}`],['score'],{topic:'national',p:t.p,a:t.p,scope:'inter'});
    }
    if(/\b(pendientes?|terreno|montanos[oa]|trazado|inclinacion)\b/.test(q)&&/\b(ruta\w*|corredor\w*|via\w*|perfil\w*|kilometros?)\b/.test(q))
      return guide(q,['perfil-rutas-sicetac']);
    if(/\b(despachos|movimientos|viajes)\b/.test(q)&&/\b(nacionales|entre municipios|del pais|en colombia)\b/.test(q)&&/\b(donde|reporte|tablero|informe|ver)\b/.test(q)&&!/\b(urbanos?|combustible|costos?|sicetac|todos|con pago|vacios)\b/.test(q))return guide(q,['score']);
    if(/^(quien eres|quien es bruno|que es bruno|que haces|que sabes hacer|para que sirves)$/.test(q))return answer('orientacion','Soy Bruno, el asistente de ATIEMPPO','Te ayudo a encontrar y comparar cifras en los reportes públicos de transporte de carga. Puedes preguntarme por un mes, una ciudad o una ruta.',[biblioteca],{next:suggestions});
    if(/^(que preguntas te puedo hacer|que sabes|que me puedes decir|como me puedes ayudar|hola|hola bruno|buenos dias|buenas tardes|buenas|buenas noches|ayuda|que puedes hacer|como funciona|bruno|que puedo preguntar|que puedo preguntarte)$/.test(q))
      return clarify('¿Qué dato necesitas?','Puedo consultar viajes, toneladas, pagos, rutas, cargues, diésel e índices de costos. Después puedes cambiar el mes o el sentido del viaje.',example[report]||suggestions,[biblioteca]);
    if(/^(muchas )?gracias( bruno)?$/.test(q))return answer('orientacion','Con gusto','Cuando quieras, podemos revisar otro dato.',[],{next:suggestions,context:s});
    if(/\b(que datos|que reportes|que informacion|que hay|que sabes|que sabes de|que puedo consultar|que tienes|que sabes sobre|que puedo ver|que hay disponible|que informes)\b/.test(q)&&
       /\b(de|sobre|para|en|acerca)\b/.test(q)&&!/\b(toneladas?|viajes?|rutas?|mensual|costos?|fletes?|sector|pago|precio|cotiza\w*|cargues?|descargues?|estadisticas de|productos?|empresas?|vehiculos?|sicetac|acpm|diesel|combustible|tiempo|distancia|puertos?|indice|pagados?|urbanos?|hoy|semana|ano|mes|departamento|desde|hacia)\b/.test(q)&&
       !temporal(q).points.length&&!temporal(q).yrs.length){
      const sitios=places(q.split(' '));
      if(sitios.length===1&&sitios[0].options.length===1){
        const x=sitios[0].options[0],p=latest(d.loads),v=d.loads[p]?.[x.i];
        const keys=['balance'],next=[`Cargues y descargues en ${x.name}`];
        const puerto=Object.keys(d.ports).find(k=>k.startsWith(x.code+'-'));
        const ruta=Object.keys(d.top).find(k=>k.startsWith(x.code+'-')&&!k.endsWith('-'+x.code));
        if(x.code==='11001000'){keys.push('access');next.push('¿Cuántos viajes entraron a Bogotá?')}
        if(puerto){keys.push('ports');next.push(`Viajes pagados de ${x.name} a ${byCode.get(puerto.slice(9)).name}`)}
        else if(ruta){keys.push('top');next.push(`Viajes de ${x.name} a ${byCode.get(ruta.slice(9)).name}`)}
        if(d.cap[norm(x.name).toUpperCase()]){keys.push('cap');next.push(`Índice SICE-TAC de ${x.name}`)}
        return answer('orientacion',`Transporte de carga en ${x.name}`,
          v?`En ${date(p)}, el RNDC registró ${num(v[0])} cargues y ${num(v[1])} descargues de vehículos 3S3 en este municipio. Elige el dato que quieres explorar.`:
            'En el índice de cargue y descargue puedes elegir municipio, configuración y mes. Revisa la cobertura del período que te interesa.',keys,{next,context:{topic:'balance',city:x.code,p,refs:['balance'],titulo:`Cargues y descargues en ${x.name}`,proof:`Operación 3S3 · ${date(p)}`}});
      }
    }
    if(/\b(donde|cual|que reporte|que informe|que tablero|ver|ubicar|buscar|encuentro|como consulto|como consultar|(?:tienes|tienen|hay|busco|quiero) (?:un |el )?(?:reporte|informe|tablero))\b/.test(q)&&
       /\b(costo|costos|referencia|sicetac|tarifa|tarifas|indice)\b/.test(q)&&
       /\b(kilometros?|km|vehiculo|vehiculos|por configuracion|una ruta|por ruta|por distancia|por tipo de camion)\b/.test(q)&&
       !/\b(radio|bogota region|75|terreno|combustible|acpm|diesel|puerto|subida|historico|abastecimiento|presupuesto)\b/.test(q)){
      const keys=['indice-sicetac-vehiculo-km'];
      if(/\bruta\b/.test(q))keys.push('perfil-rutas-sicetac');
      return answer('orientacion','Costos por vehículo y distancia','Elige la configuración del vehículo, las horas logísticas y la banda de kilómetros. El reporte muestra cómo cambia el costo de referencia, sin cotizar el flete de una operación particular.',keys,{next:['¿Qué es el SICE-TAC?','¿Cómo cambió el SICE-TAC nacional?']});
    }
    if(/\b(rutas?|trayectos?|corredores?)\b/.test(q)&&/\b(mas|ranking|principales|mayor cantidad|top)\b/.test(q)&&
       /\b(viajes (?:con pago|pagados|con valor pagado)|viajes que se pagaron)\b/.test(q)&&
       !/\b(menos|valor total|costo|toneladas|valor promedio|sin pago|hoy|mes|ano|solo|desde|hacia|por ciudad|intermunicipal|urbanos?)\b/.test(q)&&
       !places(q.split(' ')).length&&!temporal(q).points.length&&!temporal(q).yrs.length){
       const filas=Object.entries(d.ports).sort((a,b)=>b[1][3]-a[1][3]).slice(0,3);
       return answer('calculado','Rutas con más viajes pagados','Ordené los trayectos entre capitales y puertos por viajes con un pago mayor que cero. Cada sentido se cuenta por separado.',['ports'],
         {label:`Capitales y puertos · ${windowName} de ${current}`,details:filas.map(([par,v])=>[labelRoute(par),num(v[3])]),
          note:'Este listado cubre los corredores del informe de puertos. El Top 50 nacional incluye también viajes sin pago.',
          next:filas.slice(0,2).map(([par])=>`Viajes pagados de ${byCode.get(par.slice(0,8)).name} a ${byCode.get(par.slice(9)).name}`)});
    }
    if(/\b(valor (del|de un) viaje|tarifas?|fletes?|precio (del|de un) viaje|cuanto cuesta (ir|viajar|transportar|llevar)|costo del viaje)\b/.test(q)&&
       !/\b(acpm|diesel|combustible|indice|valor pagado|por tonelada|por kilometro|pagos|como se calcula|mercancia)\b/.test(q)){
      const par=places(q.split(' '));
      if(par.length===2&&par.every(x=>x.options.length===1)){
        const [a,b]=par.map(x=>x.options[0]);
        const id=a.code+'-'+b.code;
        const prev=d.ports[id],trayecto=`${a.name} a ${b.name}`;
        const keys=[...(prev?['ports']:[]),'indice-sicetac-vehiculo-km',...(d.top[id]?['top']:[])];
        const next=prev?[`Valor pagado de ${trayecto}`,`Viajes pagados de ${trayecto}`]:[...(d.top[id]?[`Viajes de ${trayecto}`]:[]),'¿Qué mide el SICE-TAC?'];
        return answer('limite','¿Buscas una cotización?',`Para cotizar de ${trayecto} hacen falta el vehículo, la carga y las condiciones del viaje. `+(prev?'En el reporte portuario puedes revisar los pagos acumulados de ese sentido. Para analizar costos, consulta el índice por distancia y vehículo.':'Puedes revisar la evolución del costo por tipo de vehículo y rango de distancia. El valor exacto para ese viaje requiere una cotización.'),keys,{next});
      }
    }
    if(/\b(que reportes|que informes|cuales reportes|que datos)\b.*\b(sobre|de|del|para)\b/.test(q)&&find(q).length)return guide(q);
    if(/\b(que reportes|cuales reportes|cuantos reportes|catalogo|todos los reportes|lista de reportes|que datos tienes|que informes|biblioteca)\b/.test(q)&&!/\b(sobre|para|acerca de)\b/.test(q))
      return answer('orientacion',`${Object.keys(d.reports).length} reportes públicos`,`Puedes abrir cualquiera de los reportes. En diez de ellos puedo consultar series o agregados.${muestras.activas.size?' En otros '+muestras.activas.size+' puedo mostrar ejemplos de filas verificadas.':''} El período depende de la fuente.`,[biblioteca],{library:true,next:['¿Dónde veo los puertos?','¿Qué mide el SICE-TAC?']});
    const urbana=participacion(raw,q,s);
    if(urbana)return urbana;
    const askProof=/\b(fuente|de donde (sale|salen|sacas|sacaste|viene|vienen)|de donde es|como lo calculaste|como llegaste|verifica|respaldo|en (?:que|cual) (?:reporte|parte|tablero|informe|seccion|grafica|grafico)|donde|como (?:compruebo|verifico|reviso)|(?:manda|dame|pasa)\w* (?:el )?(?:link|enlace)|reporte (?:habla|muestra|tiene))\b/.test(q)
      &&!/\b(acpm|galon|diesel|sicetac|cargues?|descargues?|precio|peajes|vehiculos?|capital|horas|kilometros|indice|puertos?|viajes|toneladas|rutas|manifestos?|top|accesos|bogota|pagos|pagados|urbano\w*|mes de|presupuesto|nacional|camiones|combustible)\b/.test(q)&&!temporal(q).points.length;
    if(askProof&&s.refs?.length){
      const keys=s.refs.filter(k=>Object.hasOwn(d.reports,k));
      return answer('orientacion',s.titulo||'Aquí encuentras el dato',s.proof||'Abre la sección correspondiente al indicador.',keys,{context:s,showProof:true,next:['¿Qué reportes hay?']});
    }
    if(!s.refs?.length&&askProof&&/\b(ese valor|ese dato|esa cifra|esa informacion|esa cantidad|eso|lo veo|lo verifico|lo encuentro|lo busco|ese numero|lo dice|lo compruebo)\b|^(fuente|y la fuente|donde|link|en que reporte|en que parte|en que grafica aparece)$/.test(q))
      return clarify('¿Qué cifra quieres ubicar?','Pega el número con su unidad o dime el indicador y el período. Puedo comprobarlo en las series públicas.',[`¿Dónde aparecen los ${num(d.top["11001000-13001000"]?.[3]??d.activity.inter[d.cut][0])} viajes?`,'¿Dónde se ve el precio del ACPM?']);
    if(/\b(incluyen|incluye|incluian|consideran|toman en cuenta|incluiste|incluyes) (los |viajes |los viajes )?urbanos\b/.test(q)&&!/\b(cuantos|cuantas|cuanto|si|incluyendo)\b/.test(q))return answer('orientacion','Cómo se cuentan los urbanos',s.scope==='all'?'La última cifra incluye los viajes urbanos e intermunicipales.':s.scope==='urban'?'La última cifra corresponde solo a los viajes urbanos.':'La lectura de viajes intermunicipales excluye los urbanos. Para ver ambos juntos elige “Incluye urbanos”.',['score','sice'],{context:s,next:['¿Y contando los urbanos?']});
    if(/\b(que es|que significa|que mide|definicion|como se calcula|como se interpreta|que diferencia|diferencia entre|explicame|como leer)\b/.test(q)){
      if(/cargue|descargue|manifiesto/.test(q))return answer('orientacion','Cargues por cada descargue','El índice divide cargues entre descargues de manifiestos intermunicipales completos en el mismo municipio, mes y configuración. Por encima de 1 predominan los cargues. Si no hay descargues, el cociente queda sin definir.',['balance',meta],{next:example.balance});
      if(/urban|intermunicipal/.test(q))return answer('orientacion','¿Cambia el municipio?','Un viaje intermunicipal conecta municipios distintos. En uno urbano el municipio de origen coincide con el de destino. El total con urbanos ya incluye los intermunicipales.',['score','sice'],{next:[`Viajes intermunicipales de ${date(d.cut)}`,`Viajes con urbanos en ${date(d.cut)}`]});
      if(/sicetac/.test(q)&&/rndc/.test(q))return answer('orientacion','Actividad y costos','El RNDC registra viajes, toneladas y pagos declarados. El SICE-TAC calcula referencias de costo según la ruta, el vehículo y la operación. Las dos medidas responden preguntas distintas.',['score','sice',meta],{next:example.sice});
      if(/sicetac/.test(q))return answer('orientacion','SICE-TAC','Es el Sistema de Información de Costos Eficientes para el Transporte Automotor de Carga. El índice de esta consulta sigue el cambio de una canasta de rutas con una base de 100 puntos.',['sice',meta],{next:['¿Cómo cambió el SICE-TAC nacional?','¿Y en Bogotá?']});
      if(/rndc/.test(q))return answer('orientacion','RNDC','El Registro Nacional de Despachos de Carga recoge información declarada sobre la operación del transporte de carga en Colombia. En estos reportes puedes consultar actividad, toneladas y pagos.',[meta,'score'],{next:example.score});
      if(/acpm|diesel/.test(q))return answer('orientacion','ACPM','Es el combustible diésel. El seguimiento presenta precios de referencia por galón. El simulador estima qué pasaría con el costo del viaje si el precio subiera.',['acpm','diesel'],{next:example.diesel});
      if(/pagad|pago/.test(q))return answer('orientacion','Viajes con pago','El reporte de puertos cuenta viajes con valor pagado mayor que cero. El Top 50 incluye registros sin pago. Una operación vacía se identifica con un campo distinto.',['ports','top'],{next:example.ports});
      return guide(q,[...(find(q).length?find(q):[report])]);
    }
    if(/\b(corte|actualiz\w*|hasta cuando|que fecha|de cuando|hasta que mes|dato actual del rndc|datos mas recientes|ultimos datos)\b/.test(q)&&metric(q)==null&&!/\b(viajes|precio|toneladas|indice|costo|aumento)\b/.test(q))
      return answer('orientacion','Cada reporte tiene su propio corte','La fecha de actualización de la página puede ser posterior al último período observado.',['score','balance','sice','acpm'],{details:[['Viajes del RNDC',first(date(d.cut))],['Cargue y descargue 3S3',first(date(latest(d.loads)))],['Índice SICE-TAC',first(date(latest(d.sice)))],['ACPM observado',first(date(latest(d.acpm)))]],next:suggestions});
    if(/\b(pares de ciudades|trayectos|rutas|corredores)\b/.test(q)&&/\b(encabezan|ranking|clasificacion|lista|mas frecuentes)\b/.test(q)&&/viajes/.test(q)&&!/puerto|horas|diesel|sicetac/.test(q))return guide(q,['top']);
    if(/capitale?s?\b/.test(q)&&/puerto|buenaventura|cartagena|barranquilla|santa marta/.test(q)&&/pag[o a]|retorno|regresa|tonelaje/.test(q)&&!/sicetac|diesel/.test(q))return guide(q,['ports']);
    if(/\b(288)\b/.test(q)&&/\b230\b/.test(q)&&/hora/.test(q))return guide(q,['impacto-horas-operativas-288-230']);
    if(/\b(presupuesto|sensibilidad)\b/.test(q)&&/\b(v2|dos corredores|version reducida)\b/.test(q))return guide(q,['sensibilidad-presupuesto-sicetac-v2']);
    if(/\b(horas?)\b/.test(q)&&/\b(100|cien) rutas\b/.test(q))return guide(q,['sicetac-horas']);
    if(/\b(sabana|bogota region|75 km|75 kilometros)\b/.test(q)&&/costos?|sicetac|region|radio/.test(q))return guide(q,['bogota-region-sicetac']);
    if(/\b(ficha|fichas)\b/.test(q)&&/\bbogota\b/.test(q))return guide(q,['fichas-analisis-transporte-bogota']);
    if(/\b(donde|como veo|como puedo ver|buscar reporte|abre|busca|en que reporte|reporte de|reporte sobre|informe de|en que informe|que publicacion|que tablero|que informe|cual es la publicacion|link|enlace|ver reporte|metodologia|cual reporte|cual informe|cual publicacion|en cual tablero|en que tablero)\b/.test(q)){
      if(/\b(toneladas|tonelaje|valores pagados|pagos declarados)\b/.test(q)&&!places(q.split(' ')).length&&comprensible(q.split(' '),[])&&!/\b(vacios?|urbanos?|ruta|camiones|todos|puertos?|vehiculos|contando|incluyendo)\b/.test(q))return guide(q,['score']);
      if(/\b(manifiestos?|cargues?|descargues?)\b/.test(q))return guide(q,['balance']);
      if(/entre municipios|de un municipio a otro|intermunicipal/.test(q)&&/viajes?|despachos?|toneladas?|carga/.test(q))return guide(q,['score']);
      if(/retorn|regresa|pago|pagad/.test(q)&&/puerto|capitales/.test(q))return guide(q,['ports']);
      if(/\b(combustible|acpm|diesel|galon)\b/.test(q)){
        const scenario=!/sin (simular|aumentos)/.test(q)&&/(ensayo|sobrecosto|sube|simul|aument|alza)/.test(q);
        return guide(q,[scenario?'diesel':'acpm']);
      }
      if(/\b(canasta nacional|indice nacional|indice de costos)\b/.test(q)){
        const r=guide(q,['sice']);r.context={topic:'index',p:latest(d.sice),refs:['sice']};return r;
      }
      if(/viajes|trayectos|corredor/.test(q)&&places(q.split(' ')).length===2)return guide(q,[/con pago|pagados|pago positivo/.test(q)?'ports':'top']);
      return guide(q);
    }
    if(/\b(predecir|proyect\w*|pronostic\w*|futuro|espera para|ocurrira|va a pasar|habra|proximo|manana|a futuro|estimacion de viajes|por que|causa\w*|motivo\w*)\b/.test(q)&&!/(acpm|diesel|galon)/.test(q))
      return missing('Los reportes permiten describir cambios y comparar períodos. Para responder sobre causas o pronósticos hace falta evidencia adicional.',[meta]);
    if(/\b(cotiza\w*|fletes?|tarifas?|cuanto (vale|cuesta|cobran|cobra|cobro|debo cobrar|me sale)|valor de (un|el) viaje|precio de un viaje|peajes?|cuanto cuesta transportar|costos? (de|del|para|entre|por)|a como esta el viaje|cobra\w*|precio (de la ruta|del viaje))\b/.test(q)&&!/\b(acpm|diesel|galon|indice)\b/.test(q))
      return answer('limite','¿Buscas una cotización?','Puedo consultar pagos agregados del RNDC o simular el efecto del diésel. Para cotizar un viaje se necesitan sus condiciones de operación.',['diesel','ports'],{next:[example.diesel[0],example.ports[1]]});
    if(/\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+(?:de |del )?\d{1,2}\b|\b(dia|hoy|ayer|seman\w*|trimestre\w*|bimestre\w*|semestre\w*|diario\w*|diaria\w*|promedio diario|cada dia|promedio mensual)\b/.test(q)&&!/\b(acpm|diesel|galon)\b/.test(q))
      return missing('La consulta trabaja con meses cerrados o acumulados publicados. Escribe un mes y un año para revisar el dato.',[biblioteca]);
    const words=q.split(' '), geoMatches=places(words);
    if(/\b(viajes|toneladas|pagos|cargues|descargues)\b.*\b(mayor|mas|menos|menor|maximo|minimo|mejor|peor)\b/.test(q)&&/\b(que mes|cual mes|en que ano|en cual ano)\b/.test(q))
      return clarify('¿Qué serie te interesa revisar?', 'Por ahora puedo comparar meses concretos. El gráfico y la tabla muestran la serie completa.',example.score,['score']);
    if(/\b(cuanto se (?:paga|pago) por viaje|pago por viaje|valor por viaje|costo por viaje)\b/.test(q)&&!/\b(acpm|diesel)\b/.test(q))return missing('El valor por viaje depende de qué viajes integran el cálculo. Esta muestra presenta el pago total y el valor por tonelada.',['score','ports'],[`Valor pagado en ${date(d.cut)}`,`¿Cuánto se pagó por tonelada en ${date(d.cut)}?`]);
    const metricNow=metric(q), scope=scopeOf(q);
    const hasDate=temporal(q).points.length>0||/\b(20\d\d|20\d{4}|mes anterior|ano anterior|pasado|acumulado|este ano|este mes|mismo mes)\b/.test(q);
    const isFuel=/\b(acpm|diesel|galon|combustible|simula|simulacion)\b/.test(q);
    const isSice=/\b(sicetac|indice nacional|indice de costos|indice por capitales?|indice de movilizacion)\b/.test(q);
    const isBalance=/\b(cargues?|descargues?|cargaron|descargaron|manifiestos?|balance de carga|indice por municipio|indice de compensacion)\b/.test(q);
    const isAccess=/\b(entraron|entradas?|llegaron|llegan|ingresaron|ingresan|salidas?|salieron|salen|paso probable|pasaron|pasan|accesos?|viajes (?:a|desde|hacia) bogota|toneladas (?:a|hacia|desde) bogota)\b/.test(q);
    const follow=/^(y |tambien |solo |ahora |compara|inclu|contando|con |sin |cuantos fueron|en |cuanto (subio|bajo)|frente |mes |el mes |el ano |mismo |que tal |sentido |al reves|de regreso|al contrario|del |via |ruta \d|variante |id )/.test(q)||hasDate||s.pending;
    const explicitNational=/\b(nacional|pais|colombia|a nivel nacional)\b/.test(q);
    if(geoMatches.some(x=>x.options.length>1)&&!isSice){
      const options=geoMatches.find(x=>x.options.length>1).options;
      return clarify('Hay varios municipios con ese nombre','Indica el departamento junto al municipio o usa su código DANE.',options.slice(0,3).map(x=>`Cargues en ${x.name}, ${x.dep}`),['balance']);
    }
    if(geoMatches.length>2)return clarify('Vamos con un trayecto a la vez','Indica un origen y un destino.',example.ports,['top']);
    const cities=geoMatches.map(x=>x.options[0]);
    let pair=cities.length===2?cities.map(x=>x.code).join('-'):null;
    if(pair&&/\b(?:hacia|hasta|a) [a-z ]+ (?:desde|saliendo de|procedente de) [a-z ]+/.test(q)&&!/\bdesde [a-z ]+ (?:a|hasta|hacia)\b/.test(q))pair=pair.split('-').reverse().join('-');
    const reverse=/\b(sentido contrario|al reves|vuelta|invers[oa]|regreso|al contrario|otra direccion|retorno)\b/.test(q);
    if(!pair&&!cities.length&&(follow||reverse||isFuel)&&s.pair&&!explicitNational)pair=reverse?s.pair.split('-').reverse().join('-'):s.pair;
    const prevCity=s.city&&follow&&!explicitNational?byCode.get(s.city):null;
    let city=cities[0]||prevCity;
    if(city&&cities.length===1&&s.pending&&s.origin&&city.code!==s.origin)pair=s.origin+'-'+city.code;
    if(/\b(vehiculos unicos|vehiculos disponibles|disponibilidad|camiones disponibles|flota disponible|capacidad disponible|camiones hay|empresas?|transportadoras?|generadores?|pasajeros?|accidentes?|bloqueos?|cierres?|clima|dolar|inflacion|conductores|exportaciones|importaciones)\b/.test(q))
      return missing('Esta consulta se limita a las cifras agregadas de los reportes de carga. No tengo una fuente para ese detalle.',[biblioteca]);
    if(/\b(granel|cemento|cafe|carbon|alimentos?|azucar|aguacate|ganado|arroz|frutas?|productos?|mercancias?|contenedores?|alimentos|gasolina|maiz|flores|liquidos?)\b/.test(q)&&!isFuel)
      return answer('orientacion','Consulta por mercancía','El tablero nacional permite buscar mercancías. Aquí no tengo el desglose validado para esa selección.',['sice'],{next:example.score});
    const fuelFollow=s.topic==='fuel'&&!isBalance&&!isSice&&(follow||/\b(sube|sube a|alza|furgon|refrigerad\w*|estacas|c3s3|3s3|c2m10|c3)\b/.test(q)||/^\d+$/.test(q))&&metricNow==null;
    if(isFuel&&/\b(?:porcentaje|precio actual en|manana|pronostico|proyeccion|gasolina|cuanto va a subir)\b/.test(q))return missing('Puedo mostrar precios históricos del ACPM y escenarios de aumento por galón. No tengo esa previsión o desglose.',['acpm','diesel'],example.acpm);
    if((isFuel&&!!(pair||/\b(impacto|si |simula\w*|sube|subiera|aumenta\w*|alza|subida|encarece|escenario|adicional\w*|baja)\b/.test(q)))||fuelFollow){
      if(isFuel&&hasDate&&!/\b(?:2000|2 mil)\b/.test(q)&&temporal(q).points.length)return missing(`El escenario de diésel usa la referencia de ${date(combustible)}. La serie observada se consulta aparte.`,['diesel','acpm'],example.diesel);
      return diesel(q,fuelFollow?s:{},pair,raw);
    }
    if(isFuel&&/\b(subio|bajo|aumento|cambio|variacion|crecio|vario)\b/.test(q)&&temporal(q).yrs.length&&!temporal(q).points.length){
      const y=temporal(q).yrs.at(-1),last=Object.keys(d.acpm).filter(p=>p.startsWith(y)).sort().at(-1);
      if(!last||!d.acpm[seq(y+'01',-1)])return missing('Para comparar el año necesito el precio observado del diciembre anterior y un dato en el año solicitado.',['acpm'],example.acpm);
      return series(date(seq(y+'01',-1))+' vs '+date(last),{},'price');
    }
    if(isFuel||s.topic==='price'&&follow&&!isSice&&!isBalance&&metricNow==null&&!cities.length){
      if(cities.length||/\b(gasolina|estacion)\b/.test(q))return missing('La serie disponible es una referencia del ACPM. No tengo un precio local por estación o ciudad.',['acpm'],example.acpm);
      return series(q,s.topic==='price'?s:{},'price');
    }

    if(isBalance||s.topic==='balance'&&follow&&!isSice&&!isAccess&&metricNow==null){
      if(pair||metricNow!==null&&!/manifiesto/.test(q))return missing('Los manifiestos se consultan por municipio. La vista de cargue y descargue no mide toneladas ni viajes por corredor.',['balance'],example.balance);
      return balance(s.pending&&s.topic==='balance'?s.q+' '+q:q,s.topic==='balance'?s:{},city);
    }
    if(/\b(horas|presupuesto\w*|montan\w*|distancia\w*|terreno|kilometros?|kilometraje|perfil|red vial|credito|bogota region|corredores portuarios|valle del cauca|comparativo historico)\b/.test(q))return guide(q);
    if(isSice||s.topic==='index'&&follow&&!cities[1]&&metricNow==null&&!isAccess&&!scope){
      if(pair||/\b(2s2|c2|c3|turbo|dobletroque|refrigerado|furgon|tarifa)\b/.test(q))return guide(q,['indice-sicetac-vehiculo-km','cap']);
      if(/\b(capitales|por ciudad)\b/.test(q)&&!city)return clarify('¿Cuál capital de origen?',`Escribe una ciudad para revisar el índice con base en ${date(d.base)}.`,example.cap,['cap'],{topic:'index',pending:true});
      return series(q,s.topic==='index'?s:{},'index',explicitNational?null:city);
    }
    if(pair&&/\b(?:ambos sentidos|los dos sentidos|ida y vuelta)\b/.test(q)&&metricNow===1){
      const inverso=pair.split('-').reverse().join('-');
      const fila=d.portTons?.[pair]||d.portTons?.[inverso];
      const {yrs,points}=temporal(q), y=yrs[0]||current;
      const parTexto=cities.map(x=>norm(x.name)).join(' y ');
      const pregunta=q.replace('entre '+parTexto+' ','entre # ');
      const medidas=/^(?:cuantas )?toneladas (?:se (?:movieron|movilizaron|transportaron) )?entre # (?:en )?(?:ambos sentidos|los dos sentidos|ida y vuelta)(?: en 20\d\d)?$/;
      if(!fila||!medidas.test(pregunta)||
         points.length||yrs.length>1||![current,prior].includes(y))
        return missing('El informe de puertos presenta la suma de ambos sentidos por corredor y ventana comparable. No puedo confirmar esa combinación.',['ports'],example.ports);
      const valor=fila[y===prior?0:1];
      if(!Number.isFinite(valor)||valor<0)return missing('No tengo el total validado para ese corredor.',['ports'],example.ports);
      return answer('observado',num(valor)+' toneladas','El corredor suma ida y regreso en los viajes con pago positivo del reporte de capitales y puertos.',['ports'],{
        value:Math.round(valor),unit:'toneladas',localView:true,label:cities.map(x=>x.name).join(' ↔ ')+' · '+windowName+' de '+y,
        context:{topic:'route',pair,paid:true,both:true,m:1,year:y},next:['Viajes pagados de '+cities.map(x=>x.name).join(' a ')]});
    }
    if((pair||isAccess)&&!isFuel&&!comprensible(words,geoMatches))
      return missing('No tengo un desglose validado para todos esos filtros. Prueba con dos municipios y viajes o toneladas.',['top','ports'],example.top);
    if(city&&isAccess&&!pair&&city.code!=='11001000')
      return missing('La consulta de entradas y salidas por corredor solo cubre Bogotá. Para otros municipios puedo revisar los manifiestos de cargue y descargue de 3S3.',['access','balance'],[`Cargues en ${city.name}`]);
    if(!pair&&(city?.code==='11001000'||(!city&&s.topic==='access'&&follow))&&(isAccess||s.topic==='access'&&follow&&!explicitNational)){
      return clarify('¿Qué bloque de Accesos quieres ver?','Elige entradas, salidas o pasos probables por Bogotá.',example.access,['access']);
    }
    if(/\b(top|ranking|principales rutas|mas viajes|rutas mas|rutas principales|ruta con|rutas con|mas transitad\w*)\b/.test(q)&&!pair&&!cities.length&&(/\brutas?\b/.test(q)||/\btop\b/.test(q))){
      if(metricNow===1||metricNow===2||hasDate||/pagados|puertos/.test(q))return guide(q,['top','ports']);
      return ranking(q);
    }
    if(pair||s.topic==='route'&&follow&&!explicitNational&&!cities.length){
      if(explicitNational)return clarify('¿Qué quieres revisar primero?','Puedo comparar los datos nacionales o consultar un trayecto concreto.',example.top);
      if(!/\b(viajes|flete|pago|pago|valor|toneladas|carga|pagados|total|totales|viaje|movilizaron|ruta|corredor|retorno|regreso|entre|de|a)\b/.test(q)&&!follow&&!reverse)return guide(q);
      return routes(q,s.topic==='route'&&(!cities.length||s.pending)?s:{},pair,metricNow??(s.topic==='route'&&(!cities.length||s.pending)?s.m:0)??0);
    }
    if(cities.length||/\b(ruta|trayecto|origen|destino|ciudad|departamentos?|corredor|puerto)\b/.test(q)){
      if(city?.code==='11001000'&&/\b(entr|sal|bogota)/.test(q)&&!/\b(desde|hacia|hasta|de bogota a|viaje de bogota)\b/.test(q))
        return clarify('¿Qué quieres ver de Bogotá?','Puedo revisar las entradas y salidas de la ciudad o un trayecto concreto.',[...example.access,'Viajes de Bogotá a Cartagena'],['access','top']);
      if(!cities.length)return guide(q);
      return clarify('¿Cuál es el trayecto?','Para los viajes por corredor necesito origen y destino. Para un municipio puedo consultar cargues y descargues de 3S3.',[`Cargues en ${city.name}`,'Viajes de Bogotá a Cartagena'],['balance','top'],{topic:'route',origin:city.code,pending:true,m:metricNow??0,paid:/pagados/.test(q)});
    }
    if(metricNow!=null||scope||s.topic==='national'&&follow||hasDate&&['score','sice'].includes(report)){
      const st=s.topic==='national'&&(!explicitNational||follow)?s:{};
      if(!comprensible(words,geoMatches))return missing('No tengo un desglose para todos esos filtros. Puedo darte el agregado de Colombia o llevarte al reporte con el detalle disponible.',['sice','score'],example.score);
      if(/\b(toneladas|viajes)\b.*\by\b.*\b(viajes|toneladas|valor pagado)\b/.test(q))
        return clarify('¿Cuál indicador revisamos primero?','Para comparar con la misma base, elige viajes, toneladas o valor pagado.', ['Viajes intermunicipales','Toneladas intermunicipales','Valor pagado intermunicipal'],['score']);
      return national(q,st,metricNow??st.m??0,scope||st.scope||'inter');
    }
    if(/^(resumen|que muestra|que dice|como leo|ayudame con)( este| el)?( reporte| informe| tablero)?$/.test(q))return guide(q,[report]);
    return guide(q);
  }
  function ask(raw,state={},report='score'){
    const result=lectura.comprobar(responder(raw,state,report));
    if(result.lectura)return result;
    if(result.context&&(result.kind!=='orientacion'||result.localView)&&!result.context.pending){
      result.context={...result.context,titulo:result.title,refs:result.sources.map(x=>x.key).filter(Boolean),proof:[result.label,result.note].filter(Boolean).join('. ')};
    }
    if(!result.context&&result.kind==='orientacion'&&result.sources[0]?.key)
      result.context={refs:result.sources.map(x=>x.key).filter(Boolean),titulo:result.title,proof:result.body};
    if(result.context?.topic==='sample'&&result.recorrido)return result;
    return ubicador.adjuntar(result);
  }
  function orientar(keys){
    const r=lectura.comprobar(guide('',keys));
    if(r.lectura)return r;
    if(r.sources[0]?.key)r.context={refs:keys,titulo:r.title,proof:r.body};
    return ubicador.adjuntar({...r,showProof:true});
  }
  return {ask,find,orientar,crucePagos:q=>ubicador.adjuntar(lectura.comprobar(crucePagos(q))),source,dates,date,when,shortDate,months:meses,example,muestras:muestras.activas,suggestions,aggregate,fmt,num,change,metricNames,kindNames,latest,seq,current,prior,urls,reportKey:slug=>Object.keys(d.reports).find(k=>d.reports[k].id===slug)};
}
if(typeof module!=='undefined'&&module.exports)module.exports=BrunoReportes;
