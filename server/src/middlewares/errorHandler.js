export function notFound(_request, response) {
  response.status(404).json({
    status: "error",
    message: "Ruta no encontrada",
  });
}

export function errorHandler(error, _request, response, _next) {
  console.error(error);
  response.status(500).json({
    status: "error",
    message: "Error interno del servidor",
  });
}
