export interface Aviso {
  texto: string
  tipo: 'exito' | 'error'
}

export const EVENTO_AVISO = 'aviso'

// Muestra un cartelito abajo. Uso: avisar('Turno cancelado')
export function avisar(texto: string, tipo: Aviso['tipo'] = 'exito') {
  window.dispatchEvent(new CustomEvent<Aviso>(EVENTO_AVISO, { detail: { texto, tipo } }))
}
