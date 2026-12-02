using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Engine.Models
{
    public record BacktestOptions
    {
        public decimal InitialCapital { get; init; } = 100_000m;
        public int Quantity { get; init; } = 1;
        public decimal CommissionPerOrder { get; init; } = 0m;
        public decimal SlippageBps { get; init; } = 0m;
    }

    public record BacktestTrade(
        DateTime EntryTimeUtc,
        decimal EntryPrice,
        DateTime ExitTimeUtc,
        decimal ExitPrice,
        int Quantity,
        decimal Pnl);

    public record BacktestResult(
        string StrategyName,
        string Symbol,
        decimal InitialCapital,
        decimal FinalCapital,
        decimal TotalPnl,
        decimal ReturnPercent,
        int TotalTrades,
        int WinningTrades,
        decimal WinRatePercent,
        decimal MaxDrawdownPercent,
        IReadOnlyList<BacktestTrade> Trades);
}
