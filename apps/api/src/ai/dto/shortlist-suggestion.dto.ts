import { IsString, MaxLength, MinLength } from "class-validator";

export class ShortlistSuggestionDto {
  @IsString()
  @MinLength(10, { message: "Give a brief with at least a sentence of detail for a useful suggestion." })
  @MaxLength(2000)
  brief!: string;
}
