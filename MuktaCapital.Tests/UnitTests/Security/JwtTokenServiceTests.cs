using Microsoft.IdentityModel.Tokens;
using MuktaCapital.Domain.Entities;
using MuktaCapital.Infrastructure.Security;
using MuktaCapital.Tests.UnitTests.Helpers;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Xunit;

namespace MuktaCapital.Tests.UnitTests.Security
{

    public class JwtTokenServiceTests
    {
        private const string Issuer = "TestIssuer";
        private const string Audience = "TestAudience";

        private readonly string _key = TestConfig.RandomBase64Key(64);

        private static tblUser CreateUser() => new()
        {
            Email = "test@example.com",
            FullName = "Test User"
        };

        private static JwtTokenService CreateService(
            string key, string? expiryMinutes = "15", string? refreshDays = "7")
        {
            var values = new Dictionary<string, string?>
            {
                ["Jwt:Key"] = key,
                ["Jwt:Issuer"] = Issuer,
                ["Jwt:Audience"] = Audience
            };

            if (expiryMinutes is not null) values["Jwt:ExpiryMinutes"] = expiryMinutes;
            if (refreshDays is not null) values["Jwt:RefreshTokenExpiryDays"] = refreshDays;

            return new JwtTokenService(TestConfig.FromDictionary(values));
        }

        private static TokenValidationParameters ValidationParameters(
            string base64Key, string issuer = Issuer, string audience = Audience) => new()
            {
                ValidateIssuer = true,
                ValidIssuer = issuer,
                ValidateAudience = true,
                ValidAudience = audience,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Convert.FromBase64String(base64Key)),
                ClockSkew = TimeSpan.Zero
            };

        // ---------- Constructor ----------

        [Fact]
        public void Constructor_MissingJwtKey_Throws()
        {
            var config = TestConfig.FromDictionary(new Dictionary<string, string?>());

            Assert.Throws<InvalidOperationException>(() => new JwtTokenService(config));
        }

        [Fact]
        public void Constructor_MissingOptionalSettings_UsesDefaults()
        {
            var config = TestConfig.FromDictionary(new Dictionary<string, string?> { ["Jwt:Key"] = _key });
            var service = new JwtTokenService(config);
            var user = CreateUser();

            var before = DateTime.UtcNow;
            var result = service.CreateAccessToken(user, "Viewer");
            var after = DateTime.UtcNow;

            var jwt = new JwtSecurityTokenHandler().ReadJwtToken(result.Token);
            Assert.Equal("MuktaCapital", jwt.Issuer);
            Assert.Contains("MuktaCapital.Client", jwt.Audiences);

            Assert.InRange(result.ExpiresAtUtc, before.AddMinutes(15), after.AddMinutes(15));
            Assert.Equal(TimeSpan.FromDays(7), service.RefreshTokenLifetime);
        }

        [Fact]
        public void RefreshTokenLifetime_ReadsFromConfig()
        {
            var service = CreateService(_key, refreshDays: "30");

            Assert.Equal(TimeSpan.FromDays(30), service.RefreshTokenLifetime);
        }

        // ---------- Access token ----------

        [Fact]
        public void CreateAccessToken_ContainsExpectedClaims()
        {
            var service = CreateService(_key);
            var user = CreateUser();

            var result = service.CreateAccessToken(user, "Viewer");
            var jwt = new JwtSecurityTokenHandler().ReadJwtToken(result.Token);

            Assert.Equal(user.Id.ToString(), jwt.Subject);
            Assert.Equal(Issuer, jwt.Issuer);
            Assert.Contains(Audience, jwt.Audiences);
            Assert.Contains(jwt.Claims, c => c.Type == JwtRegisteredClaimNames.Email && c.Value == user.Email);
        }

        [Fact]
        public void CreateAccessToken_ProducesTokenThatValidates()
        {
            var service = CreateService(_key);
            var user = CreateUser();

            var result = service.CreateAccessToken(user, "Viewer");

            var principal = new JwtSecurityTokenHandler()
                .ValidateToken(result.Token, ValidationParameters(_key), out var validatedToken);

            Assert.IsType<JwtSecurityToken>(validatedToken);
            Assert.Equal(user.Id.ToString(), principal.FindFirst(ClaimTypes.NameIdentifier)?.Value);
            Assert.Equal(user.FullName, principal.FindFirst(ClaimTypes.Name)?.Value);
        }

