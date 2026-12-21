export interface Feriado {
  fecha: string
  nombre: string
}

// Feriados nacionales argentinos que no se trasladan
const FIJOS: [string, string][] = [
  ['01-01', 'Año Nuevo'],
  ['03-24', 'Día de la Memoria'],
  ['04-02', 'Día del Veterano y de los Caídos en Malvinas'],
  ['05-01', 'Día del Trabajador'],
  ['05-25', 'Revolución de Mayo'],
  ['06-20', 'Paso a la Inmortalidad de Belgrano'],
  ['07-09', 'Día de la Independencia'],
  ['12-08', 'Inmaculada Concepción'],
  ['12-25', 'Navidad'],
]

// Domingo de Pascua (algoritmo de Meeus/Jones/Butcher)
function pascua(anio: number): number {
  const a = anio % 19
  const b = Math.floor(anio / 100)
  const c = anio % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return Date.UTC(anio, Math.floor(n / 31) - 1, (n % 31) + 1)
}

export function feriadosDe(anio: number): Feriado[] {
  const respectoDePascua = (dias: number) => new Date(pascua(anio) + dias * 86_400_000).toISOString().slice(0, 10)
  return [
    ...FIJOS.map(([dia, nombre]) => ({ fecha: `${anio}-${dia}`, nombre })),
    { fecha: respectoDePascua(-48), nombre: 'Carnaval' },
    { fecha: respectoDePascua(-47), nombre: 'Carnaval' },
    { fecha: respectoDePascua(-2), nombre: 'Viernes Santo' },
  ].sort((a, b) => a.fecha.localeCompare(b.fecha))
}
