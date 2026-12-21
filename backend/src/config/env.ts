// Lee el archivo .env (Node lo trae incorporado, no hace falta dotenv)
try {
  process.loadEnvFile()
} catch {
  // Si no hay .env, se usan las variables del sistema
}

function requerida(nombre: string): string {
  const valor = process.env[nombre]
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre} en el archivo .env`)
  }
  return valor
}

// Todas las variables de entorno en un solo lugar, ya con su tipo
export const env = {
  puerto: Number(process.env.PUERTO ?? 3000),
  origenFrontend: process.env.ORIGEN_FRONTEND ?? 'http://localhost:5173',
  esProduccion: process.env.NODE_ENV === 'production',
  // En producción (y en la demo) el backend también entrega la web compilada
  sirveWeb: process.env.NODE_ENV === 'production' || process.env.SERVIR_WEB === 'si',
  jwtSecreto: requerida('JWT_SECRETO'),

  db: {
    host: requerida('DB_HOST'),
    puerto: Number(process.env.DB_PUERTO ?? 3306),
    usuario: requerida('DB_USUARIO'),
    contrasena: process.env.DB_CONTRASENA ?? '',
    nombre: requerida('DB_NOMBRE'),
  },
}
