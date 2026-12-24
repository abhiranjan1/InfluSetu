import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { agencyScopeWhere } from "../common/tenant/tenant-scoped.helper";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import type { CreateWorkspaceDto } from "./dto/create-workspace.dto";

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthenticatedUser, dto: CreateWorkspaceDto) {
    if (!user.agencyId) throw new BadRequestException("Only agency accounts can create client workspaces.");
    return this.prisma.client.clientWorkspace.create({ data: { agencyId: user.agencyId, name: dto.name } });
  }

  async findAll(user: AuthenticatedUser) {
    return this.prisma.client.clientWorkspace.findMany({
      where: agencyScopeWhere(user),
      orderBy: { createdAt: "desc" },
    });
  }
}
