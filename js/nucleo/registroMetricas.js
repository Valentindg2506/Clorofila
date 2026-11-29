// Instancia de las métricas conectada al almacenamiento del navegador.
import { crearMetricas } from '../logica/metricas.js';
import { leerAlmacen, escribirAlmacen } from './utilidades.js';

const CLAVE = 'clorofila.metricas.v1';

export const metricas = crearMetricas({
  leer: () => leerAlmacen(CLAVE),
  escribir: (datos) => escribirAlmacen(CLAVE, datos),
});
