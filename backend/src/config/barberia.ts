// Reglas de la barbería. Cambialas acá y se aplican en toda la app.
export const barberia = {
  // Se muestran al pie de la portada. Lo que dejes vacío no aparece.
  nombre: 'Barbería',
  direccion: '',
  telefono: '',

  zonaHoraria: 'America/Argentina/Buenos_Aires',
  apertura: '09:00',
  cierre: '20:00',
  diasCerrados: [0],        // 0 = domingo, 1 = lunes... 6 = sábado
  pasoMinutos: 15,          // cada cuánto empieza un turno posible
  diasAnticipacion: 30,     // hasta cuántos días para adelante se puede reservar
  horasParaCancelar: 2,     // límite del cliente para cancelar o reprogramar
}
