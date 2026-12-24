import { IsInt, Min } from "class-validator";

export class CreateTopupOrderDto {
  /** Rupees, not paise — converted to paise server-side so the client can never under/over-pay by a decimal slip. */
  @IsInt()
  @Min(50)
  amountInRupees!: number;
}
