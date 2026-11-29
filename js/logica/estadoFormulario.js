// Los estados del formulario y lo que la interfaz muestra en cada uno.
// Un único sitio decide el texto del botón, si está bloqueado y qué mensaje se anuncia.

export const EstadoFormulario = Object.freeze({
  EDITANDO: 'editando',
  VALIDANDO: 'validando',
  GUARDANDO: 'guardando',
  GUARDADO: 'guardado',
  ERROR: 'error',
});

export function presentacion(estado, { nueva = true, motivo = 'validacion', numErrores = 0, detalle = '' } = {}) {
  const textoGuardar = nueva ? 'Añadir planta' : 'Guardar cambios';
  switch (estado) {
    case EstadoFormulario.EDITANDO:
      return { bloqueado: false, ocupado: false, textoBoton: textoGuardar, tono: 'neutro', mensaje: 'Completa los campos obligatorios (*).' };
    case EstadoFormulario.VALIDANDO:
      return { bloqueado: true, ocupado: true, textoBoton: 'Comprobando…', tono: 'neutro', mensaje: 'Comprobando los datos…' };
    case EstadoFormulario.GUARDANDO:
      return { bloqueado: true, ocupado: true, textoBoton: 'Guardando…', tono: 'neutro', mensaje: 'Guardando la planta…' };
    case EstadoFormulario.GUARDADO:
      return { bloqueado: true, ocupado: false, textoBoton: 'Guardada ✓', tono: 'exito', mensaje: 'Planta guardada correctamente.' };
    case EstadoFormulario.ERROR:
      return motivo === 'guardado'
        ? { bloqueado: false, ocupado: false, textoBoton: 'Reintentar', tono: 'error', mensaje: `No se ha podido guardar. ${detalle} Tus datos siguen en el formulario.`.trim() }
        : { bloqueado: false, ocupado: false, textoBoton: textoGuardar, tono: 'error', mensaje: `Revisa ${numErrores === 1 ? 'el campo marcado' : `los ${numErrores} campos marcados`}.` };
    default:
      throw new Error(`Estado de formulario desconocido: ${estado}`);
  }
}
