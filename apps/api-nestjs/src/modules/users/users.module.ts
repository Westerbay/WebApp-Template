import { Module } from "@nestjs/common"
import { ListUsersUseCase } from "./application/use-cases/list-users.use-case.js"
import { UsersController } from "./presentation/controllers/users.controller.js"
import type { DynamicModule } from "@nestjs/common"
import type { UsersReader } from "./application/ports/users-reader.port.js"

@Module({ controllers: [UsersController] })
export class UsersModule {
  static register(readUsers: UsersReader): DynamicModule {
    return {
      module: UsersModule,
      providers: [
        {
          provide: ListUsersUseCase,
          useValue: new ListUsersUseCase(readUsers),
        },
      ],
    }
  }
}
