import { IsBoolean, IsInt, IsObject, IsOptional, Max, Min } from "class-validator";

export class SaveAdmissionDraftDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(6)
  currentStep?: number;

  @IsOptional()
  @IsObject()
  formData?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  pendingSubmission?: boolean;
}
