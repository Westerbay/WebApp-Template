import { Body, Controller, Post } from "@nestjs/common"
import { APP_FILTER, APP_PIPE } from "@nestjs/core"
import { Test } from "@nestjs/testing"
import express from "express"
import {
  ZodValidationException,
  ZodValidationPipe,
  createZodDto,
} from "nestjs-zod"
import request from "supertest"
import { z } from "zod"
import { afterEach, expect, it, onTestFinished, vi } from "vitest"

import { HttpErrorFilter } from "../../src/shared/presentation/filters/http-error.filter.js"
import { requestContext } from "../../src/shared/presentation/middleware/request-context.js"

const validationHandler = vi.fn()
const validationProbeSchema = z.object({ email: z.email() })

class ValidationProbeDto extends createZodDto(validationProbeSchema) {}

@Controller("test/validation")
class ValidationProbeController {
  @Post()
  validate(@Body() _body: ValidationProbeDto) {
    validationHandler()
    return { ok: true }
  }
}

async function validationClient() {
  const module = await Test.createTestingModule({
    controllers: [ValidationProbeController],
    providers: [
      { provide: APP_PIPE, useClass: ZodValidationPipe },
      { provide: APP_FILTER, useClass: HttpErrorFilter },
    ],
  }).compile()
  const app = module.createNestApplication()
  app.use(requestContext)
  app.use(express.json())
  onTestFinished(() => app.close())
  await app.init()
  return request(app.getHttpServer())
}

afterEach(() => {
  validationHandler.mockReset()
})

it("returns a cleaned validation error before a controller handles invalid input", async () => {
  const http = await validationClient()
  const response = await http
    .post("/test/validation")
    .send({ email: "private invalid email" })
    .expect(400)

  expect(validationHandler).not.toHaveBeenCalled()
  expect(response.body).toEqual({
    code: "VALIDATION_ERROR",
    message: "Request validation failed",
    requestId: response.headers["x-request-id"],
    details: [{ code: "invalid_format", path: "email" }],
  })
  expect(JSON.stringify(response.body)).not.toContain("private invalid email")
})

it("omits unsupported validation details without breaking the error response", async () => {
  validationHandler.mockImplementationOnce(() => {
    throw new ZodValidationException({ issues: [null] })
  })
  const http = await validationClient()
  const response = await http
    .post("/test/validation")
    .send({ email: "valid@example.test" })
    .expect(400)

  expect(response.body).toEqual({
    code: "VALIDATION_ERROR",
    message: "Request validation failed",
    requestId: response.headers["x-request-id"],
    details: [],
  })
})

it("exposes only validation codes and nested paths from adapter errors", async () => {
  validationHandler.mockImplementationOnce(() => {
    throw new ZodValidationException({
      issues: [
        {
          code: "invalid_type",
          path: ["users", 0, "email"],
          message: "private validation message",
          input: "private input",
        },
      ],
    })
  })
  const http = await validationClient()
  const response = await http
    .post("/test/validation")
    .send({ email: "valid@example.test" })
    .expect(400)

  expect(response.body.details).toEqual([
    { code: "invalid_type", path: "users.0.email" },
  ])
  expect(JSON.stringify(response.body)).not.toContain("private")
})
