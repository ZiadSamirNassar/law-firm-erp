import { IsString, IsUrl } from 'class-validator';

export class SetupWebhookDto {
  /** Public HTTPS base URL of the backend, e.g. https://my-backend.vercel.app */
  @IsString()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  base_url: string;
}