using MuktaCapital.Application.DTOs.AuthDtos;
using MuktaCapital.Application.Services.AuthService;
using MuktaCapital.Domain.Constants;
using MuktaCapital.Domain.Entities;
using MuktaCapital.Infrastructure.Security;
using MuktaCapital.Tests.UnitTests.Helpers;
using System.IdentityModel.Tokens.Jwt;
using Xunit;

namespace MuktaCapital.Tests.UnitTests.Auth
{
    public class AuthServiceTests
    {
        private const string Email = "test@example.com";
        private const string Password = "Password@123";

        /// <summary>Wires AuthService with in-memory fakes and the real JwtTokenService.</summary>
        private sealed class Sut
        {
            public FakeRepository<tblUser> Users { get; } = new();
            public FakeRepository<tblRole> Roles { get; } = new();
            public FakeRepository<tblRefreshToken> RefreshTokens { get; } = new();
            public FakeUnitOfWork Uow { get; } = new();
            public FakePasswordHasher Hasher { get; } = new();
            public JwtTokenService Tokens { get; }
            public AuthService Auth { get; }

            public Sut()
            {
                var config = TestConfig.FromDictionary(new Dictionary<string, string?>
                {
                    ["Jwt:Key"] = TestConfig.RandomBase64Key(64),
                    ["Jwt:Issuer"] = "TestIssuer",
                    ["Jwt:Audience"] = "TestAudience",
                    ["Jwt:ExpiryMinutes"] = "15",
                    ["Jwt:RefreshTokenExpiryDays"] = "7"
                });
                Roles.Items.Add(new tblRole { Id = RoleIds.Admin, Name = RoleNames.Admin });
                Roles.Items.Add(new tblRole { Id = RoleIds.Trader, Name = RoleNames.Trader });
                Roles.Items.Add(new tblRole { Id = RoleIds.Viewer, Name = RoleNames.Viewer });
                Tokens = new JwtTokenService(config);
                Auth = new AuthService(Users, RefreshTokens, Roles,Uow,Hasher, Tokens);
            }

            public async Task<AuthResponse> RegisterOkAsync(string email = Email, string password = Password)
            {
                var result = await Auth.RegisterAsync(new RegisterRequest(email, "Test User", password));
                Assert.True(result.Success, result.Error);
                return result.Data!;
            }
        }

        // =====================================================================
        // Register
        // =====================================================================

        [Fact]
        public async Task Register_ValidRequest_ReturnsTokens_AndSavesNormalizedUser()
        {
            var sut = new Sut();

            var result = await sut.Auth.RegisterAsync(
                new RegisterRequest("  Test@Example.COM ", "  Test User ", Password));

            Assert.True(result.Success);
            Assert.Null(result.Error);
            Assert.NotNull(result.Data);
            Assert.False(string.IsNullOrWhiteSpace(result.Data!.AccessToken));
            Assert.False(string.IsNullOrWhiteSpace(result.Data.RefreshToken));

            var user = Assert.Single(sut.Users.Items);
            Assert.Equal("test@example.com", user.Email);
            Assert.Equal("Test User", user.FullName);
            Assert.True(user.IsActive);
        }

        [Fact]
        public async Task Register_StoresPasswordHashed_NotPlainText()
        {
            var sut = new Sut();

            await sut.RegisterOkAsync();

            var user = Assert.Single(sut.Users.Items);
            Assert.NotEqual(Password, user.PasswordHash);
            Assert.True(sut.Hasher.Verify(Password, user.PasswordHash));
        }

        [Fact]
        public async Task Register_AccessToken_BelongsToNewUser()
        {
            var sut = new Sut();

            var data = await sut.RegisterOkAsync();

            var user = Assert.Single(sut.Users.Items);
            var jwt = new JwtSecurityTokenHandler().ReadJwtToken(data.AccessToken);
            Assert.Equal(user.Id.ToString(), jwt.Subject);
        }

        [Fact]
        public async Task Register_SavesRefreshToken_AsHash_NotRawToken()
        {
            var sut = new Sut();

            var data = await sut.RegisterOkAsync();

            var user = Assert.Single(sut.Users.Items);
            var stored = Assert.Single(sut.RefreshTokens.Items);

            Assert.NotEqual(data.RefreshToken, stored.TokenHash);
            Assert.Equal(sut.Tokens.HashToken(data.RefreshToken), stored.TokenHash);
            Assert.Equal(user.Id, stored.UserId);
            Assert.Null(stored.RevokedAtUtc);
            Assert.True(stored.ExpiresAtUtc > DateTime.UtcNow.AddDays(6));
        }

        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        [InlineData("no-at-sign")]
        public async Task Register_InvalidEmail_Fails_AndSavesNothing(string email)
        {
            var sut = new Sut();

            var result = await sut.Auth.RegisterAsync(new RegisterRequest(email, "Test User", Password));

            Assert.False(result.Success);
            Assert.Null(result.Data);
            Assert.Contains("email", result.Error!, StringComparison.OrdinalIgnoreCase);
            Assert.Empty(sut.Users.Items);
            Assert.Empty(sut.RefreshTokens.Items);
            Assert.Equal(0, sut.Uow.SaveChangesCount);
        }

