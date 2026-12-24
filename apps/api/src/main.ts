import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { json } from "express";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Razorpay webhook signatures are computed over the exact raw request body, so we capture
  // it alongside Nest's normal JSON parsing instead of re-serializing `req.body` (which can
  // produce a byte-for-byte different string and fail verification). See billing.controller.ts.
  app.use(
    json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  // Same `WEB_URL` the Google OAuth redirect uses (auth.controller.ts) and the only one
  // `.env.example` documents — previously read `NEXT_PUBLIC_WEB_URL` here, a different name
  // nothing else in the app sets, so CORS silently fell back to the localhost default in any
  // real deployment (that never matches a production web origin) with no clear error why.
  app.enableCors({ origin: process.env.WEB_URL ?? "http://localhost:3000", credentials: true });

  const port = process.env.API_PORT ?? 3001;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`InfluSetu API listening on :${port}`);
}

bootstrap();
