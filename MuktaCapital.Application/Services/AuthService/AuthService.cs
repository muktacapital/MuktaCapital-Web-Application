using MuktaCapital.Application.DTOs.AuthDtos;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Application.Interfaces.IUnitOfWork;
using MuktaCapital.Application.Interfaces.PasswordHasher;
using MuktaCapital.Domain.Constants;
using MuktaCapital.Domain.Entities;

namespace MuktaCapital.Application.Services.AuthService
{
    public class AuthService(  IRepository<tblUser> users,  IRepository<tblRefreshToken> refreshTokens, IRepository<tblRole> roles,
     IUnitOfWork uow, IPasswordHasher hasher, IJwtTokenService tokens) : IAuthService
    {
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

        public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct = default)
        {
            var email = request.Email.Trim().ToLowerInvariant();
            var user = await users.FirstOrDefaultAsync(u => u.Email == email, ct);

            if (user is null || !user.IsActive || !hasher.Verify(request.Password, user.PasswordHash))
                return Fail(AuthMessages.InvalidCredentials);

            var response = await IssueTokensAsync(user, replaced: null, ct);
            return new AuthResult(true, null, response);
        }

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

        // Access + refresh token banata hai, refresh token DB mein save karta hai.
        // 'replaced' diya ho to purana token revoke hota hai (rotation), sab ek hi SaveChanges mein.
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

        private static AuthResult Fail(string error) => new(false, error, null);
    }
}
