export const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || typeof password !== "string") {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    return next(error);
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || password.length === 0) {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    return next(error);
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(normalizedEmail)) {
    const error = new Error("Invalid email format");
    error.statusCode = 400;
    return next(error);
  }

  req.body.email = normalizedEmail;
  next();
};
