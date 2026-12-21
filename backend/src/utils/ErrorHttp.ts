// Error con código HTTP. Uso: throw new ErrorHttp(409, 'mensaje')
// Lo atrapa solo el middleware manejoErrores.
export class ErrorHttp extends Error {
  status: number

  constructor(status: number, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorHttp'
    this.status = status
  }
}
