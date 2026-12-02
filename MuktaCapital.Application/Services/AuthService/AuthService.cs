using MuktaCapital.Application.DTOs.AuthDtos;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Application.Interfaces.IUnitOfWork;
using MuktaCapital.Application.Interfaces.PasswordHasher;
using MuktaCapital.Domain.Constants;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Application.Services.AuthService
{
    /// <summary> 
    /// //Author: Raviraj Bhosale Author: Raviraj Bhosale Date: 2026-12-01
    /// AuthService is responsible for handling user authentication and authorization-related 
    /// operations in the application. It implements the IAuthService interface and uses 
    /// repositories, Unit of Work, password hashing, and JWT token services.
    /// </summary>
    public class AuthService(  IRepository<tblUser> users,  IRepository<tblRefreshToken> refreshTokens, IRepository<tblRole> roles,
     IUnitOfWork uow, IPasswordHasher hasher, IJwtTokenService tokens) : IAuthService
    {
        /// <summary>
        /// Registers a new user by validating the email and password,
        /// checking for duplicate email addresses, hashing the password,
        /// and assigning the default Viewer role.
        /// Generates access and refresh tokens after successful registration.
        /// </summary>
        /// <param name="request">The registration details including email, password, and full name.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// An AuthResult indicating whether registration was successful
        /// and containing the authentication response.
        /// </returns>
        public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
        {
            var email = request.Email.Trim().ToLowerInvariant();

            if (string.IsNullOrWhiteSpace(email) || !email.Contains('@'))
                return Fail(AuthMessages.InvalidEmail);

            if (request.Password.Length < 8)
                return Fail(AuthMessages.PasswordTooShort);

            if (await users.AnyAsync(u => u.Email == email, ct))
                return Fail(AuthMessages.EmailAlreadyRegistered);

            var user = new tblUser
            {
                Email = email,
                CreatedAtUtc = DateTime.UtcNow, 
                FullName = request.FullName.Trim(),
                PasswordHash = hasher.Hash(request.Password),
                RoleId = RoleIds.Viewer
            };

            await users.AddAsync(user, ct);
            var response = await IssueTokensAsync(user, replaced: null, ct);

            return new AuthResult(true, null, response);
        }
        /// <summary>
        /// Authenticates an existing user by verifying the email,
        /// password, and account status.
        /// Generates access and refresh tokens when authentication succeeds.
        /// </summary>
        /// <param name="request">The login credentials containing email and password.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// An AuthResult indicating whether login was successful
        /// and containing the authentication response.
        /// </returns>
        public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct = default)
        {
            var email = request.Email.Trim().ToLowerInvariant();
            var user = await users.FirstOrDefaultAsync(u => u.Email == email, ct);

            if (user is null || !user.IsActive || !hasher.Verify(request.Password, user.PasswordHash))
                return Fail(AuthMessages.InvalidCredentials);

            var response = await IssueTokensAsync(user, replaced: null, ct);
            return new AuthResult(true, null, response);
        }
        /// <summary>
        /// Validates the provided refresh token and generates a new
        /// access token and refresh token.
        /// Revokes the previous refresh token during token rotation.
        /// Detects reuse of revoked tokens and revokes all active
        /// refresh tokens belonging to the user.
        /// </summary>
        /// <param name="request">The request containing the refresh token.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// An AuthResult indicating whether the token refresh was successful.
        /// </returns>
        public async Task<AuthResult> RefreshAsync(RefreshTokenRequest request, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(request.RefreshToken))
                return Fail(AuthMessages.InvalidRefreshToken);

            var hash = tokens.HashToken(request.RefreshToken);
            var stored = await refreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

            if (stored is null)
                return Fail(AuthMessages.InvalidRefreshToken);

            var now = DateTime.UtcNow;

            // Revoke ho chuka token dobara use hua = chori ka shak, user ke saare tokens band
            if (stored.RevokedAtUtc is not null)
            {
                var active = await refreshTokens.ListAsync(
                    t => t.UserId == stored.UserId && t.RevokedAtUtc == null, ct);

                foreach (var t in active)
                    t.RevokedAtUtc = now;

                await uow.SaveChangesAsync(ct);
                return Fail(AuthMessages.InvalidRefreshToken);
            }

            if (stored.ExpiresAtUtc <= now)
                return Fail(AuthMessages.RefreshTokenExpired);

            var user = await users.GetByIdAsync(stored.UserId, ct);
            if (user is null || !user.IsActive)
                return Fail(AuthMessages.InvalidRefreshToken);

            var response = await IssueTokensAsync(user, replaced: stored, ct);
            return new AuthResult(true, null, response);
        }
        /// <summary>
        /// Logs out the user by revoking the provided active refresh token.
        /// </summary>
        /// <param name="request">The request containing the refresh token.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// True if the refresh token was successfully revoked;
        /// otherwise, false.
        /// </returns>
        public async Task<bool> LogoutAsync(RefreshTokenRequest request, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(request.RefreshToken))
                return false;

            var hash = tokens.HashToken(request.RefreshToken);
            var stored = await refreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

            if (stored is null || stored.RevokedAtUtc is not null)
                return false;

            stored.RevokedAtUtc = DateTime.UtcNow;
            await uow.SaveChangesAsync(ct);
            return true;
        }

        /// <summary>
        /// Generates a new access token and refresh token for the specified user.
        /// Stores the hashed refresh token in the database.
        /// If an existing refresh token is provided, revokes it and
        /// links it to the newly generated refresh token.
        /// Saves all token changes using the Unit of Work.
        /// </summary>
        /// <param name="user">The user for whom tokens are generated.</param>
        /// <param name="replaced">The previous refresh token to revoke, if any.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// An AuthResponse containing access token, refresh token,
        /// expiration details, and user information.
        /// </returns>
        private async Task<AuthResponse> IssueTokensAsync(tblUser user, tblRefreshToken? replaced, CancellationToken ct)
        {      
            var rawRefresh = tokens.GenerateRefreshToken();
            var newHash = tokens.HashToken(rawRefresh);
            var expires = DateTime.UtcNow.Add(tokens.RefreshTokenLifetime);
            var role = await roles.FirstOrDefaultAsync(r => r.Id == user.RoleId, ct)
                       ?? throw new InvalidOperationException($"Role {user.RoleId} not found.");
            var access = tokens.CreateAccessToken(user, role.Name);
            await refreshTokens.AddAsync(new tblRefreshToken
            {
                UserId = user.Id,
                TokenHash = newHash,
                ExpiresAtUtc = expires
            }, ct);

            if (replaced is not null)
            {
                replaced.RevokedAtUtc = DateTime.UtcNow;
                replaced.ReplacedByTokenHash = newHash;
            }

            await uow.SaveChangesAsync(ct);

            return new AuthResponse( access.Token, access.ExpiresAtUtc, rawRefresh, expires,
                new UserInfo(user.Id, user.FullName, user.Email, role.Id, role.Name));
        }
        /// <summary>
        /// Creates a failed authentication result with the specified error message.
        /// </summary>
        /// <param name="error">The error message describing the failure.</param>
        /// <returns>An AuthResult representing a failed operation.</returns>
        private static AuthResult Fail(string error) => new(false, error, null);
    }
}
