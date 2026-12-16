// Extensiones .js explícitas: Vercel ejecuta la función como ESM de Node sin empaquetar
import { createHandler } from '../server/ai-search.js';

/** Función de Vercel (Node). Las claves se leen del entorno del proyecto en Vercel, nunca del cliente. */
export const POST = createHandler(process.env);
