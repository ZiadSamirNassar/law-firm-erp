import { Global, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { MODELS, REPOSITORIES } from './index.js';

@Global()
@Module({
  imports: [SequelizeModule.forFeature(MODELS)],
  providers: [...REPOSITORIES],
  exports: [SequelizeModule, ...REPOSITORIES],
})
export class DatabaseModule {}