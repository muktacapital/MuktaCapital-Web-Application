using MuktaCapital.Application.DTOs.AuthDtos;
using MuktaCapital.Domain.Entities;
namespace MuktaCapital.Application.Interfaces
{
    public interface IJwtTokenService
    {
        TimeSpan RefreshTokenLifetime { get; }
        AccessTokenResult CreateAccessToken(tblUser user, string roleName);
        string GenerateRefreshToken();
        string HashToken(string token);
    }
}
