import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/** Validates the JWT access token and attaches AuthenticatedUser to the request. */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
