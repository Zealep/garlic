import { Link } from "react-router";

export function NoEncontrado() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <Link to="/" className="text-primario mt-4 inline-block font-semibold underline">
        Volver al inicio
      </Link>
    </div>
  );
}
