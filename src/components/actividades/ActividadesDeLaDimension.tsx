import { getActivitiesForDimension } from "@/lib/interactive-activities/actions";
import { getActivityProgress } from "@/lib/interactive-activities/progress-actions";
import { getMentorState } from "@/lib/participation/mentorship-actions";
import { ActividadesInteractivas } from "./ActividadesInteractivas";
import { DigitalActividadesInteractivas } from "./DigitalActividadesInteractivas";
import { SaludMentalActividadesInteractivas } from "./SaludMentalActividadesInteractivas";
import { ConexionSocialActividadesInteractivas } from "./ConexionSocialActividadesInteractivas";
import { TiempoLibreActividadesInteractivas } from "./TiempoLibreActividadesInteractivas";
import { EstimulacionCognitivaActividadesInteractivas } from "./EstimulacionCognitivaActividadesInteractivas";
import { EducacionContinuaActividadesInteractivas } from "./EducacionContinuaActividadesInteractivas";
import { InterculturalidadActividadesInteractivas } from "./InterculturalidadActividadesInteractivas";
import { BienestarFisicoActividadesInteractivas } from "./BienestarFisicoActividadesInteractivas";
import { SeguridadDigitalActividadesInteractivas } from "./SeguridadDigitalActividadesInteractivas";
import { ParticipacionActivaActividadesInteractivas } from "./ParticipacionActivaActividadesInteractivas";

// Las "Actividades interactivas" de una dimensión, con el progreso real de la
// persona (las mismas actividades y el mismo progreso que en PRISMA).
export async function ActividadesDeLaDimension({ slug }: { slug: string }) {
  switch (slug) {
    case "digital": {
      const pasos = await getActivityProgress<{ hechos: boolean[] }>("digital", "pasos-celular");
      const quiz = await getActivityProgress<{ resp: (number | null)[] }>("digital", "quiz-memoria");
      return (
        <DigitalActividadesInteractivas
          initialHechos={pasos?.hechos ?? [false, false, false, false, false]}
          initialResp={quiz?.resp ?? [null, null, null, null, null]}
        />
      );
    }
    case "salud-mental": {
      const reflexion = await getActivityProgress<{
        moments: { fecha: string; animo: "tormenta" | "nublado" | "parcial" | "sol" | "arcoiris"; pregunta: string; texto: string }[];
      }>("salud-mental", "reflexion");
      const chequeo = await getActivityProgress<{ byDate: Record<string, number> }>("salud-mental", "chequeo");
      return <SaludMentalActividadesInteractivas initialMoments={reflexion?.moments ?? []} initialWeek={chequeo?.byDate ?? {}} />;
    }
    case "conexion-social": {
      const camino = await getActivityProgress<{ hechas: boolean[]; evento: number | null }>("conexion-social", "camino");
      return (
        <ConexionSocialActividadesInteractivas
          initialHechas={camino?.hechas ?? [false, false, false, false, false]}
          initialEventoIndex={camino?.evento ?? null}
        />
      );
    }
    case "tiempo-libre": {
      const quizCartas = await getActivityProgress<{ resp: (number | null)[] }>("tiempo-libre", "quiz-cartas");
      const armaTarde = await getActivityProgress<{
        actId: string | null;
        dia: number | null;
        hora: number | null;
        dur: number | null;
        mats: number[];
        comp: "solo" | "con" | null;
        quien: string;
        sentir: number | null;
        pendiente: boolean;
      }>("tiempo-libre", "arma-tarde");
      return <TiempoLibreActividadesInteractivas initialEstado={armaTarde} initialResp={quizCartas?.resp ?? null} />;
    }
    case "estimulacion-cognitiva":
      return <EstimulacionCognitivaActividadesInteractivas />;
    case "educacion-continua":
      return <EducacionContinuaActividadesInteractivas />;
    case "interculturalidad": {
      const pasaporte = await getActivityProgress<{ resp: (number | null)[] }>("interculturalidad", "pasaporte-quiz");
      const brujula = await getActivityProgress<{ region: string | null; lugar: string; interes: string | null; porque: string }>(
        "interculturalidad",
        "brujula-tradicion"
      );
      return <InterculturalidadActividadesInteractivas initialResp={pasaporte?.resp ?? null} initialEstado={brujula ?? null} />;
    }
    case "bienestar-fisico": {
      const rutina = await getActivityProgress<{ completados: string[] }>("bienestar-fisico", "rutina-guiada");
      const mitoVerdad = await getActivityProgress<{ i: number; resp: (boolean | undefined)[] }>("bienestar-fisico", "mito-o-verdad");
      return (
        <BienestarFisicoActividadesInteractivas
          initialCompletados={rutina?.completados ?? []}
          initialMitosI={mitoVerdad?.i ?? 0}
          initialMitosResp={mitoVerdad?.resp ?? []}
        />
      );
    }
    case "seguridad-digital": {
      const chat = await getActivityProgress<{ i: number; resp: (number | undefined)[] }>("seguridad-digital", "chat-sospechoso");
      return (
        <SeguridadDigitalActividadesInteractivas
          initialChatI={chat?.i ?? 0}
          initialChatResp={chat?.resp ?? [undefined, undefined, undefined, undefined, undefined, undefined]}
        />
      );
    }
    case "participacion-activa": {
      const arbol = await getActivityProgress<{ saberes: string[]; publicos: string[]; idea: string; guardado: boolean }>(
        "participacion-activa",
        "arbol-saber"
      );
      const puente = await getActivityProgress<{
        tema: string | null;
        ideas: [string, string, string];
        dia: number | null;
        modo: "Presencial" | "Virtual" | null;
        como: number | null;
        despues: boolean;
      }>("participacion-activa", "puente-mentor");
      const mentor = await getMentorState();
      return (
        <ParticipacionActivaActividadesInteractivas
          initialSaberes={arbol?.saberes ?? []}
          initialPublicos={arbol?.publicos ?? []}
          initialIdea={arbol?.idea ?? ""}
          initialGuardadoAporte={arbol?.guardado ?? false}
          initialMentorTopics={mentor?.topics.map((t) => t.topic) ?? []}
          initialEstadoPuente={puente ?? { tema: null, ideas: ["", "", ""], dia: null, modo: null, como: null, despues: false }}
        />
      );
    }
    default: {
      const activities = await getActivitiesForDimension(slug);
      return <ActividadesInteractivas dimensionSlug={slug} activities={activities} />;
    }
  }
}
