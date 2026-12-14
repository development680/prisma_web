import facil from "@/styles/facil.module.css";
import plataforma from "@/styles/plataforma.module.css";

// Las pantallas de detalle (curso, libro, actividad, perfil) conservan por ahora su diseño de letra grande;
// aquí se les da el mismo marco de antes dentro de la barra nueva.
export default function ClasicoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${facil.app} ${plataforma.puenteCaja}`}>
      <div className={`${facil.contenido} ${plataforma.puenteMarco}`}>{children}</div>
    </div>
  );
}
