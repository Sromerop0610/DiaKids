export function notFound(req, res, next) {
  next(Object.assign(new Error('Route not found'), { status: 404 }));
}
