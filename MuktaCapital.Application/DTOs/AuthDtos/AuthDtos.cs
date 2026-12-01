
namespace MuktaCapital.Application.DTOs.AuthDtos
{
    public record RegisterRequest(string Email, string FullName, string Password);
    public record LoginRequest(string Email, string Password);
    public record RefreshTokenRequest(string RefreshToken);
    public record AccessTokenResult(string Token, string roleName, DateTime ExpiresAtUtc);
    public record UserInfo(Guid UserId, string FullName, string Email, Guid RoleId, string Role);
    public record AuthResponse(string AccessToken, DateTimeOffset AccessTokenExpiresAtUtc, string RefreshToken, DateTimeOffset RefreshTokenExpiresAtUtc, UserInfo User);
    public record AuthResult(bool Success, string? Error, AuthResponse? Data);
}
