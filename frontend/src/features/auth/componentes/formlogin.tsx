import { useState, type FormEvent } from "react"
import { Link } from "react-router"
import { enviarDatosLogin } from "../services/auth.api"
import { useSesion } from "../sesion"

function FormLogin(){
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [cargando, setCargando] = useState(false)
  const { setUsuario } = useSesion()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setCargando(true)

    try {
      // SoloVisitas ve que ya hay usuario y lo lleva a su dashboard
      setUsuario(await enviarDatosLogin(email, password))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setCargando(false)
    }
  }

  return(
    <form className="form-auth" onSubmit={handleSubmit}>
      <h2>Logueate</h2>
      <div className="form-campo">
        <label htmlFor="login-email">Email</label>
        <input id="login-email" type="email" autoComplete="email" placeholder="tu@email.com" value={email} onChange={(e)=>setEmail(e.target.value)} required />
      </div>
      <div className="form-campo">
        <label htmlFor="login-contrasena">Contraseña</label>
        <input id="login-contrasena" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e)=>setPassword(e.target.value)} required />
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <button type="submit" className="button-form" disabled={cargando}>
        {cargando ? "Entrando..." : "Loguearse"}
      </button>

      <Link to="/registro">¿No tienes una cuenta?</Link>
    </form>
  )
}

export default FormLogin
