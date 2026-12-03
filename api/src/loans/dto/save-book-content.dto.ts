import { IsString, MaxLength, MinLength } from 'class-validator';

export class SaveBookContentDto {
  // Up to about 5 million characters, enough for very long novels
  @IsString()
  @MinLength(1)
  @MaxLength(5000000)
  text: string;
}
