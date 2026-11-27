using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.DTOs.AuthDtos
{
    public record RegisterRequest(string Email, string FullName, string Password);
    public record LoginRequest(string Email, string Password);
    public record RefreshTokenRequest(string RefreshToken);
    public record AccessTokenResult(string Token, DateTime ExpiresAtUtc);
    public record AuthResponse(string AccessToken, DateTime AccessTokenExpiresAtUtc, string RefreshToken, DateTime RefreshTokenExpiresAtUtc);
    public record AuthResult(bool Success, string? Error, AuthResponse? Data);
}
