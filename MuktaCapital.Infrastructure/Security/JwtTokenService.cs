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
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-18
    /// Provides JWT access token generation and refresh token management.
    /// Implements the IJwtTokenService interface and handles token signing,
    /// token expiration, secure refresh token generation, and token hashing.
    /// </summary>
    public class JwtTokenService : IJwtTokenService
    {
        private readonly string _key;
        private readonly string _issuer;
        private readonly string _audience;
        private readonly int _accessExpiryMinutes;

        /// <summary>
        /// Gets the configured lifetime of refresh tokens.
        /// </summary>
        public TimeSpan RefreshTokenLifetime { get; }

        /// <summary>
        /// Initializes the JWT token service using application configuration.
        /// Reads the signing key, issuer, audience, access token expiration,
        /// and refresh token expiration settings.
        /// </summary>
        /// <param name="configuration">The application configuration containing JWT settings.</param>
        /// <exception cref="InvalidOperationException">
        /// Thrown when the JWT signing key is missing.
        /// </exception>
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
        /// <summary>
        /// Creates a signed JWT access token for the specified user.
        /// Includes user ID, email, full name, and role information as claims.
        /// Configures token issuer, audience, signing credentials,
        /// and expiration time.
        /// </summary>
        /// <param name="user">The user for whom the access token is generated.</param>
        /// <param name="roleName">The assigned role name of the user.</param>
        /// <returns>An AccessTokenResult containing the JWT token, role name, and expiration time.</returns>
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
        /// <summary>
        /// Generates a cryptographically secure random refresh token
        /// using 64 bytes of random data and converts it into Base64 format.
        /// </summary>
        /// <returns>A securely generated Base64-encoded refresh token.</returns>
        public string GenerateRefreshToken() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));


        /// <summary>
        /// Generates a SHA-256 hash of the provided refresh token.
        /// Used to store and validate refresh tokens securely
        /// without storing the original token in the database.
        /// </summary>
        /// <param name="token">The original refresh token to be hashed.</param>
        /// <returns>The Base64-encoded SHA-256 hash of the token.</returns>
        public string HashToken(string token) => Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    }
}
