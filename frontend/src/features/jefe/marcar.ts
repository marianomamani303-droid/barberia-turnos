import { pedir } from '../../compartido/api'
import { precio } from '../../compartido/formato'
import type { Estado, Turno } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'

const MENSAJE: Record<Estado, (t: Turno) => string> = {
  completado: (t) => `${t.cliente}: cobrado ${precio(t.precio)}`,
  ausente: (t) => `${t.cliente}: anotado como falta`,
  cancelado: () => 'Turno cancelado. El horario quedó libre.',
  confirmado: (t) => `${t.cliente}: volvió a confirmado`,
}

// Cambia el estado de un turno y avisa cómo salió. Devuelve si funcionó.
export async function marcar(turno: Turno, estado: Estado): Promise<boolean> {
  try {
    await pedir(`/panel/turnos/${turno.id}/estado`, 'PATCH', { estado })
    avisar(MENSAJE[estado](turno))
    return true
  } catch (e) {
    avisar((e as Error).message, 'error')
    return false
  }
}
