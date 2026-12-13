import test from "node:test";
import assert from "node:assert/strict";
import { errorHandler, notFound } from "../src/middlewares/errorMiddleware.js";
import { httpError } from "../src/utils/httpError.js";

const sendError = (error) => {
  const response = {};
  const res = {
    status(code) {
      response.status = code;
      return this;
    },
    json(body) {
      response.body = body;
    },
  };
  errorHandler(error, {}, res, () => {});
  return { status: response.status, message: response.body.message, body: response.body };
};
const statusAndMessage = (error) => {
  const { status, message } = sendError(error);
  return { status, message };
};

test("HTTP errors keep their status and message", () => {
  assert.deepEqual(statusAndMessage(httpError(409, "Intervention unavailable or closed")), {
    status: 409,
    message: "Intervention unavailable or closed",
  });
});

test("notFound creates a 404 with the requested URL", () => {
  let error;
  notFound({ originalUrl: "/api/nope" }, {}, (value) => {
    error = value;
  });
  assert.deepEqual(statusAndMessage(error), {
    status: 404,
    message: "Route not found - /api/nope",
  });
});

test("Mongoose and duplicate key errors are translated", () => {
  assert.deepEqual(statusAndMessage(Object.assign(new Error("cast"), { name: "CastError" })), {
    status: 400,
    message: "Invalid identifier format",
  });
  const validation = Object.assign(new Error("invalid"), {
    name: "ValidationError",
    errors: { nom: { message: "Path `nom` is required." } },
  });
  assert.deepEqual(statusAndMessage(validation), {
    status: 400,
    message: "Path `nom` is required.",
  });
  const duplicate = Object.assign(new Error("E11000"), { code: 11000, keyPattern: { email: 1 } });
  assert.deepEqual(statusAndMessage(duplicate), {
    status: 409,
    message: "Duplicate value for email",
  });
});

test("server errors hide their internal message", (t) => {
  t.mock.method(console, "error", () => {});
  assert.deepEqual(statusAndMessage(new Error("JWT_SECRET is not configured")), {
    status: 500,
    message: "Internal server error",
  });
  assert.equal(console.error.mock.callCount(), 1);
});

test("in development the stack is sent for client errors only", (t) => {
  t.mock.method(console, "error", () => {});
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    assert.ok(sendError(httpError(400, "Invalid note")).body.stack);
    assert.equal(sendError(new Error("JWT_SECRET is not configured")).body.stack, undefined);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
