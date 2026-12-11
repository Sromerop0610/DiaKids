export function notFound(_request, response) {
  response.status(404).json({
    status: "error",
    message: "Ruta no encontrada",
  });
}

export function errorHandler(error, _request, response, _next) {
  const status = Number.isInteger(error?.status) ? error.status : 500;

  if (status >= 400 && status < 500) {
    const body = {
      status: "error",
      message:
        typeof error.message === "string" && error.message.length > 0
          ? error.message
          : "Solicitud inválida",
    };

    if (typeof error.code === "string") {
      body.code = error.code;
    }

    return response.status(status).json(body);
  }

  console.error(
    `Error interno del servidor (${
      typeof error?.name === "string" ? error.name : "Error"
    })`,
  );
  return response.status(500).json({
    status: "error",
    message: "Error interno del servidor",
  });
}
