const fmtPesos = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** $125.000 */
export function pesos(valor: number | null | undefined): string {
  return "$" + fmtPesos.format(Math.round(Number(valor ?? 0)));
}

const fmtFecha = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtFechaLarga = new Intl.DateTimeFormat("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "28 nov" a partir de YYYY-MM-DD */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return "—";
  return fmtFecha.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));
}

/** "viernes, 27 de noviembre" */
export function fechaLarga(iso: string): string {
  const t = fmtFechaLarga.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function horaCorta(ts: string, zona = "America/Bogota"): string {
  return new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", timeZone: zona }).format(new Date(ts));
}

/** Lee un número de un input que puede venir con puntos o comas de miles: "100.000" → 100000 */
export function leerEntero(valor: FormDataEntryValue | null | undefined): number {
  const limpio = String(valor ?? "").replace(/[^\d-]/g, "");
  const n = parseInt(limpio, 10);
  return Number.isFinite(n) ? n : NaN;
}

/** Lee un número decimal: "2,5" o "2.5" → 2.5 */
export function leerDecimal(valor: FormDataEntryValue | null | undefined): number {
  const n = parseFloat(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

export function texto(valor: FormDataEntryValue | null | undefined): string | null {
  const t = String(valor ?? "").trim();
  return t === "" ? null : t;
}

/** Enlace de WhatsApp para un número colombiano (agrega 57 si hace falta). */
export function enlaceWhatsapp(numero: string | null | undefined, mensaje?: string): string | null {
  if (!numero) return null;
  let n = numero.replace(/\D/g, "");
  if (n.length === 10) n = "57" + n;
  if (n.length < 8) return null;
  return `https://wa.me/${n}` + (mensaje ? `?text=${encodeURIComponent(mensaje)}` : "");
}

export function traducirError(mensaje: string | undefined): string {
  if (!mensaje) return "Ocurrió un error";
  if (mensaje.includes("clientes_documento_unico")) return "Ya existe un cliente con ese documento";
  if (mensaje.includes("row-level security")) return "No tienes permiso para hacer esto";
  if (mensaje.includes("Invalid login credentials")) return "Usuario o contraseña incorrectos";
  if (mensaje.includes("already been registered")) return "Ese usuario ya existe";
  return mensaje;
}
