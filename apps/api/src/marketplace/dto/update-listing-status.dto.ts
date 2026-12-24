import { IsIn } from "class-validator";

export class UpdateListingStatusDto {
  @IsIn(["OPEN", "CLOSED"])
  status!: "OPEN" | "CLOSED";
}