        [Theory]
        [InlineData("")]
        [InlineData("Abc@123")] // 7 characters
        public async Task Register_PasswordShorterThan8_Fails_AndSavesNothing(string password)
        {
            var sut = new Sut();

            var result = await sut.Auth.RegisterAsync(new RegisterRequest(Email, "Test User", password));

            Assert.False(result.Success);
            Assert.Contains("8", result.Error!);
            Assert.Empty(sut.Users.Items);
            Assert.Equal(0, sut.Uow.SaveChangesCount);
        }

        [Fact]
        public async Task Register_PasswordWithExactly8Characters_Succeeds()
        {
            var sut = new Sut();

            var result = await sut.Auth.RegisterAsync(new RegisterRequest(Email, "Test User", "Abcd@123"));

            Assert.True(result.Success);
        }

        [Fact]
        public async Task Register_DuplicateEmail_Fails_EvenWithDifferentCase()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync("test@example.com");

            var result = await sut.Auth.RegisterAsync(
                new RegisterRequest("TEST@example.com", "Another", Password));

            Assert.False(result.Success);
            Assert.Contains("already registered", result.Error!, StringComparison.OrdinalIgnoreCase);
            Assert.Single(sut.Users.Items);
            Assert.Single(sut.RefreshTokens.Items);
        }

        // =====================================================================
        // Login
        // =====================================================================

        [Fact]
        public async Task Login_ValidCredentials_ReturnsTokens_AndStoresNewRefreshToken()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var result = await sut.Auth.LoginAsync(new LoginRequest(Email, Password));

