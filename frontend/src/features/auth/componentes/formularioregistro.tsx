import { Link } from "react-router"
import { useState, type FormEvent } from "react"
import {enviarDatosRegistro} from "../services/auth.api"
import { useSesion } from "../sesion"

function FormRegistro(){
  const [nombre, setnombre] = useState("")
  const [email, setemail] = useState("")
  const [password, setpassword] = useState("")
  const [error, setError] = useState("")
  const [cargando, setCargando] = useState(false)
  const { setUsuario } = useSesion()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setCargando(true)

    try {
      // Ya queda con la sesión iniciada: SoloVisitas lo lleva a su dashboard
      setUsuario(await enviarDatosRegistro(nombre, email, password))
    } catch (err) {
      setError((err as Error).message) // ej: "Ese email ya está registrado"
    } finally {
      setCargando(false) // se ejecuta siempre, salga bien o mal
    }
  }
  return(
    <form className="form-auth" onSubmit={handleSubmit}>
      <h2>registrate</h2>
      <div className="form-campo">
        <label htmlFor="registro-nombre">Nombre Completo</label>
        <input id="registro-nombre" type="text" autoComplete="name" placeholder="Juan Pérez" value={nombre} onChange={(e)=>(setnombre(e.target.value))} required/>
      </div>
      <div className="form-campo">
        <label htmlFor="registro-email">Email</label>
        <input id="registro-email" type="email" autoComplete="email" placeholder="tu@email.com" value={email} onChange={(e)=>(setemail(e.target.value))} required />
      </div>
      <div className="form-campo">
        <label htmlFor="registro-contrasena">Contraseña</label>
        <input id="registro-contrasena" type="password" autoComplete="new-password" minLength={8} aria-describedby="registro-ayuda" placeholder="••••••••" value={password} onChange={(e)=>(setpassword(e.target.value))} required />
        <small id="registro-ayuda">{password.length >= 8 ? "✓ Tiene 8 caracteres o más" : "Usá 8 caracteres o más"}</small>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <button type="submit" className="button-form" disabled={cargando}>
        {cargando ? "Registrando..." : "Registrarse"}
      </button>

      <Link to="/login">¿Ya tienes una cuenta?</Link>
    </form>
  )
}

export default FormRegistro