        [Fact]
        public void CreateAccessToken_ExpiresAfterConfiguredMinutes()
        {
            var service = CreateService(_key, expiryMinutes: "30");

            var before = DateTime.UtcNow;
            var result = service.CreateAccessToken(CreateUser(), "Viewer");
            var after = DateTime.UtcNow;

            Assert.InRange(result.ExpiresAtUtc, before.AddMinutes(30), after.AddMinutes(30));

            // exp claim is stored in whole seconds, so allow a small tolerance
            var jwt = new JwtSecurityTokenHandler().ReadJwtToken(result.Token);
            Assert.True(Math.Abs((jwt.ValidTo - result.ExpiresAtUtc).TotalSeconds) < 2);
        }

        [Fact]
        public void CreateAccessToken_ValidatedWithDifferentKey_Fails()
        {
            var service = CreateService(_key);
            var result = service.CreateAccessToken(CreateUser(), "Viewer");
            var otherKey = TestConfig.RandomBase64Key(64);

            Assert.ThrowsAny<SecurityTokenException>(() =>
                new JwtSecurityTokenHandler().ValidateToken(result.Token, ValidationParameters(otherKey), out _));
        }

        [Fact]
        public void CreateAccessToken_ValidatedWithWrongIssuer_Fails()
        {
            var service = CreateService(_key);
            var result = service.CreateAccessToken(CreateUser(), "Viewer");

            Assert.ThrowsAny<SecurityTokenException>(() =>
                new JwtSecurityTokenHandler().ValidateToken(
                    result.Token, ValidationParameters(_key, issuer: "SomeoneElse"), out _));
        }

        [Fact]
        public void CreateAccessToken_ValidatedWithWrongAudience_Fails()
        {
            var service = CreateService(_key);
            var result = service.CreateAccessToken(CreateUser(), "Viewer");

            Assert.ThrowsAny<SecurityTokenException>(() =>
                new JwtSecurityTokenHandler().ValidateToken(
                    result.Token, ValidationParameters(_key, audience: "SomeoneElse"), out _));
        }

        [Fact]
        public void CreateAccessToken_ExpiredToken_FailsValidation()
        {
            // Negative expiry = token is already expired when created
            var service = CreateService(_key, expiryMinutes: "-5");
            var result = service.CreateAccessToken(CreateUser(), "Viewer");

            Assert.Throws<SecurityTokenExpiredException>(() =>
                new JwtSecurityTokenHandler().ValidateToken(result.Token, ValidationParameters(_key), out _));
        }

        [Fact]
        public void CreateAccessToken_TamperedPayload_FailsValidation()
        {
            var service = CreateService(_key);
            var token = service.CreateAccessToken(CreateUser(), "Viewer").Token;

            // Swap the payload part with the payload of a token for another user
            var other = service.CreateAccessToken(new tblUser { Email = "evil@example.com", FullName = "Evil" }, "Viewer").Token;
            var parts = token.Split('.');
            var otherParts = other.Split('.');
            var forged = $"{parts[0]}.{otherParts[1]}.{parts[2]}";

            Assert.ThrowsAny<SecurityTokenException>(() =>
                new JwtSecurityTokenHandler().ValidateToken(forged, ValidationParameters(_key), out _));
        }

        // ---------- Refresh token ----------

        [Fact]
        public void GenerateRefreshToken_Returns64RandomBytesAsBase64()
        {
            var service = CreateService(_key);

            var token = service.GenerateRefreshToken();

            Assert.False(string.IsNullOrWhiteSpace(token));
            Assert.Equal(64, Convert.FromBase64String(token).Length);
        }

        [Fact]
        public void GenerateRefreshToken_ReturnsUniqueTokens()
        {
            var service = CreateService(_key);

            var tokens = Enumerable.Range(0, 50).Select(_ => service.GenerateRefreshToken()).ToList();

            Assert.Equal(tokens.Count, tokens.Distinct().Count());
        }

        // ---------- Hashing ----------

        [Fact]
        public void HashToken_SameInput_GivesSameHash()
        {
            var service = CreateService(_key);

            Assert.Equal(service.HashToken("abc"), service.HashToken("abc"));
        }

        [Fact]
        public void HashToken_DifferentInput_GivesDifferentHash()
        {
            var service = CreateService(_key);

            Assert.NotEqual(service.HashToken("abc"), service.HashToken("abd"));
        }

        [Fact]
        public void HashToken_DoesNotReturnInput_AndIsSha256Sized()
        {
            var service = CreateService(_key);

            var hash = service.HashToken("my-refresh-token");

            Assert.NotEqual("my-refresh-token", hash);
            Assert.Equal(32, Convert.FromBase64String(hash).Length); // SHA-256
            Assert.True(hash.Length <= 200);                         // fits TokenHash column (MaxLength 200)
        }
    }
}
