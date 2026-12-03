/** Error del API con el ProblemDetail (RFC 9457) que devuelve garlicbackend. */
export class ErrorApi extends Error {
  readonly status: number;
  readonly errores: { field: string; message: string }[];

  constructor(status: number, problema: unknown) {
    const p = (problema ?? {}) as {
      detail?: string;
      title?: string;
      errors?: { field: string; message: string }[];
    };
    super(p.detail ?? p.title ?? `Error ${status}`);
    this.status = status;
    this.errores = p.errors ?? [];
  }
}

export function mensajeDeError(e: unknown): string {
  if (e instanceof ErrorApi) return e.message;
  if (e instanceof TypeError) return "No se pudo conectar con el servidor. Revise su conexión.";
  return "Ocurrió un error inesperado.";
}
