import Formlogin from "../componentes/formlogin"
import HeroAuth from "../componentes/heroauth"
import "../componentes/auth.css"

function Login(){
  return (
    <main className="main-auth">
      <HeroAuth
        titulo="Volviste."
        resaltado="Tu silla te espera."
        bajada="Entrá a tu cuenta para ver, reservar o cancelar tus turnos."
        alternativa={{ pregunta: '¿Primera vez?', texto: 'Creá tu cuenta', to: '/registro' }}
      />
      <Formlogin/>
    </main>
  )
}

export default Login