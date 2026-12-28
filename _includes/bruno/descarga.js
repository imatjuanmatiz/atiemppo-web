/* Compartido entre el botón y el lector. Un único GET por origen al abrir el panel.
   Un error de transporte permite probar el respaldo. Un dato inválido lo impide. */
function recursosBruno(revision,leer=fetch){
  const remoto='https://raw.githubusercontent.com/imatjuanmatiz/atiemppo-web/bruno-datos-publicos/datos.json';
  const desarrollo=typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const lugares=['/assets/datos/bruno.json'];
  if(!desarrollo)lugares.unshift(remoto+(/^\d{10}$/.test(revision||'')?'?web='+revision:''));
  function descargar(url){
    const control=new AbortController();
    const cancelar=()=>control.abort();
    const reloj=setTimeout(cancelar,3500);
    const texto=(async()=>{
      try{
        const resp=await leer(url,{signal:control.signal,credentials:'omit',referrerPolicy:'no-referrer',
                                   cache:'no-cache',redirect:'error'});
        if(!resp.ok)return undefined;
        if(+resp.headers.get('content-length')>1800000)return null;
        const raw=await resp.text();
        return raw.length<=1800000?raw:null;
      }catch{return undefined}
      finally{clearTimeout(reloj)}
    })();
    return {url,texto,cancelar};
  }
  return {lugares,desarrollo,descargar};
}
if(typeof module!=='undefined'&&module.exports)module.exports=recursosBruno;
