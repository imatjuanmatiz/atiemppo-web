/* Se separa la participación de los urbanos del incremento al reincorporarlos. */
function participacionBruno({d,aggregate,pct,when,fmt,anual,dates,norm,metricNames,temporal,missing,answer,clarify,places}){
  return (raw,q,s)=>{
    if(s.participacion&&/^(?:y |ahora )?(?:(?:en|de|para) )?(?:las |los )?(toneladas|viajes|despachos)$/.test(q)){
      raw='Porcentaje de '+q+' urbanos';
      q=norm(raw);
    }
    if(!/\burban[oa]s?\b/.test(q)||!/%|\b(participacion|proporcion|porcentaje|por ciento|que parte|cuanto representan|que tanto representan|cuantos de cada)\b/.test(q))return null;
    const texto=norm(raw.replace(/[0-9]+(?:[.,]\d+)?\s*%/g,' '));
    if(/pagados?|valores?|pesos|empresas?|por producto|por tipo|perecederos?|contenedores?|refrigerad\w*|cargues?|configuracion|3s3|vacio\w*|manifiestos?|camiones|precio|vehiculos?|cafe|pollo|mercancia|departamento|combustible|diesel|galon|sicetac|por ciudad|capitales?|proyecci\w*|pronostico|exportaci\w*/.test(texto)||places(texto.split(' ')).length)
      return missing('Puedo calcular la participación urbana nacional de los viajes o las toneladas, con el mismo período para los dos alcances.',['sice']);
    const m=/toneladas?|tonelaje/.test(q)?1:/viajes?|despachos?/.test(q)?0:s.topic==='national'?s.m:null;
    if(![0,1].includes(m)||/toneladas?/.test(q)&&/viajes?/.test(q))return clarify('¿Qué indicador quieres revisar?','El porcentaje cambia según el indicador.',['¿Qué porcentaje de los viajes fueron urbanos?','¿Qué porcentaje de las toneladas fueron urbanas?']);
    const explicit=temporal(texto);
    const keep=s.topic==='national'&&!explicit.points.length&&!explicit.yrs.length&&!/acumulad|este ano|mes pasado|este mes|ultimo mes/.test(texto);
    const t=keep?{a:s.a,p:s.p}:dates(texto,d.cut,{},true);
    if(!keep&&!t.explicit&&!/este mes|ultimo mes/.test(texto))t.a=anual;
    if(t.bad||!t.a||!t.p||explicit.yrs.length>1||/frente|versus|\bvs\b/.test(texto))
      return clarify('¿Qué período te interesa?','Revisemos un solo período para comparar los dos denominadores.',['¿Qué porcentaje de los viajes fueron urbanos en noviembre?']);
    const {a,p}=t, inter=aggregate(a,p,'inter',m),total=aggregate(a,p,'all',m);
    if(!(inter>0&&total>0))return missing('Faltan datos para comparar ambos alcances en ese período.',['sice']);
    const urban=total-inter, share=100*urban/total, lift=100*urban/inter;
    const n=raw.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if(n&&![share,lift].some(v=>Math.abs(v-Number(n[1].replace(',','.')))<.05001))
      return missing('Ese porcentaje no coincide con la participación ni con el incremento para el período consultado.',['sice'],['¿Qué porcentaje de los viajes fueron urbanos?']);
    const title=pct(share)+' del total',label='Colombia · '+when(a,p)+' · '+metricNames[m];
    const body=`La operación urbana aporta ${fmt(urban,m)} de un total de ${fmt(total,m)} ${metricNames[m]}. Al sumar los movimientos urbanos a los intermunicipales, el aumento es de ${pct(lift)}. El primer porcentaje usa el total y el segundo usa la base intermunicipal.`;
    const context={topic:'national',a,p,m,scope:'urban',participacion:true};
    return answer('calculado',title,body,['sice','score'],{label,value:share,context,showProof:!!n,details:[['Base intermunicipal',fmt(inter,m)],['Aumento al incluir urbanos',pct(lift)]],note:'Los dos porcentajes responden a preguntas distintas.',view:{m,scope:'urban',p,a},next:[m===0?'¿Y en toneladas?':'¿Y en viajes?','Viajes con urbanos en '+when(a,p),'¿Qué reportes hay?']});
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports=participacionBruno;
