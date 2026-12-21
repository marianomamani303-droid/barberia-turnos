import type { Turno } from '../../compartido/tipos'

// Descarga un archivo .ics que abre Google Calendar, el iPhone u Outlook,
// con un recordatorio una hora antes.
export function descargarCalendario(turno: Turno) {
  const formato = (momento: string) => `${momento.replace(/[-:]/g, '')}00`
  const limpiar = (texto: string) => texto.replace(/([\\;,])/g, '\\$1')
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Barberia turnos//ES',
    'BEGIN:VEVENT',
    `UID:turno-${turno.id}@barberia-turnos`,
    `DTSTAMP:${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`,
    `DTSTART:${formato(turno.inicio)}`,
    `DTEND:${formato(turno.fin)}`,
    `SUMMARY:${limpiar(`${turno.servicio} con ${turno.barbero}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Tu turno es en una hora', 'TRIGGER:-PT1H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ]
  const url = URL.createObjectURL(new Blob([lineas.join('\r\n')], { type: 'text/calendar' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `turno-${turno.inicio.slice(0, 10)}.ics`
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
