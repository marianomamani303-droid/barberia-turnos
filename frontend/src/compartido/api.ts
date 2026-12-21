// En producción el backend sirve también la web, así que la API está en el mismo sitio
const URL_API = import.meta.env.VITE_URL_API ?? (import.meta.env.DEV ? 'http://localhost:3000/api' : '/api')

export const EVENTO_SESION_VENCIDA = 'sesion-vencida'

export class ErrorApi extends Error {
  status: number
  constructor(status: number, mensaje: string) {
    super(mensaje)
    this.status = status
  }
}

// Único lugar que habla con el backend. Uso: await pedir<Turno[]>('/turnos/mios')
export async function pedir<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(URL_API + ruta, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      credentials: 'include', // para que viaje la cookie de la sesión
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    // fetch solo falla así cuando no llega al servidor (apagado, sin internet, CORS)
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Probá de nuevo en un rato.')
  }

  const datos = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    if (respuesta.status === 401 && !ruta.startsWith('/auth/')) {
      window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA))
    }
    throw new ErrorApi(respuesta.status, datos?.mensaje ?? 'Algo salió mal. Probá de nuevo.')
  }
  return datos as T
}
