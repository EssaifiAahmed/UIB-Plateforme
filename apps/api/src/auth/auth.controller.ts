import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
  Request,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { RequestOtpDto } from "./dto/request-otp.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";
import { RequestPasswordResetDto } from "./dto/request-password-reset.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { JwtAuthGuard } from "./jwt-auth.guard";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { Roles } from "./decorators/roles.decorator";
import { RolesGuard } from "./guards/roles.guard";

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @ApiOperation({ summary: "Register a new candidate student" })
  @ApiResponse({
    status: 201,
    description: "Successful registration, returns JWT token.",
  })
  @ApiResponse({ status: 409, description: "Email already exists." })
  @Post("register")
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.registerCandidate(registerDto);
  }

  @ApiOperation({ summary: "Send an email OTP before candidate registration" })
  @ApiResponse({ status: 201, description: "OTP sent successfully." })
  @ApiResponse({ status: 409, description: "Email already exists." })
  @Post("request-otp")
  async requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestRegistrationOtp(dto);
  }

  @ApiOperation({ summary: "Verify email OTP and activate candidate account" })
  @ApiResponse({
    status: 200,
    description: "OTP verified successfully, returns JWT token.",
  })
  @HttpCode(HttpStatus.OK)
  @Post("verify-otp")
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyRegistrationOtp(dto);
  }

  @ApiOperation({ summary: "Send an email OTP to reset a password" })
  @ApiResponse({
    status: 200,
    description: "Password reset OTP sent if the account exists.",
  })
  @HttpCode(HttpStatus.OK)
  @Post("forgot-password")
  async forgotPassword(@Body() dto: RequestPasswordResetDto) {
    return this.authService.requestPasswordResetOtp(dto);
  }

  @ApiOperation({ summary: "Reset password using an email OTP" })
  @ApiResponse({
    status: 200,
    description: "Password reset successfully.",
  })
  @HttpCode(HttpStatus.OK)
  @Post("reset-password")
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPasswordWithOtp(dto);
  }

  @ApiOperation({ summary: "Log in to the application" })
  @ApiResponse({
    status: 200,
    description: "Successful login, returns a JWT token.",
  })
  @ApiResponse({ status: 401, description: "Invalid email or password." })
  @HttpCode(HttpStatus.OK)
  @Post("login")
  async login(@Body() loginDto: LoginDto) {
    // 1. Validation de l'utilisateur
    const user = await this.authService.validerUtilisateur(
      loginDto.email,
      loginDto.password,
    );

    if (!user) {
      throw new UnauthorizedException("Email ou mot de passe incorrect");
    }

    // 2. Génération et retour du JWT
    return this.authService.login(user);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: "Get the current user profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully." })
  @ApiResponse({
    status: 401,
    description: "Unauthorized, invalid or missing token.",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden, user does not have the required role.",
  })
  @Roles("SUPER_ADMIN", "ETUDIANT") // Only these roles can access this route
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get("profile")
  getProfile(@Request() req: any) {
    // The req.user is injected by the JwtStrategy's validate method
    return req.user;
  }
}
