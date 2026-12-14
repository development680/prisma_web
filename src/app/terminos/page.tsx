import type { Metadata } from "next";
import { PaginaLegal } from "@/components/legal/PaginaLegal";

export const metadata: Metadata = { title: "Términos de uso | PRISMA" };

export default function Terminos() {
  return (
    <PaginaLegal titulo="Términos de uso" actualizado="27 de noviembre de 2026">
      <p>
        Al crear una cuenta o entrar a PRISMA, de la Corporación Penser, aceptas estas condiciones. Están
        escritas para que se entiendan a la primera.
      </p>

      <h2>Tu cuenta</h2>
      <ul>
        <li>Puedes entrar con tu correo y contraseña o con tu cuenta de Google.</li>
        <li>Eres responsable de cuidar tu acceso y de lo que se haga con tu cuenta.</li>
        <li>Debes dar datos verdaderos y ser mayor de edad, o contar con el permiso de quien te represente.</li>
      </ul>

      <h2>Qué ofrece la plataforma</h2>
      <p>
        Contenido de bienestar y aprendizaje para personas mayores: cursos, libros, recursos y comunidad. Parte
        del contenido es de acceso abierto y parte es exclusivo para miembros o compradores.
      </p>
      <p>
        El contenido es educativo y de acompañamiento. No reemplaza la consulta con un profesional de la salud;
        ante cualquier duda sobre tu salud física o mental, consulta a un profesional.
      </p>

      <h2>Contribución mensual y compras</h2>
      <p>
        Quienes acompañan las causas educativas de PENSER con una contribución mensual reciben, en gratitud,
        los beneficios de su modalidad de acompañamiento. Las contribuciones y las compras se hacen a través de
        Wompi o PayPal. El acceso a los contenidos depende de que tu contribución esté vigente o de que hayas
        comprado el libro o curso. Antes de contribuir verás el valor y lo que incluye.
      </p>

      <h2>Uso del contenido</h2>
      <ul>
        <li>Los libros, cursos, videos y demás materiales son de la Corporación Penser y de sus autores.</li>
        <li>Puedes usarlos para tu aprendizaje personal. No puedes copiarlos, revenderlos ni compartir tu acceso con otras personas.</li>
      </ul>

      <h2>Conducta</h2>
      <p>Esperamos respeto en la comunidad. Podemos suspender cuentas que ofendan a otras personas, intenten vulnerar la plataforma o hagan un uso indebido del servicio.</p>

      <h2>Cambios y contacto</h2>
      <p>
        Podemos actualizar estos términos y la fecha de arriba lo reflejará. Para cualquier consulta, usa los
        canales de contacto de la Corporación Penser en{" "}
        <a href="https://penser.org" target="_blank" rel="noreferrer">penser.org</a>. Tus datos se tratan según
        nuestra <a href="/privacidad">política de privacidad</a>.
      </p>
    </PaginaLegal>
  );
}
