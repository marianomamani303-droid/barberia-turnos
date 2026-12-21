import FormRegistro from "../componentes/formularioregistro"
import HeroAuth from "../componentes/heroauth"
import "../componentes/auth.css"

function Registro(){
  return (
    <main className="main-auth">
      <HeroAuth
        titulo="Sumate y"
        resaltado="reservá al toque."
        bajada="Creá tu cuenta una sola vez y manejá todos tus turnos desde un solo lugar."
        beneficios={['Reservás cuando quieras', 'Elegís tu barbero', 'Cancelás desde tu cuenta']}
        alternativa={{ pregunta: '¿Ya tenés cuenta?', texto: 'Iniciá sesión', to: '/login' }}
      />
      <FormRegistro/>
    </main>
  )
}

export default Registro
