import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  fullName: string;

  @IsString()
  @IsNotEmpty({ message: 'La especialidad médica / rol profesional es obligatoria' })
  specialty: string;

  @IsString()
  @IsNotEmpty({ message: 'La organización o centro médico es obligatorio' })
  organization: string;

  @IsString()
  @IsNotEmpty({ message: 'El idioma preferido de transcripción es obligatorio' })
  preferredLanguage: string;
}
