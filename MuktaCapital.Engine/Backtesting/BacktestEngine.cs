using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Models;
using MuktaCapital.Engine.Strategies;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine.Backtesting
{
    /// <summary>
    ///Author: Raviraj Bhosale Date: 2026-12-02
    /// </summary>
    public class BacktestEngine
    {
        /// <summary>
        /// Calculates the execution price after applying the specified slippage.
        /// Increases the price for buy orders and decreases it for sell orders
        /// based on the configured slippage in basis points (BPS).
        /// Returns the original price when slippage is zero.
        /// </summary>
        public BacktestResult Run( IStrategy strategy, string symbol, IReadOnlyList<Candle> candles, BacktestOptions? options = null)
        {
            options ??= new BacktestOptions();

            if (options.InitialCapital <= 0)
                throw new ArgumentOutOfRangeException(nameof(options), "Initial capital must be greater than zero.");
            if (options.Quantity <= 0)
                throw new ArgumentOutOfRangeException(nameof(options), "Quantity must be greater than zero.");

            var cash = options.InitialCapital;
            var peakEquity = cash;
            var maxDrawdown = 0m;
            var trades = new List<BacktestTrade>();

            var inPosition = false;
            var entryPrice = 0m;
            var entryTime = default(DateTime);

            if (candles.Count > strategy.MinimumCandles)
            {
                var signals = strategy.GenerateSignals(candles);

                for (var i = 0; i < candles.Count - 1; i++)
                {
                    var next = candles[i + 1];

                    if (signals[i] == SignalType.Buy && !inPosition)
                    {
                        var fill = Slipped(next.Open, isBuy: true, options.SlippageBps);
                        var cost = fill * options.Quantity + options.CommissionPerOrder;

                        if (cost <= cash)
                        {
                            cash -= cost;
                            inPosition = true;
                            entryPrice = fill;
                            entryTime = next.TimestampUtc;
                        }
                    }
                    else if (signals[i] == SignalType.Sell && inPosition)
                    {
                        var fill = Slipped(next.Open, isBuy: false, options.SlippageBps);
                        cash += fill * options.Quantity - options.CommissionPerOrder;
                        trades.Add(CreateTrade(entryTime, entryPrice, next.TimestampUtc, fill, options));
                        inPosition = false;
                    }

                    var equity = cash + (inPosition ? options.Quantity * next.Close : 0m);
                    peakEquity = Math.Max(peakEquity, equity);
                    var drawdown = (peakEquity - equity) / peakEquity * 100m;
                    maxDrawdown = Math.Max(maxDrawdown, drawdown);
                }

                if (inPosition)
                {
                    var last = candles[^1];
                    var fill = Slipped(last.Close, isBuy: false, options.SlippageBps);
                    cash += fill * options.Quantity - options.CommissionPerOrder;
                    trades.Add(CreateTrade(entryTime, entryPrice, last.TimestampUtc, fill, options));
                }
            }

            var totalPnl = cash - options.InitialCapital;
            var wins = trades.Count(t => t.Pnl > 0);

            return new BacktestResult(
                strategy.Name,
                symbol,
                options.InitialCapital,
                Math.Round(cash, 2),
                Math.Round(totalPnl, 2),
                Math.Round(totalPnl / options.InitialCapital * 100m, 2),
                trades.Count,
                wins,
                trades.Count == 0 ? 0m : Math.Round((decimal)wins / trades.Count * 100m, 2),
                Math.Round(maxDrawdown, 2),
                trades);
        }
        /// <summary>
        /// Creates a backtest trade record using the specified entry and exit details.
        /// Calculates the trade's profit or loss after accounting for quantity and
        /// commissions, and returns a BacktestTrade with rounded prices and P&L values.
        /// </summary>
        private static BacktestTrade CreateTrade(
            DateTime entryTime, decimal entryPrice, DateTime exitTime, decimal exitPrice, BacktestOptions options)
        {
            var pnl = (exitPrice - entryPrice) * options.Quantity - 2 * options.CommissionPerOrder;
            return new BacktestTrade(
                entryTime, Math.Round(entryPrice, 4), exitTime, Math.Round(exitPrice, 4),
                options.Quantity, Math.Round(pnl, 2));
        }
        /// <summary>
        /// Calculates the execution price after applying the specified slippage.
        /// Increases the price for buy orders and decreases it for sell orders
        /// based on the configured slippage in basis points (BPS).
        /// Returns the original price when slippage is zero.
        /// </summary>
        private static decimal Slipped(decimal price, bool isBuy, decimal bps)
        {
            if (bps == 0) return price;
            var factor = bps / 10_000m;
            return isBuy ? price * (1 + factor) : price * (1 - factor);
        }
    }

}
