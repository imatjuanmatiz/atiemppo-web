window.iniciarBrunoReportes = async function(button,adelanto) {
  const select=document.querySelector('#report-choice');
  const catalogo=catalogoActual(document);
  if(!button||!select||catalogo.size===0||document.querySelector('#bruno-reportes'))throw Error();
  const datos=await cargarEdicion(catalogo,fetch,adelanto);
  let motor,edicion;
  if(datos){
    motor=BrunoReportes(datos);edicion=datos;
  }else{
    const guia=soloCatalogo(catalogo);
    motor=guia.motor;edicion={reports:guia.reports};
  }
  const host=document.createElement('aside');
  host.id='bruno-reportes';
  host.setAttribute('aria-label','Bruno, asistente de los reportes');
  host.hidden=true;
  const local=()=>motor.reportKey(new URL(select.value,document.baseURI).pathname.split('/').filter(Boolean).at(-1));
  function close(){
    host.hidden=true;button.setAttribute('aria-expanded','false');
    button.focus({preventScroll:true});
  }
  const panel=montarBruno({host,datos:edicion,motor,plantilla,estilos,alCerrar:close,contexto:local});
  document.body.append(host);
  button.setAttribute('aria-controls',host.id);
  function open(){host.hidden=false;button.setAttribute('aria-expanded','true');panel.open()}
  button.addEventListener('click',()=>host.hidden?open():close());
  select.addEventListener('change',()=>panel.reset());
  document.addEventListener('click',e=>{
    if(e.target.closest?.('[data-report-pick]'))requestAnimationFrame(()=>{if(local()!==panel.context())panel.reset()});
  });
  open();
};
