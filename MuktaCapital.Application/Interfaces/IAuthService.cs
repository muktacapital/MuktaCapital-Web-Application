using MuktaCapital.Application.DTOs.AuthDtos;

namespace MuktaCapital.Application.Interfaces
{
    public interface IAuthService
    {
        Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
        Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct = default);
        Task<AuthResult> RefreshAsync(RefreshTokenRequest request, CancellationToken ct = default);
        Task<bool> LogoutAsync(RefreshTokenRequest request, CancellationToken ct = default);
    }
}
