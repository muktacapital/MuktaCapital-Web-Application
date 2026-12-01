

namespace MuktaCapital.Domain.Constants
{
    public static class RoleIds
    {
        public static readonly Guid Admin = new("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a01");
        public static readonly Guid Trader = new("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a02");
        public static readonly Guid Viewer = new("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a03");
    }

    public static class RoleNames
    {
        public const string Admin = "Admin";
        public const string Trader = "Trader";
        public const string Viewer = "Viewer";
    }
    public static class AuthMessages
    {
        public const string InvalidEmail = "Valid email is required.";
        public const string PasswordTooShort = "Password must be at least 8 characters.";
        public const string EmailAlreadyRegistered = "Email is already registered.";
        public const string InvalidCredentials = "Invalid email or password.";
        public const string InvalidRefreshToken = "Invalid refresh token.";
        public const string RefreshTokenExpired = "Refresh token expired. Please login again.";
    }
}
