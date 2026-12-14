import "server-only";

import { createClient } from "@/lib/supabase/server";

export type Libro = {
  id: string;
  title: string;
  author: string;
  format: string;
  imageUrl: string | null;
  price: number;
  totalPages: number | null;
  previewPages: number;
  hasPdf: boolean;
  createdAt: string;
};

const COLUMNS = "id, title, author, format, image_url, price, pdf_path, preview_pages, total_pages, created_at";

type LibroRow = {
  id: string;
  title: string;
  author: string;
  format: string;
  image_url: string | null;
  price: number | string;
  pdf_path: string | null;
  preview_pages: number;
  total_pages: number | null;
  created_at: string;
};

function toLibro(l: LibroRow): Libro {
  return {
    id: l.id,
    title: l.title,
    author: l.author,
    format: l.format,
    imageUrl: l.image_url,
    price: Number(l.price),
    totalPages: l.total_pages,
    previewPages: l.preview_pages,
    hasPdf: !!l.pdf_path,
    createdAt: l.created_at,
  };
}

export async function getLibrosCatalogo(): Promise<Libro[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("libros_catalogo").select(COLUMNS).order("position", { ascending: true });
  return (data ?? []).map(toLibro);
}

export async function getLibro(id: string): Promise<Libro | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("libros_catalogo").select(COLUMNS).eq("id", id).maybeSingle();
  return data ? toLibro(data) : null;
}
