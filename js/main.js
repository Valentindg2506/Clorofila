// Punto de entrada: aplica preferencias, monta la estructura y arranca el enrutador.

import * as almacen from './nucleo/estado.js';
import { aplicarPreferencias, suscribirPreferencias, preferencias } from './nucleo/preferencias.js';
import { iniciarEnrutador, alCambiarRuta, refrescarVista, rutaActual } from './nucleo/enrutador.js';
import { metricas } from './nucleo/registroMetricas.js';
import { necesitaRiego } from './logica/datos.js';
import { montarBarraMenus, montarMenuMovil } from './interfaz/barraMenus.js';
import { montarBarraHerramientas, refrescarBarraHerramientas } from './interfaz/barraHerramientas.js';
import { montarNavegacion, refrescarNavegacion } from './interfaz/navegacion.js';
import { montarPanelAyuda, refrescarPanelAyuda } from './interfaz/panelAyuda.js';
import { instalarAtajos } from './interfaz/atajos.js';
import { montarPanelVoz } from './interfaz/voz.js';
import { avisar } from './interfaz/dialogos.js';
import { vistaHoy } from './vistas/hoy.js';
import { vistaPlantas } from './vistas/plantas.js';
import { vistaFormulario } from './vistas/formulario.js';
import { vistaFicha } from './vistas/ficha.js';
import { vistaMapa } from './vistas/mapa.js';
import { vistaDiario } from './vistas/diario.js';
import { vistaInforme } from './vistas/informe.js';
import { vistaEstilos } from './vistas/estilos.js';

const $ = (id) => document.getElementById(id);

aplicarPreferencias();
montarBarraMenus($('barra-menus'));
montarMenuMovil($('boton-mas'));
montarBarraHerramientas($('barra-herramientas'));
montarNavegacion($('navegacion'), $('nav-inferior'));
montarPanelAyuda($('panel-ayuda'));
montarPanelVoz($('panel-voz'));
instalarAtajos();

function refrescarEstructura() {
  refrescarBarraHerramientas();
  refrescarNavegacion();
  refrescarPanelAyuda();
}

almacen.suscribir(() => { refrescarVista(); refrescarEstructura(); });
suscribirPreferencias((_, clave) => {
  refrescarEstructura();
  if (['tema', 'simularFallo'].includes(clave) && ['informe', 'estilos'].includes(rutaActual()?.id)) refrescarVista();
});
alCambiarRuta(refrescarEstructura);

iniciarEnrutador($('principal'), [
  { id: 'hoy', patron: /^#\/hoy$/, vista: vistaHoy },
  { id: 'plantas', patron: /^#\/plantas$/, vista: vistaPlantas },
  { id: 'mapa', patron: /^#\/mapa$/, vista: vistaMapa },
  { id: 'formulario', patron: /^#\/plantas\/nueva$/, vista: vistaFormulario },
  { id: 'ficha', patron: /^#\/plantas\/([\w-]+)$/, vista: vistaFicha, parametros: (m) => ({ id: m[1] }) },
  { id: 'formulario', patron: /^#\/plantas\/([\w-]+)\/editar$/, vista: vistaFormulario, parametros: (m) => ({ id: m[1] }) },
  { id: 'diario', patron: /^#\/diario$/, vista: vistaDiario },
  { id: 'informe', patron: /^#\/informe$/, vista: vistaInforme },
  { id: 'estilos', patron: /^#\/estilos$/, vista: vistaEstilos },
]);

metricas.iniciarSesion();

// Aviso no modal al abrir: informa sin interrumpir.
const pendientes = almacen.obtener().plantas.filter((p) => necesitaRiego(p)).length;
if (preferencias().avisos && pendientes && rutaActual()?.id !== 'hoy') {
  avisar({
    tipo: 'aviso',
    mensaje: `Hoy toca regar ${pendientes} ${pendientes === 1 ? 'planta' : 'plantas'}.`,
    accion: { etiqueta: 'Ver cuáles', alPulsar: () => { location.hash = '#/hoy'; } },
  });
}
