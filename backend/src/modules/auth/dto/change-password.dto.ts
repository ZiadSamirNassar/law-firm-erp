import { Equals, IsNotEmpty, IsString, MaxLength, MinLength, NotEquals } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  old_password: string;

  /** Max 72 chars: bcrypt ignores everything after 72 bytes. */
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  @IsNotEmpty()
  new_password: string;

  /** Must equal `new_password` (checked in AuthService.changePassword -> 400). */
  @IsString()
  @IsNotEmpty()
  confirm_password: string;
}