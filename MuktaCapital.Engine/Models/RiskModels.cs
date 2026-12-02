using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine.Models
{
    public record RiskSettings
    {
        public int MaxOrderQuantity { get; init; } = 100;
        public decimal MaxOrderValue { get; init; } = 100_000m;
        public decimal MaxDailyLoss { get; init; } = 5_000m;
        public int MaxOpenPositions { get; init; } = 5;
    }

    /// <summary>IsExit = true matlab ye order koi open position band kar raha hai (naya nahi khol raha).</summary>
    public record OrderCheckRequest(string Symbol, OrderSide Side, int Quantity, decimal Price, bool IsExit);

    public record RiskContext(decimal TodayRealizedPnl, int OpenPositionCount);

    public record RiskCheckResult(bool Allowed, string? Reason)
    {
        public static RiskCheckResult Allow() => new(true, null);
        public static RiskCheckResult Deny(string reason) => new(false, reason);
    }
}
