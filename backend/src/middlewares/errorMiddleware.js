import { httpError } from "../utils/httpError.js";

export const notFound = (req, res, next) => {
  next(httpError(404, `Route not found - ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message;

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier format";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `Duplicate value for ${field}`;
  }

  // Server errors are logged but their details are never sent to the client
  const isServerError = statusCode >= 500;
  if (isServerError) {
    console.error(err);
    message = "Internal server error";
  }

  const showStack = process.env.NODE_ENV === "development" && !isServerError;
  res.status(statusCode).json({
    message,
    ...(showStack && { stack: err.stack }),
  });
};
