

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
    public static class RiskMessages
    {
        public const string AllRiskLimitsMustBeGreaterThanZero = "All risk limits must be greater than zero.";
        public const string QuantityMustBeGreaterThanZero = "Quantity must be greater than zero.";
        public const string PriceMustBeGreaterThanZero = "Price must be greater than zero.";
        public const string KillSwitchActive = "Kill switch is active. New positions are blocked.";
        public const string DailyLossLimitReached = "Daily loss limit of {0:0.##} is reached. New positions are blocked.";
        public const string OpenPositionsLimitReached = "Open positions limit of {0} is reached.";
        public const string QuantityAboveLimit = "Quantity {0} is above the limit of {1}.";
        public const string OrderValueAboveLimit = "Order value {0:0.##} is above the limit of {1:0.##}.";

    }
    public static class IndicatorEngineMessage
    {
        public const string Period = "Period must be greater than zero.";
    }
    public static class StrategyMessages
    {
        public const string PeriodsMustBeGreaterThanZero = "Periods must be greater than zero.";
        public const string FastPeriodMustBeSmaller = "Fast period must be smaller than slow period.";
        public const string EmaCrossoverNamePrefix = "EMA_CROSSOVER";
        public const int DefaultFastEmaPeriod = 9;
        public const int DefaultSlowEmaPeriod = 21;
    }
}
