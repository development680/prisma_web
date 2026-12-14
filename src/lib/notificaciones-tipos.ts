// Notificaciones de la campanita. Sin "server-only": las usa el componente del navegador.
export type Notificacion = {
  id: string;
  tipo: string;
  titulo: string;
  cuerpo: string;
  enlace: string | null;
  leida: boolean;
  creada: string;
};

// Solo se aceptan enlaces de este sitio («/algo») o seguros («https://…»); nunca «javascript:» ni otros.
export function enlaceValido(v: string): boolean {
  return /^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/i.test(v);
}