            Assert.True(result.Success);
            Assert.NotNull(result.Data);
            Assert.False(string.IsNullOrWhiteSpace(result.Data!.AccessToken));
            Assert.Equal(2, sut.RefreshTokens.Items.Count); // one from register, one from login
            Assert.Contains(sut.RefreshTokens.Items, t => t.TokenHash == sut.Tokens.HashToken(result.Data.RefreshToken));
        }

        [Fact]
        public async Task Login_EmailIsCaseInsensitive_AndTrimmed()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var result = await sut.Auth.LoginAsync(new LoginRequest("  TEST@Example.com ", Password));

            Assert.True(result.Success);
        }

        [Fact]
        public async Task Login_WrongPassword_Fails()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var result = await sut.Auth.LoginAsync(new LoginRequest(Email, "Wrong@1234"));

            Assert.False(result.Success);
            Assert.Null(result.Data);
        }

        [Fact]
        public async Task Login_WrongPasswordAndUnknownEmail_GiveSameErrorMessage()
        {
            // Same message so an attacker can't tell which emails are registered
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var wrongPassword = await sut.Auth.LoginAsync(new LoginRequest(Email, "Wrong@1234"));
            var unknownEmail = await sut.Auth.LoginAsync(new LoginRequest("nobody@example.com", Password));

            Assert.False(wrongPassword.Success);
            Assert.False(unknownEmail.Success);
            Assert.Equal(wrongPassword.Error, unknownEmail.Error);
        }

        [Fact]
        public async Task Login_InactiveUser_Fails()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();
            sut.Users.Items[0].IsActive = false;

            var result = await sut.Auth.LoginAsync(new LoginRequest(Email, Password));

            Assert.False(result.Success);
            Assert.Single(sut.RefreshTokens.Items); // no new token issued
        }

        // =====================================================================
        // Refresh
        // =====================================================================

        [Fact]
        public async Task Refresh_ValidToken_IssuesNewPair_AndRevokesOldToken()
        {
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken));

            Assert.True(result.Success);
            var second = result.Data!;
            Assert.False(string.IsNullOrWhiteSpace(second.AccessToken));
            Assert.NotEqual(first.RefreshToken, second.RefreshToken);

            var oldHash = sut.Tokens.HashToken(first.RefreshToken);
            var newHash = sut.Tokens.HashToken(second.RefreshToken);

            Assert.Equal(2, sut.RefreshTokens.Items.Count);
            var oldStored = sut.RefreshTokens.Items.Single(t => t.TokenHash == oldHash);
            var newStored = sut.RefreshTokens.Items.Single(t => t.TokenHash == newHash);

            Assert.NotNull(oldStored.RevokedAtUtc);
            Assert.Equal(newHash, oldStored.ReplacedByTokenHash);
            Assert.Null(newStored.RevokedAtUtc);
        }

        [Fact]
        public async Task Refresh_NewToken_CanBeUsedAgain()
        {
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();

            var second = (await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken))).Data!;
            var third = await sut.Auth.RefreshAsync(new RefreshTokenRequest(second.RefreshToken));

            Assert.True(third.Success);
        }

        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        public async Task Refresh_BlankToken_Fails(string token)
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest(token));

            Assert.False(result.Success);
        }

        [Fact]
        public async Task Refresh_UnknownToken_Fails()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest("this-token-was-never-issued"));

            Assert.False(result.Success);
            Assert.Single(sut.RefreshTokens.Items);
        }

        [Fact]
        public async Task Refresh_ExpiredToken_Fails_AndIssuesNothing()
        {
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();
            sut.RefreshTokens.Items[0].ExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1);

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken));

            Assert.False(result.Success);
            Assert.Contains("expired", result.Error!, StringComparison.OrdinalIgnoreCase);
            Assert.Single(sut.RefreshTokens.Items);
        }

        [Fact]
        public async Task Refresh_ReusingAlreadyRotatedToken_Fails()
        {
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();
            await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken)); // rotates

            var reuse = await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken));

            Assert.False(reuse.Success);
        }

        [Fact]
        public async Task Refresh_ReusingRotatedToken_RevokesAllActiveTokensOfThatUser()
        {
            // Reuse of a revoked token = possible theft, so every session of that user is closed
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();
            var second = (await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken))).Data!;

            await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken)); // attacker replays old token

            Assert.All(sut.RefreshTokens.Items, t => Assert.NotNull(t.RevokedAtUtc));

            var legitimateUser = await sut.Auth.RefreshAsync(new RefreshTokenRequest(second.RefreshToken));
            Assert.False(legitimateUser.Success);
        }

        [Fact]
        public async Task Refresh_ReuseDetection_DoesNotAffectOtherUsers()
        {
            var sut = new Sut();
            var userA = await sut.RegisterOkAsync("a@example.com");
            var userB = await sut.RegisterOkAsync("b@example.com");
            await sut.Auth.RefreshAsync(new RefreshTokenRequest(userA.RefreshToken));

            await sut.Auth.RefreshAsync(new RefreshTokenRequest(userA.RefreshToken)); // replay for user A

            var resultB = await sut.Auth.RefreshAsync(new RefreshTokenRequest(userB.RefreshToken));
            Assert.True(resultB.Success);
        }

        [Fact]
        public async Task Refresh_InactiveUser_Fails()
        {
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();
            sut.Users.Items[0].IsActive = false;

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken));

            Assert.False(result.Success);
            Assert.Single(sut.RefreshTokens.Items);
        }

        [Fact]
        public async Task Refresh_UserNoLongerExists_Fails()
        {
            var sut = new Sut();
            var first = await sut.RegisterOkAsync();
            sut.Users.Items.Clear();

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest(first.RefreshToken));

            Assert.False(result.Success);
        }

        // =====================================================================
        // Logout
        // =====================================================================

        [Fact]
        public async Task Logout_ValidToken_RevokesIt_AndReturnsTrue()
        {
            var sut = new Sut();
            var data = await sut.RegisterOkAsync();

            var loggedOut = await sut.Auth.LogoutAsync(new RefreshTokenRequest(data.RefreshToken));

            Assert.True(loggedOut);
            Assert.NotNull(Assert.Single(sut.RefreshTokens.Items).RevokedAtUtc);
        }

        [Fact]
        public async Task Logout_ThenRefreshWithSameToken_Fails()
        {
            var sut = new Sut();
            var data = await sut.RegisterOkAsync();
            await sut.Auth.LogoutAsync(new RefreshTokenRequest(data.RefreshToken));

            var result = await sut.Auth.RefreshAsync(new RefreshTokenRequest(data.RefreshToken));

            Assert.False(result.Success);
        }

        [Fact]
        public async Task Logout_UnknownToken_ReturnsFalse()
        {
            var sut = new Sut();
            await sut.RegisterOkAsync();

            var loggedOut = await sut.Auth.LogoutAsync(new RefreshTokenRequest("unknown-token"));

            Assert.False(loggedOut);
            Assert.Null(Assert.Single(sut.RefreshTokens.Items).RevokedAtUtc);
        }

        [Fact]
        public async Task Logout_SameTokenTwice_SecondCallReturnsFalse()
        {
            var sut = new Sut();
            var data = await sut.RegisterOkAsync();

            var first = await sut.Auth.LogoutAsync(new RefreshTokenRequest(data.RefreshToken));
            var second = await sut.Auth.LogoutAsync(new RefreshTokenRequest(data.RefreshToken));

            Assert.True(first);
            Assert.False(second);
        }

        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        public async Task Logout_BlankToken_ReturnsFalse(string token)
        {
            var sut = new Sut();

            var loggedOut = await sut.Auth.LogoutAsync(new RefreshTokenRequest(token));

            Assert.False(loggedOut);
        }

        [Fact]
        public async Task Logout_OnlyRevokesThatSession_NotOtherSessionsOfSameUser()
        {
            var sut = new Sut();
            var phone = await sut.RegisterOkAsync();
            var laptop = (await sut.Auth.LoginAsync(new LoginRequest(Email, Password))).Data!;

            await sut.Auth.LogoutAsync(new RefreshTokenRequest(phone.RefreshToken));

            var laptopRefresh = await sut.Auth.RefreshAsync(new RefreshTokenRequest(laptop.RefreshToken));
            Assert.True(laptopRefresh.Success);
        }
    }
}
