/* El correo va al flujo de contacto existente. Esta función nunca recibe una respuesta
   del modelo ni ejecuta la acción de envío. La última decisión es del visitante. */
function conectarSolicitud(root,medir) {
  const $=s=>root.querySelector(s);
  const vista=$('#encargo'), form=$('#solicitud'), dato=$('#dato'), nombre=$('#nombre'), email=$('#email'),
    consentimiento=$('#autorizo'), confirmar=$('#confirmar'), recibo=$('#recibo'), chat=$('#scroll'), pie=$('footer');
  let volverA=null;
  const validar=(input,ok,err)=>input.setCustomValidity(ok?'':err);
  function validarCampos(){
    validar(dato,dato.value.trim().length>=8,'Indica el dato, lugar o período que necesitas.');
    validar(nombre,/^\p{L}[\p{L}\p{M} .’'\-]{1,89}$/u.test(nombre.value.trim()),'Escribe tu nombre, sin números ni direcciones.');
    validar(email,/^[a-z0-9][a-z0-9._+-]*@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email.value.trim()),'Escribe un correo válido para recibir la respuesta.');
  }
  function cerrar(){
    if(vista.hidden)return;
    vista.hidden=true; chat.hidden=false; pie.hidden=false;
    form.reset();form.elements.mensaje.value='';
    volverA?.focus({preventScroll:true}); volverA=null;
  }
  function abrir(pregunta=''){
    medir('formulario');
    volverA=root.activeElement;
    form.reset();
    dato.value=pregunta; recibo.hidden=true; confirmar.disabled=false;
    for(const input of [nombre,email,dato])input.setCustomValidity('');
    chat.hidden=true;pie.hidden=true;vista.hidden=false;vista.scrollTop=0;
    $('#titulo-encargo').focus({preventScroll:true});
  }
  $('#volver').addEventListener('click',cerrar);
  $('#solicitar').addEventListener('click',()=>abrir());
  form.addEventListener('input',validarCampos);
  form.addEventListener('submit',e=>{
    validarCampos();
    if(!e.isTrusted || e.submitter!==confirmar || confirmar.disabled || !form.reportValidity() ||
       form.elements._honey.value || !consentimiento.checked){
      e.preventDefault();return;
    }
    nombre.value=nombre.value.trim();email.value=email.value.trim();
    form.elements.mensaje.value='Bruno · Solicitud de reporte\n'+dato.value.trim()+
      '\n\nAutorización para registrar y responder la solicitud aceptada en la web. '+new Date().toISOString();
    medir('intento_envio');
    confirmar.disabled=true;
    recibo.hidden=false;
    recibo.scrollIntoView({block:'nearest'});
  });
  return {abrir,cerrar,visible:()=>!vista.hidden};
}
