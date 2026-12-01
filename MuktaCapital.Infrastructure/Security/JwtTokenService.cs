using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MuktaCapital.Application.DTOs.AuthDtos;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Domain.Entities;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace MuktaCapital.Infrastructure.Security
{
    public class JwtTokenService : IJwtTokenService
    {
        private readonly string _key;
        private readonly string _issuer;
        private readonly string _audience;
        private readonly int _accessExpiryMinutes;

        public TimeSpan RefreshTokenLifetime { get; }

        public JwtTokenService(IConfiguration configuration)
        {
            _key = configuration["Jwt:Key"]
                ?? throw new InvalidOperationException("Jwt:Key is missing.");
            _issuer = configuration["Jwt:Issuer"] ?? "MuktaCapital";
            _audience = configuration["Jwt:Audience"] ?? "MuktaCapital.Client";
            _accessExpiryMinutes = int.TryParse(configuration["Jwt:ExpiryMinutes"], out var m) ? m : 15;

            var days = int.TryParse(configuration["Jwt:RefreshTokenExpiryDays"], out var d) ? d : 7;
            RefreshTokenLifetime = TimeSpan.FromDays(days);
        }

        public AccessTokenResult CreateAccessToken(tblUser user, string roleName)
        {
            var claims = new[]
            {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, roleName)
        };

            var creds = new SigningCredentials(
                new SymmetricSecurityKey(Convert.FromBase64String(_key)),
                SecurityAlgorithms.HmacSha256);

            var expires = DateTime.UtcNow.AddMinutes(_accessExpiryMinutes);

            var token = new JwtSecurityToken(_issuer, _audience, claims, expires: expires, signingCredentials: creds);

            return new AccessTokenResult(new JwtSecurityTokenHandler().WriteToken(token), roleName, expires);
        }

        public string GenerateRefreshToken() =>
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

        public string HashToken(string token) =>
            Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }
}
