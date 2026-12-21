export type Rol = 'cliente' | 'barbero' | 'admin'
export type Estado = 'confirmado' | 'completado' | 'ausente' | 'cancelado'

export interface Usuario {
  id: number
  nombre: string
  email: string
  rol: Rol
  creadoEn: string // en JSON las fechas llegan como texto
}

export interface Turno {
  id: number
  inicio: string // "2026-12-21T18:30", en hora de la barbería
  fin: string
  precio: number
  estado: Estado
  clienteId: number | null // null: lo anotó el jefe y no tiene cuenta
  cliente: string
  telefono: string | null
  email: string | null
  barberoId: number
  barbero: string
  servicioId: number
  servicio: string
}

export interface Servicio {
  id: number
  nombre: string
  duracion: number
  precio: number
  activo: boolean
}

export interface Barbero {
  id: number
  nombre: string
  especialidad: string
  activo: boolean
}

// Momento en que no se atiende. "hasta" no está incluido.
export interface Bloqueo {
  id: number
  barberoId: number | null // null: toda la barbería
  barbero: string | null
  desde: string
  hasta: string
  motivo: string
}

export interface Reglas {
  apertura: string
  cierre: string
  diasCerrados: number[]
  diasAnticipacion: number
  horasParaCancelar: number
  fechasCerradas: string[] // días próximos en que no abre nadie
  nombre: string
  direccion: string // vacío: no se muestra
  telefono: string
}

export interface Catalogo {
  servicios: Servicio[]
  barberos: Barbero[]
  reglas: Reglas
}
