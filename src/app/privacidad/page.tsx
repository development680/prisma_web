import type { Metadata } from "next";
import { PaginaLegal } from "@/components/legal/PaginaLegal";

export const metadata: Metadata = { title: "Política de privacidad | PRISMA" };

export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad" actualizado="27 de noviembre de 2026">
      <p>
        PRISMA es una plataforma de la Corporación Penser. Esta página explica, en palabras
        sencillas, qué datos recibimos cuando creas tu cuenta o entras, para qué los usamos y cómo cuidarlos.
      </p>

      <h2>Qué datos recibimos</h2>
      <ul>
        <li>Al crear tu cuenta: tu nombre, tu correo electrónico y la contraseña que elijas (la contraseña se guarda cifrada).</li>
        <li>
          Si entras con Google: tu nombre, tu correo y tu foto de perfil de Google. No recibimos tu contraseña de
          Google ni acceso a tu correo, tus archivos o tus contactos.
        </li>
        <li>Lo que haces dentro de la plataforma: cursos que tomas, avance, libros comprados o a los que accedes y tu modalidad de acompañamiento.</li>
        <li>Si haces tu contribución mensual o compras un libro: la contribución la procesan Wompi o PayPal; nosotros no vemos ni guardamos los datos de tu tarjeta.</li>
      </ul>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Identificarte y dejarte entrar a tu cuenta.</li>
        <li>Guardar tu avance y darte acceso a lo que te corresponde (cursos, libros, beneficios).</li>
        <li>Escribirte sobre tu cuenta, tus compras o avisos importantes del servicio.</li>
      </ul>
      <p>No vendemos tus datos ni los usamos para publicidad de terceros.</p>

      <h2>Con quién se comparten</h2>
      <p>
        Solo con los servicios que hacen posible la plataforma: el alojamiento y la base de datos (Supabase y
        Vercel), el inicio de sesión con Google y los procesadores de pago (Wompi y PayPal). Cada uno recibe lo
        mínimo necesario. También podremos compartir datos si una autoridad competente lo exige por ley.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>Mientras tu cuenta esté activa. Si quieres que la borremos, la eliminamos junto con tus datos personales, salvo lo que la ley nos obligue a conservar (por ejemplo, registros de contribuciones).</p>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedirnos ver, corregir o eliminar tus datos, o dejar de recibir mensajes. Escríbenos por los
        canales de contacto de la Corporación Penser en{" "}
        <a href="https://penser.org" target="_blank" rel="noreferrer">penser.org</a> y te responderemos.
      </p>

      <h2>Cambios</h2>
      <p>Si cambiamos esta política, actualizaremos la fecha de arriba y, si el cambio es importante, te avisaremos.</p>
    </PaginaLegal>
  );
}
